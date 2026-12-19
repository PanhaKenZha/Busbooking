import {enableExploration} from './explore.js';
import {createCoach} from './coach.js';
import {enableSeatPicking} from './seat-picker.js';

const $ = selector => document.querySelector(selector);
const selected = new Set();
function describeBed(berth){
    $('#viewingBed').textContent='កំពុងមើល '+berth.label;
    if(previewOnly){
        const kind=berth.level===undefined?document.body.dataset.vehicle:berth.z>0?'single':'double';
        for(const button of document.querySelectorAll('[data-room]')){
            button.setAttribute('aria-pressed',button.dataset.room===kind);
        }
    }
}
$('#coach').addEventListener('viewberth',event=>describeBed(event.detail));
const berths = [];
let trip, stage=0, coach, picking, places=berths;

/**
 * Adds a free place to the booking, or takes a chosen one back out.
 */
function toggle(place){
    if(place.button.disabled)return;
    if(!selected.delete(place))selected.add(place);
    update();
}

for(const level of [1,0]){
    for(let column=0; column<6; column++){
        for(let row=0; row<3; row++){
            const number=column*3+(column%2?3-row:row+1);
            const id=number<=16 ? number+level*16 : number+16+level*2;
            const label=number+(level?'U':'L');
            const button=document.createElement('button');
            button.textContent=label;
            button.setAttribute('aria-label',(level?'ជាន់លើ':'ជាន់ក្រោម')+' កន្លែងលេខ '+number);
            const berth={id,label,level,x:-4.19+column*1.98,z:[-1.03,-.28,1.03][row],button};
            button.onclick=()=>toggle(berth);
            $('#labels').append(button);
            berths.push(berth);
        }
    }
}

try {
    coach=createCoach($('#coach'),berths);
} catch(error) {
    console.warn('3D unavailable',error);
    document.body.classList.add('flat');
}

const isSleeper=()=>trip?.dataset.vehicle==='sleeper';
const seatNoun=()=>isSleeper()?'គ្រែ':'កៅអី';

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

