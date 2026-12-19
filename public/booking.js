import {enableExploration} from './explore.js';
import {createCoach} from './coach.js';
import {enableSeatPicking} from './seat-picker.js';
import {t} from './i18n.js';
import {openCheckout} from './payment.js';

const $ = selector => document.querySelector(selector);
const element = (tag, properties = {}) => Object.assign(document.createElement(tag), properties);
const selected = new Set();
const genderWord = {male: 'ប្រុស', female: 'ស្រី'};
function describeBed(berth){
    $('#viewingBed').textContent=t('កំពុងមើល :seat',{seat:berth.label});
    if(previewOnly){
        const kind=berth.level===undefined?document.body.dataset.vehicle:berth.z>0?'single':'double';
        for(const button of document.querySelectorAll('[data-room]')){
            button.setAttribute('aria-pressed',button.dataset.room===kind);
        }
    }
}
$('#coach').addEventListener('viewberth',event=>describeBed(event.detail));
const berths = [], lastColumn=5;
let trip, stage=0, coach, picking, places=berths, peeking=false;

/**
 * The sleeper's restroom, offered alongside the berths so travellers can
 * open its door and look inside before they book.
 */
const toilet={toilet:true,label:'WC',button:element('button',{type:'button',className:'toilet-chip',textContent:t('បន្ទប់ទឹក')})};
toilet.button.setAttribute('aria-label',t('បើកមើលបន្ទប់ទឹក'));

/**
 * Adds a free place to the booking, or takes a chosen one back out. The
 * restroom opens instead.
 */
function toggle(place){
    if(place.toilet)return openToilet();
    if(place.button.disabled)return;
    if(!selected.delete(place))selected.add(place);
    update();
}
toilet.button.onclick=()=>toggle(toilet);

for(const level of [1,0]){
    for(let column=0; column<6; column++){
        for(let row=0; row<3; row++){
            const number=column*3+(column%2?3-row:row+1);
            const id=number<=16 ? number+level*16 : number+16+level*2;
            const label=number+(level?'U':'L');
            const button=element('button',{type:'button',textContent:label});
            button.setAttribute('aria-label',t(level?'ជាន់លើ កន្លែងលេខ :number':'ជាន់ក្រោម កន្លែងលេខ :number',{number}));
            const berth={id,label,level,column,x:-4.19+column*1.98,z:[-1.03,-.28,1.03][row],button,gender:null};
            button.onclick=()=>toggle(berth);
            $('#labels').append(button);
            berths.push(berth);
        }
    }
}
// Berths on the double side share a compartment with the berth beside them.
for(const berth of berths){
    berth.neighbours=berth.z>0?[]:berths.filter(other=>other!==berth && other.level===berth.level && other.column===berth.column && other.z<0);
}

try {
    coach=createCoach($('#coach'),berths);
} catch(error) {
    console.warn('3D unavailable',error);
    document.body.classList.add('flat');
}

const isSleeper=()=>trip?.dataset.vehicle==='sleeper';
const seatNoun=()=>t(isSleeper()?'គ្រែ':'កៅអី');
const placeName=place=>t(':Noun :seat',{noun:seatNoun(),seat:place.label});

/**
 * Floor plans for the seated vehicles, front to back. Numbers are seats,
 * 0 is the aisle, and the words mark the driver and the door.
 */
function floorPlan(vehicle){
    if(vehicle==='van'){
        return {columns:4,rows:[['driver',0,1,2],[3,4,0,5],[6,7,0,8],[9,10,0,11],[12,13,14,15]]};
    }
    const rows=[['driver',0,0,0,'door']];
    for(let row=0;row<10;row++){
        const first=row*4;
        rows.push([first+1,first+2,0,first+3,first+4]);
    }
    rows.push([41,42,43,44,45]);
    return {columns:5,rows};
}

/**
 * Seat buttons for a coach or minivan, with each sold seat disabled and
 * labelled with its traveller's gender.
 *
 * @param {Map<number, ?string>} reserved
 */
