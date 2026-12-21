import {createCoachStage} from './coach-stage.js';

const canvas=document.getElementById('panelCoach');
const model=canvas.parentElement;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

function preview(){
    const {renderer,scene,camera}=createCoachStage(canvas,draw,canvas.dataset.brand);
    renderer.setPixelRatio(Math.max(1,Math.min(devicePixelRatio,1.75)));
    scene.fog=null;
    scene.environmentIntensity=1.05;
    let yaw=-.66, elevation=.16, drag=null;

    function draw(){
        if(!canvas.clientWidth || !canvas.clientHeight)return;
        const lengthInView=Math.abs(Math.cos(yaw));
        const distance=Math.max(14.4+Math.sin(elevation)*10, (11+16*lengthInView)/camera.aspect);
        camera.position.set(
            Math.sin(yaw)*Math.cos(elevation)*distance,
            1.85+Math.sin(elevation)*distance,
            Math.cos(yaw)*Math.cos(elevation)*distance
        );
        camera.lookAt(0,1.85,0);
        renderer.render(scene,camera);
        model.classList.add('ready');
    }
    function resize(){
        const {clientWidth:w,clientHeight:h}=canvas;
        if(!w || !h)return;
        renderer.setSize(w,h,false);
        camera.aspect=w/h;
        camera.updateProjectionMatrix();
        draw();
    }
    function turn(dx,dy){
        yaw+=dx;
        elevation=Math.max(.025,Math.min(1.15,elevation+dy));
        draw();
    }
    canvas.addEventListener('pointerdown',event=>{
        if(!event.isPrimary || event.button!==0)return;
        canvas.setPointerCapture(event.pointerId);
        drag={x:event.clientX,y:event.clientY};
    });
    canvas.addEventListener('pointermove',event=>{
        if(!drag || !event.isPrimary)return;
        turn((drag.x-event.clientX)*.012,(event.clientY-drag.y)*.008);
        drag={x:event.clientX,y:event.clientY};
    });
    canvas.addEventListener('lostpointercapture',()=>drag=null);
    canvas.addEventListener('keydown',event=>{
        const keys={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,.08],ArrowDown:[0,-.08],Home:[-.66-yaw,.16-elevation]};
        if(!Object.hasOwn(keys,event.key))return;
        event.preventDefault();
        turn(...keys[event.key]);
    });
    canvas.addEventListener('webglcontextlost',()=>model.classList.remove('ready'));
    canvas.addEventListener('webglcontextrestored',resize);
    new ResizeObserver(resize).observe(canvas);
    resize();
}

if(canvas.getContext('webgl2',{antialias:true,alpha:true}))preview();

if(!reduced.matches && matchMedia('(hover:hover)').matches){
    for(const card of document.querySelectorAll('.stats a')){
        card.addEventListener('pointermove',event=>{
            const rect=card.getBoundingClientRect();
            card.style.setProperty('--rx',(0.5-(event.clientY-rect.top)/rect.height)*7+'deg');
            card.style.setProperty('--ry',((event.clientX-rect.left)/rect.width-.5)*9+'deg');
        });
        card.addEventListener('pointerleave',()=>{
            card.style.removeProperty('--rx');
            card.style.removeProperty('--ry');
        });
    }
}