function buildSeatmap(vehicle,reserved){
    const {columns,rows}=floorPlan(vehicle);
    const map=$('#seatmap');
    const seats=[], cells=[];
    map.style.setProperty('--columns',columns);
    map.dataset.vehicle=vehicle;
    for(const [rowIndex,row] of rows.entries()){
        for(const [column,cell] of row.entries()){
            if(typeof cell==='number' && cell>0){
                const button=document.createElement('button');
                const seat={id:cell,label:String(cell),button,row:rowIndex,column,
                    rowNumber:vehicle==='van'?rowIndex+1:rowIndex,
                    position:column===0 || column===columns-1?'window':row[column-1]===0 || row[column+1]===0?'aisle':'middle'};
                button.type='button';
                button.append(Object.assign(document.createElement('i'),{textContent:cell}));
                button.setAttribute('aria-label','កៅអីលេខ '+cell);
                button.disabled=reserved.includes(cell);
                button.onclick=()=>toggle(seat);
                seats.push(seat);
                cells.push(button);
            }else{
                const space=document.createElement('span');
                space.className=cell||'aisle';
                space.textContent={driver:'អ្នកបើកបរ',door:'ទ្វារ'}[cell]??'';
                cells.push(space);
            }
        }
    }
    if(!coach)map.replaceChildren(...cells);
    return seats;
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
 * What the details card says about a seat or berth while picking.
 *
 * @return {{title: string, facts: string[], status: string, state: string}}
 */
function describe(place){
    const facts=place.level===undefined
        ? [{window:'ជាប់បង្អួច',aisle:'ជាប់ផ្លូវដើរ',middle:'កៅអីកណ្ដាល'}[place.position],'ជួរទី '+place.rowNumber]
        : [place.level?'ជាន់លើ':'ជាន់ក្រោម',place.z>0?'ជួរគ្រែទោល':'ជួរគ្រែគូ',Math.abs(place.z)>.5?'ជាប់បង្អួច':'ជាប់ផ្លូវដើរ'];
    const fare=Number(trip?.dataset.fare ?? 0).toLocaleString('en-US')+' ៛';
    const [status,state]=place.button.disabled ? ['បានកក់រួចហើយ','sold']
        : selected.has(place) ? ['បានជ្រើសរើស · ចុចម្ដងទៀតដើម្បីដកចេញ','chosen']
        : ['ទំនេរ · '+fare+' · ចុចដើម្បីជ្រើសរើស','free'];
    return {title:seatNoun()+' '+place.label,facts,status,state};
}

function totalFare(){
    return (selected.size*trip.dataset.fare).toLocaleString('en-US')+' ៛';
}

function update(){
    for(const place of places){
        place.button.setAttribute('aria-pressed',selected.has(place));
    }
    $('#summary').textContent=selected.size
        ? seatNoun()+' '+[...selected].map(place=>place.label).join(', ')
        : 'ជ្រើសរើស'+seatNoun()+'របស់អ្នក';
    $('#clear').hidden=stage!==1 || !selected.size;
    $('#next').disabled=!selected.size;
    $('#next').textContent=(stage===1 && coach?(isSleeper()?'មើលកន្លែងគេង':'មើលពីកៅអី'):'បន្ត')+' · '+totalFare();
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
function setVehicle(type,seats){
    document.body.dataset.vehicle=type;
    for(const item of document.querySelectorAll('[data-model]')){
        item.setAttribute('aria-pressed',item.dataset.model===type);
    }
    if(!coach)return;
    $('#labels').replaceChildren(...seats.map(place=>place.button));
    coach.vehicle(type,seats);
}
document.querySelectorAll('[data-model]').forEach(item=>item.onclick=()=>{
    const type=item.dataset.model;
    setVehicle(type,type==='sleeper'?berths:buildSeatmap(type,[]));
});
$('#labels').hidden=true;
document.querySelectorAll('.trip').forEach(card=>card.onclick=()=>{
    trip=card;
    const reserved=JSON.parse(card.dataset.reserved).map(Number);
    selected.clear();
    if(isSleeper()){
        places=berths;
        for(const b of berths)b.button.disabled=reserved.includes(b.id);
    }else{
        places=buildSeatmap(card.dataset.vehicle,reserved);
    }
    $('#route').textContent=card.dataset.route+' · '+card.dataset.when;
    setVehicle(card.dataset.vehicle,places);
    go(1);
});
$('#clear').onclick=()=>{selected.clear();update()};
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
    const seats=type==='sleeper'?berths:buildSeatmap(type,[]);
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

$('#next').onclick=()=>{
    if(stage===1 && (coach || isSleeper()))return go(2);
    $('#checkout form').action='/book/'+encodeURIComponent(trip.dataset.code);
    $('#fields').replaceChildren(...[...selected].map(place=>Object.assign(document.createElement('input'),{
        type:'hidden',name:'seats[]',value:place.id
    })));
    const rows=[
        ['ខ្សែផ្លូវ',trip.dataset.route],
        ['ម៉ោងចេញ',trip.dataset.when],
        ['រថយន្ត',trip.dataset.vehicleLabel+' · '+trip.dataset.code],
        [seatNoun(),[...selected].map(place=>place.label).join(', ')],
        ['សរុប',totalFare()],
    ];
    $('#details').replaceChildren(...rows.flatMap(([term,value])=>[
        Object.assign(document.createElement('dt'),{textContent:term}),
        Object.assign(document.createElement('dd'),{textContent:value}),
    ]));
    $('#checkout').showModal();
};
document.querySelectorAll('dialog').forEach(dialog=>{
    const close=document.createElement('button');
    close.className='close';
    close.type='button';
    close.textContent='×';
    close.setAttribute('aria-label','បិទ');
    close.onclick=()=>dialog.close();
    dialog.prepend(close);
});
$('.notice')?.showModal();
if(coach){
    enableExploration({coach,stage:()=>stage});
    picking=enableSeatPicking({coach,stage:()=>stage,places:()=>places,toggle,describe});
}
const cabin=new URLSearchParams(location.search).get('cabin');
if(['single','double','bus','van'].includes(cabin))previewRoom(cabin);