function buildSeatmap(vehicle,reserved){
    const {columns,rows}=floorPlan(vehicle);
    const map=$('#seatmap');
    const seats=[], cells=[];
    map.style.setProperty('--columns',columns);
    map.dataset.vehicle=vehicle;
    for(const [rowIndex,row] of rows.entries()){
        for(const [column,cell] of row.entries()){
            if(typeof cell==='number' && cell>0){
                const button=element('button',{type:'button'});
                const seat={id:cell,label:String(cell),button,row:rowIndex,column,
                    rowNumber:vehicle==='van'?rowIndex+1:rowIndex,
                    position:column===0 || column===columns-1?'window':row[column-1]===0 || row[column+1]===0?'aisle':'middle'};
                button.append(element('i',{textContent:cell}));
                button.setAttribute('aria-label',t('កៅអីលេខ :number',{number:cell}));
                markSold(seat,reserved);
                button.onclick=()=>toggle(seat);
                seats.push(seat);
                cells.push(button);
            }else{
                cells.push(element('span',{className:cell||'aisle',textContent:{driver:t('អ្នកបើកបរ'),door:t('ទ្វារ')}[cell]??''}));
            }
        }
    }
    // Seats side by side with no aisle between them are neighbours.
    for(const seat of seats){
        seat.neighbours=seats.filter(other=>other.row===seat.row && Math.abs(other.column-seat.column)===1);
    }
    if(!coach)map.replaceChildren(...cells);
    return seats;
}

/**
 * Disables a sold place so it can never be chosen, and records who has it.
 */
function markSold(place,reserved){
    const sold=reserved.has(place.id);
    place.gender=sold?reserved.get(place.id):null;
    place.button.disabled=sold;
    if(place.gender)place.button.dataset.gender=place.gender;
    else delete place.button.dataset.gender;
    place.button.setAttribute('aria-label',place.button.getAttribute('aria-label').replace(/ · .*$/,'')
        +(sold?' · '+t('បានកក់')+(place.gender?' ('+t(genderWord[place.gender])+')':''):''));
}

/**
 * Tilts the seated cabin in 3D. It only turns while the pointer is held
 * down and dragged. This is the fallback for browsers without WebGL.
 */
function enableCabin(){
    const cabin=$('.cabin');
    const view={turn:0,tilt:48};
    let press=null, dragged=false;
    function apply(turn,tilt){
        view.turn=Math.max(-40,Math.min(40,turn));
        view.tilt=Math.max(0,Math.min(62,tilt));
        $('#seatmap').style.setProperty('--turn',view.turn+'deg');
        $('#seatmap').style.setProperty('--tilt',view.tilt+'deg');
    }
    cabin.addEventListener('pointerdown',event=>{
        if(!event.isPrimary || event.button!==0 || event.target.closest('.turn'))return;
        press={id:event.pointerId,x:event.clientX,y:event.clientY,turn:view.turn,tilt:view.tilt};
        dragged=false;
    });
    cabin.addEventListener('pointermove',event=>{
        if(press?.id!==event.pointerId)return;
        const dx=event.clientX-press.x, dy=event.clientY-press.y;
        if(!dragged && Math.hypot(dx,dy)<6)return;
        if(!dragged){
            dragged=true;
            cabin.setPointerCapture(event.pointerId);
            cabin.classList.add('dragging');
        }
        apply(press.turn+dx*.3,press.tilt-dy*.3);
    });
    const release=()=>{press=null;cabin.classList.remove('dragging')};
    for(const type of ['pointerup','pointercancel','lostpointercapture'])cabin.addEventListener(type,release);
    cabin.addEventListener('click',event=>{
        if(dragged){
            event.stopPropagation();
            event.preventDefault();
            dragged=false;
        }
    },true);
    cabin.addEventListener('dblclick',()=>apply(0,48));
}
if(!coach)enableCabin();

/**
 * Genders of the travellers already booked next to a place.
 *
 * @return {string[]}
 */
function neighbourGenders(place){
    return [...new Set((place.neighbours ?? []).filter(other=>other.button.disabled && other.gender).map(other=>other.gender))];
}

/**
 * What the details card says about a seat, berth or the restroom while picking.
 *
 * @return {{title: string, facts: string[], status: string, state: string}}
 */
