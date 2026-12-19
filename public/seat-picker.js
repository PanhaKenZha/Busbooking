/**
 * Choosing places on the 3D cutaway: drag to orbit, scroll or pinch to zoom,
 * double-click to straighten up, hover a seat or berth for its details and
 * click it to add it to (or take it out of) the booking. The number chips
 * over each place stay keyboard and screen-reader friendly.
 */
export function enableSeatPicking({coach, stage, places, toggle, describe}){
    const canvas=document.querySelector('#coach');
    const labels=document.querySelector('#labels');
    const tip=document.querySelector('#seatTip');
    const touches=new Map();
    let press=null, hovered=null, tipTimer=null;
    const picking=()=>stage()===1;
    const placeOf=button=>places().find(place=>place.button===button) ?? null;

    function line(tag,text){
        return Object.assign(document.createElement(tag),{textContent:text});
    }
    function showTip(){
        clearTimeout(tipTimer);
        if(!hovered || !picking()){
            tip.hidden=true;
            return;
        }
        const {title,facts,status,state}=describe(hovered);
        const {x,y}=coach.screen(hovered);
        tip.dataset.state=state;
        tip.replaceChildren(line('b',title),line('span',facts.join(' · ')),line('em',status));
        tip.style.left=Math.min(Math.max(x,120),innerWidth-120)+'px';
        tip.style.top=y+'px';
        tip.classList.toggle('below',y<180);
        tip.hidden=false;
    }
    function hover(place){
        if(place===hovered)return showTip();
        hovered?.button.classList.remove('hovered');
        hovered=place;
        hovered?.button.classList.add('hovered');
        coach.hover(place);
        canvas.style.cursor=!place?'':place.button.disabled?'not-allowed':'pointer';
        showTip();
    }
    function choose(place){
        if(!place.button.disabled)toggle(place);
        hover(place);
    }
    function turn(dx,dy){
        const scale=Math.PI/Math.min(innerWidth,innerHeight);
        coach.look(-dx*scale,dy*scale*.7);
    }
    function spread(){
        const [a,b]=touches.values();
        return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
    }

    canvas.addEventListener('pointerdown',event=>{
        if(!picking())return;
        if(event.pointerType==='touch')touches.set(event.pointerId,event);
        if(touches.size>1){
            press=null;
            return;
        }
        if(!event.isPrimary || event.button!==0)return;
        canvas.setPointerCapture(event.pointerId);
        press={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY,moved:false};
    });
    canvas.addEventListener('pointermove',event=>{
        if(!picking())return;
        if(touches.has(event.pointerId) && touches.size===2){
            const before=spread();
            touches.set(event.pointerId,event);
            coach.zoom(spread()/before);
            hover(null);
            return;
        }
        if(touches.has(event.pointerId))touches.set(event.pointerId,event);
        if(press?.id!==event.pointerId){
            if(event.pointerType==='mouse' && !press)hover(coach.pick(event.clientX,event.clientY));
            return;
        }
        if(!press.moved && Math.hypot(event.clientX-press.x,event.clientY-press.y)<6)return;
        if(!press.moved){
            press.moved=true;
            hover(null);
        }
        turn(event.clientX-press.lastX,event.clientY-press.lastY);
        press.lastX=event.clientX;
        press.lastY=event.clientY;
    });
    canvas.addEventListener('pointerup',event=>{
        touches.delete(event.pointerId);
        if(!picking() || press?.id!==event.pointerId)return;
        const tapped=!press.moved;
        press=null;
        if(!tapped)return;
        const place=coach.pick(event.clientX,event.clientY);
        if(!place)return hover(null);
        choose(place);
        if(event.pointerType!=='mouse')tipTimer=setTimeout(()=>hover(null),2200);
    });
    for(const type of ['pointercancel','lostpointercapture']){
        canvas.addEventListener(type,event=>{
            touches.delete(event.pointerId);
            if(press?.id===event.pointerId)press=null;
        });
    }
    canvas.addEventListener('pointerleave',()=>{
        if(!press)hover(null);
    });
    canvas.addEventListener('wheel',event=>{
        if(!picking())return;
        event.preventDefault();
        const multiplier=event.deltaMode===1?18:event.deltaMode===2?innerHeight:1;
        coach.zoom(Math.exp(-event.deltaY*multiplier*.0015));
        hover(null);
    },{passive:false});
    canvas.addEventListener('dblclick',()=>{
        if(picking())coach.reset();
    });

    // The chips mirror the 3D seats: hovering or focusing one lights it up.
    labels.addEventListener('pointerover',event=>{
        const button=event.target.closest('button');
        if(button && picking())hover(placeOf(button));
    });
    labels.addEventListener('pointerout',event=>{
        if(event.target.closest('button') && !labels.contains(event.relatedTarget))hover(null);
    });
    labels.addEventListener('focusin',event=>{
        if(picking())hover(placeOf(event.target.closest('button')));
    });
    labels.addEventListener('focusout',()=>hover(null));
    labels.addEventListener('click',()=>showTip());

    const keys={ArrowLeft:[-40,0],ArrowRight:[40,0],ArrowUp:[0,-30],ArrowDown:[0,30]};
    document.addEventListener('keydown',event=>{
        if(!picking() || event.altKey || event.metaKey || event.ctrlKey || document.querySelector('dialog[open]'))return;
        if(event.target.closest('input,select,textarea'))return;
        if(Object.hasOwn(keys,event.key)){
            turn(...keys[event.key]);
            hover(null);
        }else if(event.key==='+' || event.key==='='){
            coach.zoom(1.15);
        }else if(event.key==='-'){
            coach.zoom(1/1.15);
        }else if(event.key==='Home'){
            coach.reset();
        }else return;
        event.preventDefault();
    });

    return {
        clear(){
            press=null;
            touches.clear();
            hover(null);
        },
    };
}
