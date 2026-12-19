import * as T from 'three';
import {t} from './i18n.js';

// The same row and column indices drive the seat picker and eye positions.
export function seatedVehicle(type, tools){
    const {details,box,disk,mesh,text,ink,glass,chrome,timber,glow,merge,shadeBelow,leather,grain,weave}=tools;
    const van=type==='van';
    const length=van?7.3:14, half=length/2, side=van?1.16:1.5;
    const base=van?.55:1.03, height=van?2.72:3.56;
    const paint=van?0x354679:0x193974, brass=0xeab568;
    const exterior=new T.Group(), room=new T.Group();
    const front=van?-.44:0;
    const bodyLength=length+(van?-.88:0);
    const cabinCenter=-front;
    const nose=-half;
    const line=van?1.27:1.76;
    const arch=van?.48:.7;
    const pearl=new T.MeshPhysicalMaterial({color:0xf3f4f6,metalness:.2,roughness:.3,clearcoat:1,clearcoatRoughness:.06});
    const navy=new T.MeshPhysicalMaterial({color:0x213d84,metalness:.45,roughness:.26,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.6});
    const tinted=new T.MeshPhysicalMaterial({color:0x111723,metalness:.6,roughness:.06,clearcoat:1,envMapIntensity:2.4,side:T.DoubleSide});
    const rubber=new T.MeshStandardMaterial({color:0x14171d,roughness:.7});
    const trim=new T.MeshStandardMaterial({color:0x1b1f27,roughness:.62});
    const well=new T.MeshBasicMaterial({color:0x07090d});
    const led=new T.MeshBasicMaterial({color:0xeaf6ff});
    const amber=new T.MeshBasicMaterial({color:0xffad3b});
    const red=new T.MeshStandardMaterial({color:0xc4241a,roughness:.25,metalness:.2,emissive:0x5a0b06});
    const gold=0xd3935e;

    /** A flat four-cornered panel, corners given as [x,y,z]. */
    function quad(material,corners){
        const shape=new T.BufferGeometry();
        const [a,b,c,d]=corners;
        shape.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));
        shape.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));
        shape.computeVertexNormals();
        exterior.add(new T.Mesh(shape,material));
    }
    /** A flat plane facing -x (front), +x (rear) or ±z (sides). */
    function plane(material,x,y,z,width,height,facing){
        const flat=new T.Mesh(new T.PlaneGeometry(width,height),material);
        flat.position.set(x,y,z);
        flat.rotation.y={front:-Math.PI/2,rear:Math.PI/2,near:0,far:Math.PI}[facing];
        exterior.add(flat);
        return flat;
    }
    /** Text printed on a coloured plate: number plates, signs, badges. */
    function plate(word,{width=512,height=128,background='#ffffff',color='#14306e',font='bold 70px Arial',border=null}={}){
        const surface=document.createElement('canvas');
        surface.width=width;surface.height=height;
        const c=surface.getContext('2d');
        c.fillStyle=background;c.fillRect(0,0,width,height);
        if(border){c.strokeStyle=border;c.lineWidth=8;c.strokeRect(6,6,width-12,height-12)}
        c.fillStyle=color;c.font=font;c.textAlign='center';c.textBaseline='middle';
        c.fillText(word,width/2,height/2+4,width*.9);
        const map=new T.CanvasTexture(surface);
        map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
        return new T.MeshBasicMaterial({map});
    }
    /**
     * Glass that reads as glass: sky at the top fading through a bright
     * horizon band to the dark road reflected below, on a clearcoat.
     */
    function skyGlass(){
        const surface=document.createElement('canvas');
        surface.width=64;surface.height=256;
        const c=surface.getContext('2d'), fade=c.createLinearGradient(0,0,0,256);
        fade.addColorStop(0,'#2b3d52');fade.addColorStop(.16,'#7e98b2');fade.addColorStop(.36,'#b9c9d8');
        fade.addColorStop(.44,'#5d7287');fade.addColorStop(.62,'#202d3c');fade.addColorStop(1,'#0b1018');
        c.fillStyle=fade;c.fillRect(0,0,64,256);
        // A soft diagonal glint across the pane.
        const glint=c.createLinearGradient(0,0,64,256);
        glint.addColorStop(.3,'#ffffff00');glint.addColorStop(.42,'#ffffff26');glint.addColorStop(.5,'#ffffff00');
        c.fillStyle=glint;c.fillRect(0,0,64,256);
        const map=new T.CanvasTexture(surface);
        map.colorSpace=T.SRGBColorSpace;
        return new T.MeshPhysicalMaterial({map,metalness:.35,roughness:.05,clearcoat:1,envMapIntensity:1.4,side:T.DoubleSide});
    }
    /**
     * A windscreen facing forward, bowed back at its edges and raked back
     * towards the top: x is where its foot stands.
     */
    function windscreen(material,x,bottom,top,width,{bow=.1,rake=.1}={}){
        const shape=new T.PlaneGeometry(width,top-bottom,24,8);
        const p=shape.attributes.position;
        for(let i=0;i<p.count;i++){
            const u=p.getX(i)*2/width, v=p.getY(i)/(top-bottom)+.5;
            p.setZ(i,-(bow*u*u+rake*v));
        }
        shape.computeVertexNormals();
        const pane=new T.Mesh(shape,material);
        pane.position.set(x,(bottom+top)/2,0);
        pane.rotation.y=-Math.PI/2;
        exterior.add(pane);
        return pane;
    }
    /** Swept headlamp: dark housing round the corner, two projectors and an LED strip. */
    function headlamp(x,y,z,sign,{length=.5,tall=.15}={}){
        const housing=box(exterior,trim,x,y,z*sign,.1,tall,length,.04);
        housing.rotation.y=sign*.28;
        for(const offset of [-.12,.1]){
            disk(exterior,chrome,x-.05,y+.012,(z+offset)*sign,.05,.02).rotation.z=Math.PI/2;
            disk(exterior,led,x-.058,y+.012,(z+offset)*sign,.032,.012).rotation.z=Math.PI/2;
        }
        box(exterior,led,x-.052,y-tall*.36,z*sign,.012,.018,length*.9,.006).rotation.y=sign*.28;
    }
    /** Dark wheel well behind each arch so the body never looks hollow. */
    function wheelWell(x,y,reach,depth){
        box(exterior,well,x,y,0,reach*2-.04,reach*1.3,depth);
    }
    /** Extrudes a side profile across the body's width. */
    function slab(shape,depth,material,bevel=.06){
        const solid=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:4,curveSegments:24});
        solid.translate(0,0,-depth/2);
        const part=new T.Mesh(solid,material);
        exterior.add(part);
        return part;
    }

    if(van)highRoofVan();
    else modernCoach();

    /**
     * A 12 m high-deck intercity coach of the kind that runs Cambodia's
     * national roads, in the sleeper's family colours: real proportions
     * (long rear overhang, tall body), a big raked windscreen with the
     * destination display behind it, a glazed entrance door on the kerb
     * side, framed side windows, luggage bays and tall rear lamp clusters.
     */
    function modernCoach(){
        const wheels=[-3.95,3.2], reach=.86, wheelRadius=.7, roof=4.15, sill=.36;
        const footX=-7.1, topX=-7.0, foot=1.45, crown=3.7;
        const frontAt=y=>footX+(y-foot)*(topX-footX)/(crown-foot);
        const profile=new T.Shape();
        profile.moveTo(-6.92,sill);
        for(const x of wheels){
            profile.lineTo(x-reach,sill);
            profile.lineTo(x-reach,wheelRadius);
            profile.absarc(x,wheelRadius,reach,Math.PI,0,true);
            profile.lineTo(x+reach,sill);
        }
        profile.lineTo(6.85,sill);
        profile.quadraticCurveTo(7,sill,7,.55);
        profile.lineTo(7,roof-.32);
        profile.quadraticCurveTo(7,roof,6.68,roof);
        profile.lineTo(-6.45,roof);
        profile.quadraticCurveTo(-6.97,roof,topX,crown);
        profile.lineTo(footX,foot);
        profile.lineTo(-7.12,.58);
        profile.quadraticCurveTo(-7.12,sill,-6.92,sill);
        slab(profile,2*side-.12,navy);
        // Pearl roof cap over the glass, following the roof line.
        const cap=new T.Shape();
        cap.moveTo(topX,crown+.02);
        cap.quadraticCurveTo(-6.97,roof,-6.45,roof);
        cap.lineTo(6.68,roof);
        cap.quadraticCurveTo(7,roof,7,roof-.32);
        cap.lineTo(7,3.74);
        cap.lineTo(topX,crown+.02);
        const capped=pearl.clone();
        capped.polygonOffset=true;capped.polygonOffsetFactor=-1;capped.polygonOffsetUnits=-1;
        slab(cap,2*side-.1,capped);
        // Dark glass: windscreen, the driver's and door glass, the side band.
        const band=new T.Shape();
        const lift=y=>frontAt(y)-.012;
        band.moveTo(lift(1.52),1.52);
        band.lineTo(lift(3.64),3.64);
        band.lineTo(6.56,3.64);
        band.quadraticCurveTo(6.72,3.64,6.72,3.48);
        band.lineTo(6.72,2.3);
        band.quadraticCurveTo(6.72,2.12,6.54,2.12);
        band.lineTo(-5.42,2.12);
        band.quadraticCurveTo(-5.54,2.12,-5.54,1.98);
        band.lineTo(-5.54,1.52);
        band.lineTo(lift(1.52),1.52);
        slab(band,2*side-.1,tinted);

        // Windscreen glass with the amber destination display behind it, and wipers.
        const sky=skyGlass();
        windscreen(sky,frontAt(1.6)-.09,1.6,3.56,2*side-.22,{bow:0,rake:frontAt(3.56)-frontAt(1.6)});
        plane(plate('NhaTrip   ភ្នំពេញ ⇄ '+t('សៀមរាប'),{width:1024,height:96,background:'#06080c',color:'#ffb23f',font:'bold 62px Arial'}),
            frontAt(3.38)-.1,3.38,0,1.9,.18,'front');
        for(const z of [-.62,.48]){
            const wiper=box(exterior,rubber,frontAt(1.62)-.08,1.66,z,.025,.03,1.05,.01);
            wiper.rotation.x=z<0?.32:-.32;
        }
        // Front mask: chrome badge strip, grille, swept LED headlamps, bumper, fog lamps and plate.
        const nose=x=>frontAt(.9)-.065-x;
        box(exterior,chrome,nose(0),1.36,0,.016,.035,1.6,.01);
        text(exterior,'NhaTrip',nose(.004),1.25,0,.9,.15,-Math.PI/2,0,'italic bold 100px Arial');
        box(exterior,trim,nose(-.01),.88,0,.03,.34,1.55,.04);
        for(let j=0;j<4;j++)box(exterior,chrome,nose(.006),.76+j*.08,0,.01,.02,1.42);
        for(const sign of [-1,1])headlamp(nose(.02),.98,side-.42,sign,{length:.66,tall:.24});
        box(exterior,trim,-7.12,.47,0,.22,.24,2*side-.01,.07);
        for(const sign of [-1,1])disk(exterior,led,-7.235,.5,sign*(side-.38),.055,.02).rotation.z=Math.PI/2;
        plane(plate('ភ្នំពេញ 3A-2026',{width:512,height:160,font:'bold 64px Arial',border:'#14306e'}),-7.236,.5,0,.62,.19,'front');
        // Mirrors on arms curving forward from the roof corners.
        for(const sign of [-1,1]){
            box(exterior,trim,-7.12,3.72,sign*(side-.06),.5,.05,.05,.02).rotation.z=.62;
            box(exterior,trim,-7.36,3.3,sign*(side+.06),.09,.6,.24,.04);
            box(exterior,tinted,-7.31,3.3,sign*(side+.06),.01,.5,.2,.01);
            box(exterior,amber,-6.55,roof+.045,sign*(side-.28),.12,.035,.08,.015);
        }

        // Rear: window with the wordmark, tall lamp clusters, engine grille, bumper and plate.
        box(exterior,tinted,7.06,2.95,0,.02,.95,2*side-.5,.04);
        text(exterior,'NhaTrip',7.075,2.95,0,1.9,.32,Math.PI/2,0,'italic bold 100px Arial');
        for(let j=0;j<7;j++)box(exterior,trim,7.065,.86+j*.1,0,.016,.045,1.5);
        for(const sign of [-1,1]){
            box(exterior,red,7.05,1.45,sign*(side-.15),.05,1.3,.2,.03);
            box(exterior,amber,7.075,1.95,sign*(side-.15),.01,.16,.16);
            box(exterior,led,7.075,1.0,sign*(side-.15),.01,.12,.16);
        }
        box(exterior,trim,7.05,.45,0,.18,.2,2*side-.02,.06);
        plane(plate('ភ្នំពេញ 3A-2026',{width:512,height:160,font:'bold 64px Arial',border:'#14306e'}),7.146,.48,0,.62,.19,'rear');
        // Low AC pod and roof hatches.
        box(exterior,pearl,1.4,roof+.13,0,3.8,.24,2.1,.1);
        for(const x of [-3.2,4.6])box(exterior,0xd9dde3,x,roof+.03,0,.8,.06,.8,.03);

        for(const x of wheels)wheelWell(x,wheelRadius+.25,reach,2*side-.3);
        const u=(x,w)=>(x+7)/14*w, v=(y,h)=>(2.05-y)/1.65*h;
        for(const sign of [-1,1]){
            const at=sign*(side+.012), facing=sign>0?'near':'far';
            // Painted livery: the sleeper's cream swoosh and gold pinstripe with the wordmark.
            const surface=document.createElement('canvas');
            surface.width=2048;surface.height=256;
            const c=surface.getContext('2d'), w=2048, h=256;
            if(sign<0){c.translate(w,0);c.scale(-1,1)}
            c.fillStyle='#efe5cc';
            c.beginPath();
            c.moveTo(u(7.05,w),v(1.82,h));
            c.bezierCurveTo(u(4.8,w),v(2.0,h),u(2.6,w),v(1.2,h),u(-1.2,w),v(.92,h));
            c.bezierCurveTo(u(2.6,w),v(1.06,h),u(4.8,w),v(1.56,h),u(7.05,w),v(1.38,h));
            c.closePath();c.fill();
            c.strokeStyle='#d3935e';c.lineWidth=5;
            c.beginPath();
            c.moveTo(u(7.05,w),v(1.27,h));
            c.bezierCurveTo(u(4.8,w),v(1.45,h),u(2.6,w),v(.92,h),u(-2.4,w),v(.74,h));
            c.stroke();
            c.globalCompositeOperation='destination-out';
            for(const x of wheels){
                c.beginPath();
                c.ellipse(u(x,w),v(wheelRadius,h),reach/14*w,reach/1.65*h,0,0,Math.PI*2);
                c.rect(u(x-reach,w),v(wheelRadius,h),u(x+reach,w)-u(x-reach,w),h);
                c.fill();
            }
            c.setTransform(1,0,0,1,0,0);
            c.globalCompositeOperation='source-over';
            c.fillStyle='#ffffff';c.font='italic bold 120px Arial';c.textAlign='center';c.textBaseline='middle';
            c.fillText('NhaTrip',sign>0?u(-.6,w):w-u(-.6,w),v(1.62,h));
            const map=new T.CanvasTexture(surface);
            map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
            plane(new T.MeshStandardMaterial({map,transparent:true,alphaTest:.5,roughness:.3,metalness:.2,polygonOffset:true,polygonOffsetFactor:-2}),
                0,1.225,sign*(side+.008),14,1.65,facing);

            // Framed side windows: rubber surround, black pillars and a chrome sill line.
            box(exterior,rubber,.6,3.62,at,12.3,.05,.008);
            box(exterior,rubber,.6,2.14,at,12.3,.05,.008);
            box(exterior,chrome,.6,2.085,at,12.3,.022,.01);
            for(let x=-3.5;x<6.6;x+=2.02)box(exterior,rubber,x,2.88,at,.07,1.5,.008);
            box(exterior,rubber,-5.5,2.58,at,.07,2.15,.008);
            // Luggage bay doors with handles, between the axles and behind the rear wheel.
            const bays=[[-2.9,-1.05],[-.95,.95],[1.05,2.15],[4.2,5.1]];
            for(const [from,to] of bays){
                const mid=(from+to)/2, wide=to-from;
                for(const y of [.52,1.84])box(exterior,well,mid,y,at,wide,.016,.006);
                for(const x of [from,to])box(exterior,well,x,1.18,at,.016,1.32,.006);
                box(exterior,chrome,mid,.66,sign*(side+.02),.2,.04,.02,.01);
            }
            for(let j=0;j<6;j++)box(exterior,well,6.1,.7+j*.12,at,1.0,.04,.006);
            // Black sill cladding, amber side markers and mud flaps.
            for(const [from,to] of [[-6.92,wheels[0]-reach-.02],[wheels[0]+reach+.02,wheels[1]-reach-.02],[wheels[1]+reach+.02,6.95]]){
                box(exterior,trim,(from+to)/2,.42,at,to-from,.12,.014,.01);
            }
            for(const x of [-6.2,-2.0,0,2.0,5.6])box(exterior,amber,x,.62,sign*(side+.016),.12,.05,.01,.01);
            for(const x of wheels)box(exterior,rubber,x+reach+.06,.44,sign*(side-.14),.03,.42,.34,.01);
            if(sign>0){
                // Glazed entrance door ahead of the front wheel: two leaves and a step light.
                quad(tinted,[[-6.82,.56,at],[-5.66,.56,at],[-5.66,1.52,at],[-6.82,1.52,at]]);
                for(const x of [-6.85,-6.24,-5.63])box(exterior,rubber,x,1.6,at,.045,2.1,.01);
                box(exterior,rubber,-6.24,.53,at,1.24,.04,.01);
                box(exterior,led,-6.24,.47,sign*(side+.006),1,.015,.006);
            }else{
                box(exterior,0x2a2f39,-1.8,1.95,at,.16,.11,.01,.02);
            }
            for(const x of wheels)details.wheel(exterior,x,wheelRadius,side,sign);
        }
    }

    /**
     * The high-roof commuter van that runs most minibus routes in Cambodia:
     * a short sloping bonnet under a steeply raked windscreen, a tall roof,
     * framed side windows and a sliding door, in pearl white with the
     * NhaTrip navy stripe and gold pinstripe. No maker's badges.
     */
    function highRoofVan(){
        const sill=.3, top=2.72, wheelRadius=.48, wheels=[nose+1.22,half-1.69];
        const profile=new T.Shape();
        profile.moveTo(nose+.05,sill);
        for(const x of wheels){
            profile.lineTo(x-.55,sill);
            profile.absarc(x,wheelRadius,.58,Math.PI+.317,-.317,true);
        }
        profile.lineTo(half-.04,sill);
        profile.lineTo(half,sill+.06);
        profile.lineTo(half,top-.16);
        profile.quadraticCurveTo(half,top,half-.2,top);
        profile.lineTo(-1.95,top);
        profile.quadraticCurveTo(-2.55,top,-2.8,2.4);
        profile.lineTo(-3.34,1.34);
        profile.quadraticCurveTo(-3.56,1.2,-3.63,1.06);
        profile.lineTo(-3.66,.62);
        profile.quadraticCurveTo(-3.67,sill,nose+.05,sill);
        const bevel=.05;
        const shell=new T.ExtrudeGeometry(profile,{depth:2*side-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:.035,bevelSegments:4,curveSegments:24});
        shell.translate(0,0,-side+bevel);
        exterior.add(new T.Mesh(shell,pearl));
        for(const x of wheels)wheelWell(x,wheelRadius+.18,.56,2*side-.2);

        // Windscreen on the rake: black surround, sky-reflecting glass, wipers below.
        const rake=(out,y,inset)=>{
            const x=-3.34+(y-1.34)*.538-.87*out;
            return [[x,y+.5*out,-inset],[x,y+.5*out,inset]];
        };
        const [frameLow,frameLowB]=rake(.05,1.37,side-.07), [frameTop,frameTopB]=rake(.05,2.38,side-.09);
        quad(rubber,[frameLow,frameLowB,frameTopB,frameTop]);
        const [glassLow,glassLowB]=rake(.065,1.42,side-.13), [glassTop,glassTopB]=rake(.065,2.33,side-.15);
        quad(skyGlass(),[glassLow,glassLowB,glassTopB,glassTop]);
        for(const z of [-.45,.3])box(exterior,rubber,-3.27,1.44,z,.03,.022,.66,.01).rotation.y=.12;
        // Nose: chrome bar between big swept headlamps, grille, two-tone bumper, fog lamps and plate.
        box(exterior,chrome,-3.712,1.0,0,.024,.05,1.18,.012);
        box(exterior,trim,-3.705,.79,0,.04,.24,1.3,.04);
        for(let j=0;j<3;j++)box(exterior,0x2c313c,-3.728,.71+j*.07,0,.01,.02,1.2);
        for(const sign of [-1,1]){
            headlamp(-3.66,1.0,side-.34,sign,{length:.62,tall:.22});
            box(exterior,amber,-3.6,.98,sign*(side-.02),.16,.07,.02,.01);
        }
        box(exterior,pearl,-3.65,.52,0,.18,.18,2*side-.02,.09);
        box(exterior,rubber,-3.67,.36,0,.16,.14,2*side,.05);
        for(const z of [-.86,.86])disk(exterior,led,-3.752,.4,z,.045,.02).rotation.z=Math.PI/2;
        plane(plate('ភ្នំពេញ 2B-1515',{width:512,height:160,font:'bold 64px Arial',border:'#14306e'}),-3.758,.54,0,.5,.15,'front');

        for(const sign of [-1,1]){
            const at=sign*(side+.004), facing=sign>0?'near':'far';
            // Front door window follows the A-pillar.
            quad(tinted,[[-3.0,1.42,at],[-2.08,1.42,at],[-2.08,2.3,at],[-2.55,2.3,at]]);
            box(exterior,rubber,-2.02,1.86,at,.06,.96,.008);
            // Three framed side windows behind the B-pillar.
            for(const [from,to] of [[-1.88,-.2],[-.08,1.6],[1.72,3.4]]){
                box(exterior,rubber,(from+to)/2,1.88,sign*(side+.002),to-from+.08,1.0,.008,.04);
                box(exterior,tinted,(from+to)/2,1.88,sign*(side+.007),to-from,.9,.008,.03);
            }
            box(exterior,rubber,-2.0,.98,at,.012,1.36,.008);
            box(exterior,chrome,-2.22,1.3,sign*(side+.012),.16,.03,.02,.008);
            if(sign>0){
                // Sliding door on the kerb side: seams, rail, handle and step.
                for(const x of [-1.88,-.1])box(exterior,trim,x,.98,at,.012,1.36,.008);
                box(exterior,trim,.6,1.38,at,1.2,.02,.008);
                box(exterior,chrome,-.32,1.22,sign*(side+.012),.18,.035,.02,.008);
                box(exterior,rubber,-.99,.27,sign*(side-.05),1.7,.05,.22,.02);
            }else{
                box(exterior,0xdfe2e6,2.6,1.2,sign*(side+.008),.18,.12,.01,.02);
            }
            // Black lower cladding, the NhaTrip stripe, mirrors, tail lamps and wheels.
            box(exterior,rubber,.15,.38,at,7.0,.14,.014,.01);
            const stripe=document.createElement('canvas');
            stripe.width=1024;stripe.height=128;
            const c=stripe.getContext('2d');
            if(sign<0){c.translate(1024,0);c.scale(-1,1)}
            const sweep=c.createLinearGradient(0,0,1024,0);
            sweep.addColorStop(0,'#213d84');sweep.addColorStop(1,'#3b5bdb');
            c.fillStyle=sweep;
            c.beginPath();c.moveTo(60,58);c.quadraticCurveTo(520,40,1024,30);c.lineTo(1024,92);c.quadraticCurveTo(520,96,80,78);c.closePath();c.fill();
            c.strokeStyle='#d3935e';c.lineWidth=5;
            c.beginPath();c.moveTo(120,90);c.quadraticCurveTo(540,108,1024,104);c.stroke();
            // Keep the wheels clear of the stripe.
            const across=x=>(x+3.45)/7.1*1024, down=y=>(1.425-y)/.89*128;
            c.globalCompositeOperation='destination-out';
            for(const x of wheels){
                c.beginPath();
                c.ellipse(across(x),down(wheelRadius),.64/7.1*1024,.64/.89*128,0,0,Math.PI*2);
                c.fill();
            }
            c.setTransform(1,0,0,1,0,0);
            c.globalCompositeOperation='source-over';
            c.fillStyle='#ffffff';c.font='italic bold 44px Arial';c.textAlign='center';c.textBaseline='middle';
            c.fillText('NhaTrip',sign>0?across(.4):1024-across(.4),64);
            const map=new T.CanvasTexture(stripe);
            map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
            plane(new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),.1,.98,sign*(side+.01),7.1,.89,facing);
            box(exterior,rubber,-2.94,1.5,sign*(side+.08),.1,.05,.2,.02);
            box(exterior,rubber,-2.94,1.62,sign*(side+.2),.09,.3,.14,.04);
            box(exterior,red,half-.03,1.0,sign*(side-.12),.06,.62,.18,.03);
            box(exterior,amber,half-.025,1.4,sign*(side-.12),.05,.14,.18,.02);
            for(const x of wheels)box(exterior,rubber,x+.62,.36,sign*(side-.1),.03,.3,.24,.01);
            for(const x of wheels)details.wheel(exterior,x,wheelRadius,side,sign);
        }
        // Rear: tailgate glass with the wordmark, handle, bumper and plate.
        box(exterior,rubber,half+.004,1.92,0,.012,.88,2*side-.32,.03);
        box(exterior,tinted,half+.008,1.92,0,.012,.8,2*side-.4,.03);
        text(exterior,'NhaTrip',half+.016,2.05,0,1.1,.2,Math.PI/2);
        box(exterior,chrome,half+.01,1.35,0,.02,.04,.34,.01);
        box(exterior,rubber,half+.04,.42,0,.14,.24,2*side-.03,.08);
        plane(plate('ភ្នំពេញ 2B-1515',{width:512,height:160,font:'bold 64px Arial',border:'#14306e'}),half+.112,.46,0,.5,.15,'rear');
    }

    const start=van?-2.04:-5.22, pitch=van?1.17:1.14;
    const frontWall=van?-2.87:-6.85;
    const rear=half-.12, mid=(frontWall+rear)/2;
    box(room,timber,mid,0,0,rear-frontWall,.14,2*side,.06);
    box(room,0x202e4c,rear,1,0,.09,2,2*side);
    box(room,ink,frontWall+.16,.46,0,.42,.78,side*2-.07,.1);
    box(room,0x3c5055,frontWall+.35,.7,0,.16,.34,.6,.05);
    box(room,glass,frontWall+.44,.73,0,.04,.22,.43);
    // Glazing surround and suspended rear-view mirror.
    box(room,ink,frontWall+.055,1.86,0,.14,.28,side*2,.045);
    box(room,brass,frontWall+.13,1.76,0,.015,.014,side*2);
    for(const sign of [-1,1]){
        box(room,ink,frontWall+.07,1.25,sign*(side-.085),.18,1.15,.16,.045);
        box(room,ink,mid,.716,sign*(side-.045),rear-frontWall,.079,.1,.025);
        box(room,brass,mid,.678,sign*(side-.096),rear-frontWall,.014,.01);
    }
    box(room,ink,frontWall+.24,1.79,0,.045,.36,.038);
    box(room,ink,frontWall+.24,1.613,0,.056,.132,.36,.024);
    box(room,chrome,frontWall+.269,1.613,0,.008,.097,.318);
    const backrest=new T.MeshStandardMaterial({color:0x1e2948,normalMap:grain,roughness:.46});
    const headrest=new T.MeshStandardMaterial({color:0xe9d5af,normalMap:weave,roughness:.84});
    const upholstery=leather.clone();
    upholstery.repeat.set(4,5);
    const quilt=new T.MeshStandardMaterial({color:0x465d94,map:upholstery,normalMap:grain,roughness:.55});
    const ceiling=mesh(room,new T.PlaneGeometry(rear-frontWall,side*2),timber,mid,2,0);
    ceiling.rotation.x=Math.PI/2;
    for(let x=frontWall+.7;x<rear;x+=pitch){
        mesh(room,new T.PlaneGeometry(.32,.23),0x2a3533,x,1.988,0).rotation.x=Math.PI/2;
        for(const z of [-.06,.06]){
            mesh(room,new T.CircleGeometry(.039,16),glow,x-.08,1.982,z).rotation.x=Math.PI/2;
        }
        for(let j=0;j<4;j++){
            mesh(room,new T.PlaneGeometry(.012,.16),chrome,x+j*.032,1.981,0).rotation.x=Math.PI/2;
        }
    }
    for(const sign of [-1,1]){
        mesh(room,new T.PlaneGeometry(rear-frontWall,.045),glow,mid,1.994,sign*.54).rotation.x=Math.PI/2;
        box(room,0x202b46,mid,1.84,sign*(side-.29),rear-frontWall,.07,.4);
        box(room,brass,mid,1.84,sign*(side-.49),rear-frontWall,.036,.02);
    }
    for(const s of [-1,1]){
        box(room,0x25334f,mid,.365,(side-.032)*s,rear-frontWall,.65,.064);
        box(room,0xc1aa83,mid,1.87,(side-.065)*s,rear-frontWall,.24,.13);
        box(room,glow,mid,1.74,(side-.12)*s,rear-frontWall,.04,.058);
        for(let x=frontWall;x<rear;x+=pitch*2){
            box(room,0x2b3633,x,1.16,(side-.035)*s,.082,1.31,.07);
            box(room,0xecd7ae,x+.12,1.24,(side-.063)*s,.14,1.05,.07,.03);
            for(let j=0;j<3;j++)box(room,0xe1c395,x+.065+j*.054,1.24,(side-.103)*s,.042,1.04,.035,.017);
            box(room,brass,x+.12,1.14,(side-.122)*s,.17,.066,.025);
        }
    }
    const seats=[];
    function chair(x,z){
        box(room,ink,x,.28,z,.36,.45,.33,.05);
        shadeBelow(room,x,.071,z,1.1,.8);
        const pad=box(room,paint,x,.57,z,.64,.18,.49,.075);
        pad.material=pad.material.clone();
        pad.material.normalMap=grain;
        box(room,backrest,x+.29,.92,z,.15,.85,.5,.064).rotation.z=-.08;
        box(room,quilt,x+.193,.98,z,.088,.61,.41,.04).rotation.z=-.08;
        for(const sign of [-1,1]){
            box(room,backrest,x+.165,1.012,z+sign*.199,.114,.55,.077,.038).rotation.z=-.08;
            box(room,brass,x+.378,.935,z+sign*.214,.008,.543,.005).rotation.z=-.08;
            disk(room,chrome,x+.303,1.295,z+sign*.117,.013,.105).rotation.x=0;
        }
        box(room,headrest,x+.31,1.413,z,.21,.224,.43,.08);
        box(room,brass,x+.415,1.366,z,.004,.003,.285);
        box(room,0x121932,x+.379,.87,z,.04,.35,.413,.02);
        box(room,0x37456b,x+.4,.86,z,.025,.3,.37,.012);
        box(room,brass,x+.42,1.009,z,.025,.04,.111,.01);
        box(room,ink,x+.418,.865,z,.012,.058,.153,.006);
        box(room,chrome,x+.426,.865,z-.031,.005,.021,.051);
        box(room,ink,x+.43,.865,z-.031,.005,.012,.04);
        box(room,glow,x+.426,.865,z+.046,.006,.008,.008);
        for(const side of [-1,1])box(room,chrome,x+.409,.708,z+side*.133,.03,.021,.056,.006);
        box(room,0x202c4c,x+.385,.62,z,.048,.14,.39,.022);
        box(room,brass,x+.412,.69,z,.012,.009,.37);
        text(room,'NhaTrip',x+.405,1.19,z,.42,.075,Math.PI/2);
        for(const s of [-1,1])box(room,0x202b29,x+.05,.76,z+s*.236,.48,.062,.046,.02);
        return pad.material;
    }
    const driver=van?-.81:-1.1;
    const driverX=van?start:start-pitch;
    chair(driverX,driver);
    // The wheel sits just ahead of the driver's seat, where their hands reach it.
    const wheel=mesh(room,new T.TorusGeometry(.195,.026,8,30),ink,driverX-.32,.98,driver);
    wheel.rotation.y=1.17;
    function bind(places){
        for(const seat of places){
            seat.x=start+(seat.row-(van?0:1))*pitch;
            seat.z=(seat.column-(van?1.5:2))*(van?.545:.57);
            if(!seats[seat.id])seats[seat.id]=chair(seat.x,seat.z);
            seat.material=seats[seat.id];
        }
    }
    // Cut draw calls for all static parts while retaining independent cushions.
    function batch(group,skip=[]){
        const groups=new Map();
        for(const part of group.children){
            if(skip.includes(part.material))continue;
            if(!groups.has(part.material))groups.set(part.material,[]);
            groups.get(part.material).push(part);
        }
        for(const [material,list] of groups){
            if(list.length<2)continue;
            group.remove(...list);
            group.add(new T.Mesh(merge(list),material));
        }
    }
    batch(exterior);
    let built=false;
    return {exterior,room,base,length,side,paint,driverSeat:{x:driverX,z:driver,drop:0},bind(places){
        bind(places);
        if(!built){batch(room,seats);built=true}
    }};
}