function describe(place){
    if(place.toilet){
        return {title:t('បន្ទប់ទឹក'),facts:[t('ខាងក្រោយបង្អស់ · ក្រោយគ្រែ 16–18 · ជាន់ក្រោម'),t('បង្គន់ · ទឹកលាងដៃ · កញ្ចក់')],status:t('ចុចដើម្បីបើកទ្វារមើលខាងក្នុង'),state:'free'};
    }
    const facts=place.level===undefined
        ? [t({window:'ជាប់បង្អួច',aisle:'ជាប់ផ្លូវដើរ',middle:'កៅអីកណ្ដាល'}[place.position]),t('ជួរទី :row',{row:place.rowNumber})]
        : [place.level?'ជាន់លើ':'ជាន់ក្រោម',place.z>0?'ជួរគ្រែទោល':'ជួរគ្រែគូ',Math.abs(place.z)>.5?'ជាប់បង្អួច':'ជាប់ផ្លូវដើរ',
            ...(place.column===lastColumn?['ជាប់បន្ទប់ទឹក']:[])].map(fact=>t(fact));
    const fare=Number(trip?.dataset.fare ?? 0).toLocaleString('en-US')+' ៛';
    if(place.button.disabled){
        const who=t(place.gender?'បានកក់ដោយអ្នកដំណើរ'+genderWord[place.gender]:'បានកក់ដោយអ្នកដំណើរម្នាក់');
        return {title:placeName(place),facts:[...facts,who],status:t('មិនអាចជ្រើសរើស ឬកែប្រែបានទេ'),state:'sold '+(place.gender ?? '')};
    }
    const beside=neighbourGenders(place).map(gender=>t('នៅក្បែរអ្នកដំណើរ'+genderWord[gender]));
    const [status,state]=selected.has(place) ? [t('បានជ្រើសរើស · ចុចម្ដងទៀតដើម្បីដកចេញ'),'chosen']
        : [t('ទំនេរ · :fare · ចុចដើម្បីជ្រើសរើស',{fare}),'free'];
    return {title:placeName(place),facts:[...facts,...beside],status,state};
}

function totalFare(){
    return (selected.size*trip.dataset.fare).toLocaleString('en-US')+' ៛';
}

const pickedChips=new Map();
/**
 * Picked places as removable chips in the booking dock. A chip stays put
 * while its place stays chosen, so only a newly chosen place animates in.
 */
function renderPicked(){
    for(const [place,chip] of pickedChips){
        if(!selected.has(place)){chip.remove();pickedChips.delete(place)}
    }
    for(const place of selected){
        if(pickedChips.has(place))continue;
        const chip=element('button',{type:'button',className:'pick'});
        chip.append(element('span',{textContent:placeName(place)}),element('i',{textContent:'×',ariaHidden:'true'}));
        chip.setAttribute('aria-label',t('ដក:noun :seat ចេញ',{noun:seatNoun(),seat:place.label}));
        chip.onclick=()=>toggle(place);
        pickedChips.set(place,chip);
        $('#picked').append(chip);
    }
}

function update(){
    for(const place of places){
        place.button.setAttribute('aria-pressed',selected.has(place));
    }
    $('#summary').textContent=selected.size
        ? t(isSleeper()?':count គ្រែ':':count កៅអី',{count:selected.size})+' · '+totalFare()
        : t('ជ្រើសរើស:nounរបស់អ្នកនៅលើរថយន្ត',{noun:seatNoun()});
    renderPicked();
    $('#clear').hidden=stage!==1 || !selected.size;
    $('#next').disabled=!selected.size;
    $('#next').textContent=t(stage===1 && coach?(isSleeper()?'មើលកន្លែងគេង':'មើលពីកៅអី'):'បន្តទៅបង់ប្រាក់');
    coach?.paint();
}

let previewOnly=false;
$('#centerView').onclick=()=>{
    coach?.reset();
};
$('#previewCabin').onclick=()=>{
    const type=document.body.dataset.vehicle;
    previewRoom(type==='sleeper'?'double':type);
};

