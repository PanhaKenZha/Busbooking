import * as T from 'three';

/**
 * Sunset countryside seen through the berth windows: sky with a temple on the
 * horizon, sugar palms, rice paddies and the road. Every layer scrolls past at
 * the coach's speed, so perspective alone gives the parallax of a moving bus.
 */
export function createScenery() {
    const group = new T.Group();
    const layers = [], far = [];
    const speed = 7, ground = -1.1, eye = .96;

    function texture(width,height,paint,repeatX=1,repeatY=1) {
        const surface=document.createElement('canvas');
        surface.width=width; surface.height=height;
        paint(surface.getContext('2d'),width,height);
        const map=new T.CanvasTexture(surface);
        map.colorSpace=T.SRGBColorSpace;
        map.wrapS=T.RepeatWrapping;
        map.wrapT=repeatY===1?T.ClampToEdgeWrapping:T.RepeatWrapping;
        map.repeat.set(repeatX,repeatY);
        map.anisotropy=8;
        return map;
    }
    /** Draws something at x and again across the seam so the strip tiles. */
    function wrapped(width,x,reach,draw) {
        draw(x);
        if(x<reach)draw(x+width);
        if(x>width-reach)draw(x-width);
    }
    function palm(c,x,base,height,crown,color) {
        const top=base-height, lean=crown*(Math.random()-.5)*.5;
        c.strokeStyle=c.fillStyle=color;
        c.lineCap='round';
        c.lineWidth=Math.max(1.5,crown*.16);
        c.beginPath();
        c.moveTo(x,base);
        c.quadraticCurveTo(x+lean*2,base-height*.5,x+lean,top);
        c.stroke();
        c.lineWidth=Math.max(1,crown*.05);
        for(let i=0;i<44;i++){
            const angle=Math.PI*2*i/44+Math.random()*.15;
            const reach=crown*(.75+Math.random()*.35);
            c.beginPath();
            c.moveTo(x+lean,top);
            c.lineTo(x+lean+Math.cos(angle)*reach,top+Math.sin(angle)*reach*.85);
            c.stroke();
        }
        c.beginPath();
        c.arc(x+lean,top,crown*.4,0,Math.PI*2);
        c.fill();
    }
    function tower(c,x,base,height,width) {
        c.beginPath();
        c.moveTo(x-width/2,base);
        c.lineTo(x-width/2,base-height*.35);
        c.quadraticCurveTo(x-width*.42,base-height*.85,x,base-height);
        c.quadraticCurveTo(x+width*.42,base-height*.85,x+width/2,base-height*.35);
        c.lineTo(x+width/2,base);
        c.fill();
    }

    // Distant sky, hills, temple and tree line: slides slowly, like the horizon.
    const farWidth=260, farHeight=70, horizon=.62;
    const sky=texture(2048,512,(c,w,h)=>{
        const line=h*horizon;
        const glow=c.createLinearGradient(0,0,0,line);
        glow.addColorStop(0,'#22336a');
        glow.addColorStop(.38,'#46508f');
        glow.addColorStop(.62,'#a7699c');
        glow.addColorStop(.85,'#f28a62');
        glow.addColorStop(1,'#ffbf75');
        c.fillStyle=glow;
        c.fillRect(0,0,w,line);
        for(let i=0;i<34;i++){
            const x=Math.random()*w, y=line*(.2+Math.random()*.62);
            const rx=60+Math.random()*190, ry=4+Math.random()*9;
            wrapped(w,x,rx,at=>{
                c.fillStyle=`rgba(${110+y/line*120|0},${80+y/line*40|0},${150-y/line*40|0},.45)`;
                c.beginPath(); c.ellipse(at,y,rx,ry,0,0,Math.PI*2); c.fill();
                c.fillStyle='rgba(255,170,140,.28)';
                c.beginPath(); c.ellipse(at,y+ry*.6,rx*.8,ry*.4,0,0,Math.PI*2); c.fill();
            });
        }
        const ridge=(x,a,b)=>Math.sin(x/w*Math.PI*2*a)*b+Math.sin(x/w*Math.PI*2*(a*3+1))*b*.4;
        c.fillStyle='#6a5f86';
        c.beginPath(); c.moveTo(0,line);
        for(let x=0;x<=w;x+=8)c.lineTo(x,line-22-ridge(x,3,12));
        c.lineTo(w,line); c.fill();
        c.fillStyle='#2a2638';
        const temple=w*.62;
        c.fillRect(temple-70,line-10,140,10);
        c.fillRect(temple-50,line-18,100,8);
        for(const [dx,height,width] of [[-46,30,13],[46,30,13],[-24,38,15],[24,38,15],[0,52,19]]){
            tower(c,temple+dx,line-18,height,width);
        }
        c.fillStyle='#15201b';
        c.beginPath(); c.moveTo(0,line+2);
        for(let x=0;x<=w;x+=6)c.lineTo(x,line-4-Math.abs(ridge(x,11,4)));
        c.lineTo(w,line+2); c.fill();
        for(let i=0;i<70;i++){
            const x=Math.random()*w, height=10+Math.random()*26;
            wrapped(w,x,12,at=>palm(c,at,line-2,height,4+height*.18,'#121b17'));
        }
        const field=c.createLinearGradient(0,line,0,h);
        field.addColorStop(0,'#26331f');
        field.addColorStop(1,'#0e170f');
        c.fillStyle=field;
        c.fillRect(0,line,w,h-line);
        for(let i=0;i<60;i++){
            const x=Math.random()*w, y=line+4+Math.random()*(h-line)*.35, width=40+Math.random()*160;
            wrapped(w,x,width,at=>{
                c.fillStyle=`rgba(255,${150+Math.random()*40|0},120,${.12+Math.random()*.18})`;
                c.fillRect(at,y,width,1+Math.random()*2);
            });
        }
    });

    // Sugar palms and scrub around 30 m out.
    const palms=texture(2048,320,(c,w,h)=>{
        const phases=[0,1,2,3].map(()=>Math.random()*Math.PI*2);
        const scrub=x=>[[7,9],[19,5],[43,3],[97,2]].reduce((sum,[f,a],i)=>sum+Math.abs(Math.sin(x/w*Math.PI*2*f+phases[i]))*a,0);
        for(let i=0;i<18;i++){
            const x=Math.random()*w, height=100+Math.random()*90;
            wrapped(w,x,40,at=>palm(c,at,h-8,height,24+Math.random()*8,'#08100c'));
        }
        c.fillStyle='#0b150f';
        c.beginPath(); c.moveTo(0,h);
        for(let x=0;x<=w;x+=4)c.lineTo(x,h-6-scrub(x));
        c.lineTo(w,h); c.fill();
    });

    // Rice paddies: planted rows in varied greens, a few flooded plots
    // catching the dusk sky, separated by raised earth bunds.
    const paddies=texture(512,512,(c,w,h)=>{
        c.fillStyle='#2b4321';
        c.fillRect(0,0,w,h);
        const cuts=[0,.27,.55,.8,1];
        for(let row=0;row<4;row++){
            const y=cuts[row]*h, ch=(cuts[row+1]-cuts[row])*h;
            const split=row%2?.6:.4;
            for(const [from,to] of [[0,split],[split,1]]){
                const x=from*w, cw=(to-from)*w;
                if(Math.random()<.22){
                    const water=c.createLinearGradient(x,y,x,y+ch);
                    water.addColorStop(0,'#5c6077');
                    water.addColorStop(1,'#8e6f6c');
                    c.fillStyle=water;
                    c.fillRect(x,y,cw,ch);
                    c.fillStyle='rgba(60,90,45,.55)';
                    for(let s=0;s<cw;s+=9)c.fillRect(x+s,y,2,ch);
                }else{
                    const tone=34+Math.random()*12;
                    for(let s=0;s<cw;s+=5){
                        c.fillStyle=`hsl(${88+Math.random()*12},${tone}%,${s%10?21:16}%)`;
                        c.fillRect(x+s,y,4,ch);
                    }
                }
            }
            c.fillStyle='#4a5631';
            c.fillRect(0,y,w,4);
            c.fillRect(split*w-2,y,4,ch);
        }
    },20,20);

    const asphalt=texture(256,308,(c,w,h)=>{
        c.fillStyle='#2c2d31';
        c.fillRect(0,0,w,h);
        for(let i=0;i<2500;i++){
            c.fillStyle=Math.random()<.5?'#3a3b40':'#232428';
            c.fillRect(Math.random()*w,Math.random()*h,2,2);
        }
        c.fillStyle='#e9e6dc';
        c.fillRect(0,h*.1,w,6);
        c.fillRect(0,h*.9-6,w,6);
        c.fillRect(0,h*.5-3,w*.3,6);
    },20,1);

    function add(shape,map,rate,y,rx=0,transparent=false) {
        const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:transparent?.4:0});
        const surface=new T.Mesh(shape,material);
        surface.position.y=y;
        surface.rotation.x=rx;
        group.add(surface);
        if(rate)layers.push({map,rate});
        return surface;
    }

    // The horizon wraps all the way round, far enough away to stay still.
    const radius=95;
    sky.repeat.x=Math.round(Math.PI*2*radius/farWidth);
    far.push(add(new T.CylinderGeometry(radius,radius,farHeight,96,1,true),sky,0,0));
    const zenith=add(new T.CircleGeometry(radius,48),null,0,0,Math.PI/2);
    zenith.material.color.set(0x22336a);
    far.push(zenith);

    // Palms on two half rings: on both sides they flow from the front of the
    // coach towards the back, just as they would from a moving bus.
    for(const [start,flow] of [[-Math.PI/2,-1],[Math.PI/2,1]]){
        const map=palms.clone();
        map.needsUpdate=true;
        add(new T.CylinderGeometry(30,30,25,64,1,true,start,Math.PI),map,flow*speed/(Math.PI*30),ground+12.5,0,true);
    }
    const fallback=add(new T.PlaneGeometry(200,200),paddies,-speed/10,ground,-Math.PI/2);
    new T.TextureLoader().load('/assets/nhatrip/countryside.png',map=>{
        map.colorSpace=T.SRGBColorSpace;
        map.wrapS=T.RepeatWrapping;
        map.repeat.x=2;
        const landscape=add(new T.CylinderGeometry(46,46,62,128,1,true),map,0,eye+3.5);
        fallback.visible=false;
        far.push(landscape);
        landscape.position.y-=group.position.y;
    });
    add(new T.PlaneGeometry(200,12),asphalt,-speed/10,ground+.01,-Math.PI/2);
    const farCenter=eye+farHeight*(horizon-.5);
    const farTop=farCenter+farHeight/2;

    return {
        group,
        /**
         * Centres the countryside on the deck being viewed; the upper deck
         * sits higher, but the horizon always stays at eye level.
         */
        place(z,upper) {
            group.position.set(0,upper?-1.36:0,z);
            far[0].position.y=farCenter-group.position.y;
            far[1].position.y=farTop-group.position.y;
            if(far[2])far[2].position.y=eye+3.5-group.position.y;
        },
        scroll(seconds) {
            for(const {map,rate} of layers)map.offset.x=(map.offset.x+rate*seconds)%1;
        },
    };
}
