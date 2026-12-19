export function enableExploration({coach,stage}){
    const canvas=document.querySelector('#coach');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let drag=null, hover=null;
    function rotate(dx,dy){
        const scale=Math.PI/Math.min(innerWidth,innerHeight);
        coach?.look(dx*scale*(stage()===2?1:-1),dy*scale);
    }
    function scroll(event){
        if(stage()!==2)return;
        if(event.ctrlKey || event.shiftKey){
            event.preventDefault();
            coach?.zoom(Math.exp(-event.deltaY*.004));
            return;
        }

        event.preventDefault();
        const multiplier=event.deltaMode===1?18:event.deltaMode===2?innerHeight:1;
        const dx=event.deltaX*multiplier, dy=event.deltaY*multiplier;
        if(Math.abs(dy)>Math.abs(dx) && coach.walk(dy*.0065))return;
        rotate(-Math.max(-200,Math.min(200,dx))*.38,0);
    }
    const touches=new Map();
    function spread(){
        const [a,b]=touches.values();
        return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
    }
    function down(event){
        if(stage()===2 && event.pointerType==='touch'){
            touches.set(event.pointerId,event);
            if(event.currentTarget===canvas)canvas.setPointerCapture(event.pointerId);
            if(touches.size>1)drag=null;
        }
        if(!event.isPrimary || event.button!==0 || stage()===1)return;
        const surface=event.currentTarget;
        if(surface===canvas)surface.setPointerCapture(event.pointerId);
        drag={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY};
    }
    function move(event){
        if(touches.has(event.pointerId) && touches.size===2){
            const old=spread();
            const previous=touches.get(event.pointerId);
            touches.set(event.pointerId,event);
            coach.zoom(spread()/old);
            rotate((event.clientX-previous.clientX)/2,(event.clientY-previous.clientY)/2);
            return;
        }
        if(touches.has(event.pointerId))touches.set(event.pointerId,event);
        if(stage()===1 || !event.isPrimary)return;
        const x=event.clientX, y=event.clientY;
        if(drag?.id!==event.pointerId){
            if(reduced.matches || event.pointerType!=='mouse')return;
            if(hover && hover.stage===stage()){
                rotate((x-hover.x)*.21,(y-hover.y)*.18);
            }
            hover={x,y,stage:stage()};
            return;
        }
        {
            if(event.currentTarget!==canvas){
                if(Math.hypot(x-drag.x,y-drag.y)<6)return;
                event.currentTarget.setPointerCapture(event.pointerId);
            }
            const vertical=event.pointerType==='touch' && Math.abs(y-drag.y)>Math.abs(x-drag.x)*1.4;
            if(!vertical || !coach?.walk((drag.lastY-y)*.012))rotate(x-drag.lastX,y-drag.lastY);
        }
        drag.lastX=x;
        drag.lastY=y;
    }
    function up(event){
        touches.delete(event.pointerId);
        if(drag?.id!==event.pointerId)return;
        drag=null;
    }
    for(const surface of [canvas,document.querySelector('#walkStops')]){
        surface.addEventListener('wheel',scroll,{passive:false});
        surface.addEventListener('pointerdown',down);
        surface.addEventListener('pointermove',move);
        surface.addEventListener('pointerup',up);
        surface.addEventListener('pointerleave',()=>hover=null);
        surface.addEventListener('pointerdown',()=>hover=null);
        surface.addEventListener('lostpointercapture',event=>{
            touches.delete(event.pointerId);
            drag=null;
        });
    }
    const keys={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    document.addEventListener('keydown',event=>{
        if(stage()===1 || event.altKey || event.metaKey || event.ctrlKey || document.querySelector('dialog[open]'))return;
        if(event.target.closest('input,select,textarea'))return;
        if(stage()===0 && (event.key==='ArrowUp' || event.key==='ArrowDown' || scrollY>innerHeight*.5))return;
        if((event.key==='w'||event.key==='s') && coach?.walk(event.key==='w'?.6:-.6)){
            event.preventDefault();
            return;
        }
        if(event.key==='Home'){
            coach.reset();
        }else if(Object.hasOwn(keys,event.key)){
            const [x,y]=keys[event.key];
            coach.look(x*(stage()===2?-.25:.25),-y*.18);
        }else return;
        event.preventDefault();
    });

}