function go(to){
    const sleeper=isSleeper();
    if(peeking)closeToilet();
    stage=to;
    $('#departures').hidden=stage!==0;
    $('#back').hidden=$('#bar').hidden=stage===0;
    $('#map').hidden=stage!==1;
    $('#seatmap').hidden=sleeper || !!coach;
    $('#labels').hidden=stage!==1 || (!coach && !sleeper);
    $('#pickNoun').textContent=seatNoun();
    picking?.clear();
    document.body.dataset.step=stage;
    document.body.dataset.vehicle=trip.dataset.vehicle;

    $('#centerView').hidden=to!==2;
    const place=[...selected].at(-1);
    if(to===2)describeBed(place);
    coach?.move(to,place);
    if(stage){
        scrollTo(0,0);
        update();
    }else{
        $('#results').scrollIntoView();
    }
}
function setVehicle(type,seats,{drive=false}={}){
    document.body.dataset.vehicle=type;
    for(const name of document.querySelectorAll('.models [data-model]'))name.hidden=name.dataset.model!==type;
    for(const dot of document.querySelectorAll('.models [data-dot]'))dot.classList.toggle('on',dot.dataset.dot===type);
    if(!coach)return;
    $('#labels').replaceChildren(...seats.map(place=>place.button),...(type==='sleeper'?[toilet.button]:[]));
    coach.vehicle(type,seats,type==='sleeper'?toilet:null,{drive});
}
// The hero's ‹ › arrows step through the fleet, keeping the same view.
const fleetOrder=[...document.querySelectorAll('.models [data-model]')].map(name=>name.dataset.model);
document.querySelectorAll('.models [data-turn]').forEach(arrow=>arrow.onclick=()=>{
    const at=fleetOrder.indexOf(document.body.dataset.vehicle);
    const type=fleetOrder[(at+Number(arrow.dataset.turn)+fleetOrder.length)%fleetOrder.length];
    setVehicle(type,type==='sleeper'?berths:buildSeatmap(type,new Map()),{drive:true});
});
// The top bar turns solid once the page scrolls under it.
const markScrolled=()=>document.body.classList.toggle('scrolled',scrollY>40);
addEventListener('scroll',markScrolled,{passive:true});
markScrolled();
// Light and dark mode, remembered on this device.
$('#theme').onclick=()=>{
    const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';
    document.documentElement.dataset.theme=theme;
    localStorage.setItem('nhatrip-theme',theme);
};
// Cards glide up softly the first time they scroll into view.
const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries){
        if(!entry.isIntersecting)continue;
        entry.target.classList.add('shown');
        reveal.unobserve(entry.target);
    }
},{rootMargin:'0px 0px -40px'});
document.querySelectorAll('.ride,.fleet article,.promises li').forEach((card,i)=>{
    card.classList.add('reveal');
    card.style.setProperty('--reveal-delay',(i%6)*45+'ms');
    reveal.observe(card);
});
$('#labels').hidden=true;
document.querySelectorAll('.trip').forEach(card=>card.onclick=()=>{
    trip=card;
    const reserved=new Map(Object.entries(JSON.parse(card.dataset.reserved)).map(([seat,gender])=>[Number(seat),gender]));
    selected.clear();
    if(isSleeper()){
        places=berths;
        for(const berth of berths)markSold(berth,reserved);
    }else{
        places=buildSeatmap(card.dataset.vehicle,reserved);
    }
    $('#route').textContent=card.dataset.route+' · '+card.dataset.when;
    setVehicle(card.dataset.vehicle,places);
    go(1);
});
$('#clear').onclick=()=>{selected.clear();update()};

/**
 * Swings the restroom door open and moves the camera in to look around.
 */
function openToilet(){
    if(!coach || stage!==1)return;
    peeking=true;
    picking?.clear();
    document.body.classList.add('peeking');
    coach.peek(true);
}
function closeToilet(){
    peeking=false;
    document.body.classList.remove('peeking');
    coach?.peek(false);
}
$('#leaveToilet').onclick=closeToilet;

function previewRoom(kind){
    if(!coach)return;
    previewOnly=true;
    const url=new URL(location.href);
    url.searchParams.set('cabin',kind);
    history.replaceState(null,'',url);
    stage=2;
    $('#departures').hidden=true;
    $('#back').hidden=false;
    $('#demoRooms').hidden=false;
    document.body.dataset.step=2;
    const type=['bus','van'].includes(kind)?kind:'sleeper';
    const seats=type==='sleeper'?berths:buildSeatmap(type,new Map());
    const place=type==='sleeper'?seats.find(b=>b.level===1 && b.x>5 && (kind==='single'?b.z>0:b.z<0))
        :seats.find(b=>b.id===(type==='bus'?26:10));
    $('#demoRooms a').href='/?vehicle='+type+'#results';
    $('#centerView').hidden=false;
    setVehicle(type,seats);
    describeBed(place);
    coach.move(2,place);
    scrollTo({top:0,behavior:'instant'});
}
document.querySelectorAll('[data-room]').forEach(button=>{
    button.onclick=()=>previewRoom(button.dataset.room);
});
$('#back').onclick=()=>{
    if(peeking)return closeToilet();
    if(!previewOnly)return go(stage-1);
    previewOnly=false;
    stage=0;
    $('#demoRooms').hidden=$('#back').hidden=true;
    $('#departures').hidden=false;
    document.body.dataset.step=0;
    $('#centerView').hidden=true;
    coach.move(0);
    const url=new URL(location.href);
    url.searchParams.delete('cabin');
    history.replaceState(null,'',url);
};

$('#swap').onclick=()=>{
    const from=$('.search [name=from]'), to=$('.search [name=to]');
    if(!to.value)return;
    [from.value,to.value]=[to.value,from.value];
};
$('#sort')?.addEventListener('change',event=>event.target.form.submit());

/**
 * Warns, without blocking, when a chosen place shares a row or compartment
 * with a traveller of the other gender.
 */
function checkNeighbours(){
    const gender=$('#checkout [name=gender]:checked')?.value;
    const notes=gender ? [...selected].flatMap(place=>neighbourGenders(place)
        .filter(other=>other!==gender)
        .map(other=>t(':Noun :seat នៅក្បែរអ្នកដំណើរ'+genderWord[other]+'។',{noun:seatNoun(),seat:place.label}))) : [];
    $('#neighbourNote').hidden=!notes.length;
    $('#neighbourText').textContent=notes.join(' ');
}
document.querySelectorAll('#checkout [name=gender]').forEach(input=>input.addEventListener('change',checkNeighbours));
$('#changeSeats').onclick=()=>{
    $('#checkout').close();
    go(1);
};

$('#next').onclick=()=>{
    if(stage===1 && (coach || isSleeper()))return go(2);
    $('#checkout form').action='/book/'+encodeURIComponent(trip.dataset.code);
    $('#fields').replaceChildren(...[...selected].map(place=>element('input',{type:'hidden',name:'seats[]',value:place.id})));
    $('#tripRoute').textContent=trip.dataset.route;
    $('#tripWhen').textContent=trip.dataset.when+' · '+trip.dataset.vehicleLabel;
    $('#tripSeats').replaceChildren(...[...selected].map(place=>element('span',{textContent:placeName(place)})));
    $('#tripTotal').textContent=totalFare();
    $('#tripCode').textContent=trip.dataset.code;
    checkNeighbours();
    openCheckout({amount:selected.size*Number(trip.dataset.fare),code:trip.dataset.code});
    $('#checkout').showModal();
    document.body.classList.add('paying');
};
$('#checkout').addEventListener('close',()=>document.body.classList.remove('paying'));
document.querySelectorAll('dialog').forEach(dialog=>{
    const close=element('button',{type:'button',className:'close',textContent:'×'});
    close.setAttribute('aria-label',t('បិទ'));
    close.onclick=()=>dialog.close();
    dialog.prepend(close);
});
$('.notice')?.showModal();
if(coach){
    enableExploration({coach,stage:()=>stage});
    picking=enableSeatPicking({coach,stage:()=>peeking?-1:stage,places:()=>isSleeper()?[...places,toilet]:places,toggle,describe});
}
const cabin=new URLSearchParams(location.search).get('cabin');
if(['single','double','bus','van'].includes(cabin))previewRoom(cabin);
