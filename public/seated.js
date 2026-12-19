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
    /** A flat four-cornered panel, corners given as [x,y,z]. */
    function quad(material,corners){
        const shape=new T.BufferGeometry();
        const [a,b,c,d]=corners;
        shape.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));
        shape.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));
        shape.computeVertexNormals();
        exterior.add(new T.Mesh(shape,material));
    }
    /**
     * The NhaTrip side livery: a blue-to-violet swoosh rising towards the
     * front with an orange pinstripe and the wordmark. Drawn mirrored for
     * the far side so the swoosh always sweeps forward.
     */
    function livery(flip,{width=1024,height=146,word='#ffffff',wordAt=.62,wordSize=40,extra=null,after=null}={}){
        const surface=document.createElement('canvas');
        surface.width=width;surface.height=height;
        const c=surface.getContext('2d'), w=width, h=height;
        c.save();
        if(flip){c.translate(w,0);c.scale(-1,1)}
        if(extra)extra(c,w,h);
        const sweep=c.createLinearGradient(0,0,w,0);
        sweep.addColorStop(0,'#6a4ce0');sweep.addColorStop(1,'#3b5bdb');
        c.fillStyle=sweep;
        c.beginPath();
        c.moveTo(w*.05,h*.06);
        c.quadraticCurveTo(w*.5,h*.12,w,h*.5);
        c.lineTo(w,h);
        c.quadraticCurveTo(w*.55,h*.62,w*.12,h*.3);
        c.closePath();
        c.fill();
        c.strokeStyle='#ff8a3d';
        c.lineWidth=h*.034;
        c.beginPath();
        c.moveTo(w*.14,h*.4);
        c.quadraticCurveTo(w*.56,h*.74,w,h*1.08);
        c.stroke();
        if(after)after(c,w,h);
        c.restore();
        c.fillStyle=word;
        c.font=`bold ${wordSize}px Arial`;
        c.textAlign='center';
        c.textBaseline='middle';
        c.fillText('NhaTrip',flip?w*(1-wordAt):w*wordAt,h*.54);
        const map=new T.CanvasTexture(surface);
        map.colorSpace=T.SRGBColorSpace;
        map.anisotropy=8;
        return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
    }
    const pearl=new T.MeshPhysicalMaterial({color:0xf1f2f4,metalness:.22,roughness:.28,clearcoat:1,clearcoatRoughness:.07});
    const tinted=new T.MeshPhysicalMaterial({color:0x10151f,metalness:.6,roughness:.06,clearcoat:1,envMapIntensity:2.4,side:T.DoubleSide});
    const trim=new T.MeshStandardMaterial({color:0x1b1f27,roughness:.62});
    const led=new T.MeshBasicMaterial({color:0xeaf6ff});
    /**
     * A swept headlamp: a dark housing wrapping round the corner with a
     * projector lens and an LED strip underneath.
     */
    function headlamp(x,y,z,sign,{length=.5,tall=.15}={}){
        const housing=box(exterior,trim,x,y,z*sign,.1,tall,length,.04);
        housing.rotation.y=sign*.28;
        for(const offset of [-.12,.1]){
            const lens=disk(exterior,chrome,x-.05,y+.012,(z+offset)*sign,.05,.02);
            lens.rotation.z=Math.PI/2;
            disk(exterior,led,x-.058,y+.012,(z+offset)*sign,.032,.012).rotation.z=Math.PI/2;
        }
        box(exterior,led,x-.052,y-tall*.36,z*sign,.012,.018,length*.9,.006).rotation.y=sign*.28;
    }

    if(van)highRoofVan();
    else modernCoach();

    /**
     * A single-deck intercity coach from the same family as the sleeper:
     * its midnight-blue clearcoat, plain dark glass band, cream swoosh with
     * a gold pinstripe and big italic wordmark, but lower, with a pearl
     * roof cap, a lit destination display and a black lamp band.
     */
    function modernCoach(){
        const wheels=[nose+2.5,half-2.92], reach=.86, gold=0xd3935e;
        const navy=new T.MeshPhysicalMaterial({color:0x213d84,metalness:.45,roughness:.26,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.6});
        const glassBand=new T.MeshPhysicalMaterial({color:0x192842,metalness:.63,roughness:.04,clearcoat:1,envMapIntensity:2.2});
        const roofCap=pearl.clone();
        roofCap.polygonOffset=true;roofCap.polygonOffsetFactor=-1;roofCap.polygonOffsetUnits=-1;
        const profile=new T.Shape();
        profile.moveTo(-6.9,.34);
        for(const x of wheels){
            profile.lineTo(x-reach,.34);
            profile.lineTo(x-reach,arch);
            profile.absarc(x,arch,reach,Math.PI,0,true);
            profile.lineTo(x+reach,.34);
        }
        profile.lineTo(6.8,.34);
        profile.quadraticCurveTo(7,.34,7,.55);
        profile.lineTo(7,3.28);
        profile.quadraticCurveTo(7,3.56,6.72,3.56);
        profile.lineTo(-6.45,3.56);
        profile.quadraticCurveTo(-6.98,3.56,-7,3.12);
        profile.lineTo(-7.12,1.3);
        profile.lineTo(-7.12,.55);
        profile.quadraticCurveTo(-7.12,.34,-6.9,.34);
        const slab=(shape,depth,material)=>{
            const solid=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.06,bevelSize:.06,bevelSegments:4,curveSegments:24});
            solid.translate(0,0,-depth/2);
            exterior.add(new T.Mesh(solid,material));
        };
        slab(profile,2*side-.12,navy);
        // Pearl roof cap over the top of the glass, front to back.
        const cap=new T.Shape();
        cap.moveTo(-7,3.13);
        cap.quadraticCurveTo(-6.98,3.56,-6.45,3.56);
        cap.lineTo(6.72,3.56);
        cap.quadraticCurveTo(7,3.56,7,3.28);
        cap.lineTo(7,3.16);
        cap.lineTo(-7,3.13);
        slab(cap,2*side-.1,roofCap);
        // Plain flush glazing: windscreen, front door and one dark side band.
        const front=y=>-7.12+(y-1.3)*.0659-.012;
        const glazing=new T.Shape();
        glazing.moveTo(front(1.36),1.36);
        glazing.lineTo(front(3.08),3.08);
        glazing.lineTo(6.5,3.08);
        glazing.quadraticCurveTo(6.66,3.08,6.66,2.92);
        glazing.lineTo(6.66,2.12);
        glazing.quadraticCurveTo(6.66,1.96,6.48,1.96);
        glazing.lineTo(-5.45,1.96);
        glazing.quadraticCurveTo(-5.55,1.96,-5.55,1.82);
        glazing.lineTo(-5.55,1.36);
        glazing.lineTo(front(1.36),1.36);
        slab(glazing,2*side-.1,glassBand);
        details.windshield(exterior,-7.2,2.23,2.86,1.72,.12);
        // Destination display set into the pearl cap.
        box(exterior,trim,-7.05,3.33,0,.05,.24,1.9,.03);
        text(exterior,'NhaTrip · '+t('ភ្នំពេញ'),-7.08,3.33,0,1.7,.2,-Math.PI/2,0,'bold 100px Arial');
        // Black lamp band with a gold bar, grille, badge, bumper and swept LED headlamps.
        box(exterior,trim,-7.2,.97,0,.04,.38,2*side-.08,.05);
        for(let j=0;j<3;j++)box(exterior,0x2c313c,-7.225,.86+j*.09,0,.012,.025,1.3);
        box(exterior,gold,-7.226,1.13,0,.014,.026,2*side-.34,.01);
        disk(exterior,chrome,-7.2,1.3,0,.1,.03).rotation.z=Math.PI/2;
        box(exterior,trim,-7.12,.43,0,.2,.18,2*side-.02,.06);
        for(const sign of [-1,1])headlamp(-7.2,.98,side-.4,sign,{length:.62,tall:.22});
        // Rear: tinted window with the wordmark, engine louvres, lamps, bumper; AC pod on the roof.
        box(exterior,glassBand,7.06,2.6,0,.02,.8,2*side-.5,.04);
        text(exterior,'NhaTrip',7.075,2.6,0,1.9,.32,Math.PI/2,0,'italic bold 100px Arial');
        for(let j=0;j<6;j++)for(const z of [-.5,.5])box(exterior,trim,7.065,.8+j*.11,z,.016,.05,.86);
        box(exterior,trim,7.04,.43,0,.16,.16,2*side-.02,.06);
        box(exterior,pearl,2.4,3.66,0,3.4,.2,2.2,.09);
        const u=(x,w)=>(x+7)/14*w, v=(y,h)=>(1.95-y)/1.55*h;
        for(const sign of [-1,1]){
            const at=sign*(side+.012);
            const surface=document.createElement('canvas');
            surface.width=2048;surface.height=256;
            const c=surface.getContext('2d'), w=2048, h=256;
            if(sign<0){c.translate(w,0);c.scale(-1,1)}
            // Luggage bay doors and handles, engine louvres at the back.
            c.strokeStyle='#0006';c.lineWidth=3;c.fillStyle='#0007';
            for(const x of [-3.5,-1.2,1.1]){
                c.strokeRect(u(x,w),v(1.12,h),u(x+2.2,w)-u(x,w),v(.45,h)-v(1.12,h));
                c.fillRect(u(x+1.03,w),v(.52,h),u(x+1.17,w)-u(x+1.03,w),8);
            }
            for(let y=.55;y<1;y+=.07)c.fillRect(u(5.75,w),v(y,h),u(6.75,w)-u(5.75,w),5);
            // The sleeper's cream swoosh and gold pinstripe, sweeping forward.
            c.fillStyle='#efe5cc';
            c.beginPath();
            c.moveTo(u(7.05,w),v(1.66,h));
            c.bezierCurveTo(u(4.6,w),v(1.88,h),u(2.2,w),v(1.08,h),u(-1.6,w),v(.8,h));
            c.bezierCurveTo(u(2.4,w),v(.94,h),u(4.6,w),v(1.44,h),u(7.05,w),v(1.25,h));
            c.closePath();c.fill();
            c.strokeStyle='#d3935e';c.lineWidth=5;
            c.beginPath();
            c.moveTo(u(7.05,w),v(1.14,h));
            c.bezierCurveTo(u(4.6,w),v(1.32,h),u(2.4,w),v(.82,h),u(-2.6,w),v(.64,h));
            c.stroke();
            c.fillStyle='#ffb347';
            for(const x of [-5.9,-2.3,0,2.3,5.9])c.fillRect(u(x,w)-9,v(.47,h),18,8);
            c.globalCompositeOperation='destination-out';
            for(const x of wheels){
                c.beginPath();
                c.ellipse(u(x,w),v(arch,h),reach/14*w,reach/1.55*h,0,0,Math.PI*2);
                c.rect(u(x-reach,w),v(arch,h),u(x+reach,w)-u(x-reach,w),h);
                c.fill();
            }
            // The wordmark reads the right way round on both sides.
            c.setTransform(1,0,0,1,0,0);
            c.globalCompositeOperation='source-over';
            c.fillStyle='#ffffff';
            c.font='italic bold 128px Arial';
            c.textAlign='center';c.textBaseline='middle';
            c.fillText('NhaTrip',sign>0?u(-1.3,w):w-u(-1.3,w),v(1.5,h));
            const map=new T.CanvasTexture(surface);
            map.colorSpace=T.SRGBColorSpace;
            map.anisotropy=8;
            const graphics=new T.MeshStandardMaterial({map,transparent:true,alphaTest:.5,roughness:.3,metalness:.2,polygonOffset:true,polygonOffsetFactor:-2});
            const panel=new T.Mesh(new T.PlaneGeometry(14,1.55),graphics);
            panel.position.set(0,1.175,sign*(side+.008));
            panel.rotation.y=sign>0?0:Math.PI;
            exterior.add(panel);
            // Gold beltline under the glass and a gold line under the roof cap.
            box(exterior,gold,.45,1.925,at,12.2,.022,.008);
            box(exterior,gold,-.1,3.115,at,13.8,.018,.008);
            for(const [from,to] of [[-6.9,wheels[0]-reach-.02],[wheels[0]+reach+.02,wheels[1]-reach-.02],[wheels[1]+reach+.02,6.95]]){
                box(exterior,trim,(from+to)/2,.4,at,to-from,.12,.014,.01);
            }
            for(const x of [-3.4,-1.15,1.15,3.4])box(exterior,ink,x,2.52,sign*(side+.016),.02,1.12,.004);
            if(sign>0)for(const x of [-6.9,-5.58])box(exterior,ink,x,1.85,at,.02,3,.008);
            box(exterior,0xe0301e,7.04,1.3,sign*(side-.22),.05,1.1,.2,.03);
            box(exterior,0xffad3b,-6.5,3.62,sign*(side-.25),.14,.04,.1,.02);
            // Rabbit-ear mirrors reaching forward from the roof corners.
            box(exterior,trim,-7.22,3.15,sign*(side-.02),.55,.05,.05,.02).rotation.z=.55;
            box(exterior,trim,-7.45,2.7,sign*(side+.02),.09,.55,.2,.04);
            for(const x of wheels)details.wheel(exterior,x,arch,side,sign);
        }
    }

    /**
     * The high-roof commuter van that runs most minibus routes in Cambodia:
     * one extruded side profile with a short sloping bonnet, steeply raked
     * windscreen, tall roof, flush black window band and a sliding door, in
     * pearl white with the NhaTrip swoosh. No maker's badges.
     */
    function highRoofVan(){
        const sill=.3, top=2.72, wheels=[nose+1.22,half-1.3];
        const profile=new T.Shape();
        profile.moveTo(nose+.05,sill);
        for(const x of wheels){
            profile.lineTo(x-.55,sill);
            profile.absarc(x,arch,.58,Math.PI+.317,-.317,true);
        }
        profile.lineTo(half-.04,sill);
        profile.lineTo(half,sill+.06);
        profile.lineTo(half,top-.16);
        profile.quadraticCurveTo(half,top,half-.2,top);
        profile.lineTo(-1.9,top);
        profile.quadraticCurveTo(-2.5,top,-2.78,2.38);
        profile.lineTo(-3.34,1.34);
        profile.quadraticCurveTo(-3.55,1.22,-3.63,1.08);
        profile.lineTo(-3.66,.62);
        profile.quadraticCurveTo(-3.67,sill,nose+.05,sill);
        const bevel=.05;
        const shell=new T.ExtrudeGeometry(profile,{depth:2*side-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:.035,bevelSegments:4,curveSegments:24});
        shell.translate(0,0,-side+bevel);
        exterior.add(new T.Mesh(shell,pearl));

        // Windscreen on the rake: a black frame with the glass set into it, wipers below.
        const rake=(out,y,inset)=>{
            const x=-3.34+(y-1.34)*.538-.87*out;
            return [[x,y+.5*out,-inset],[x,y+.5*out,inset]];
        };
        const [frameLow,frameLowB]=rake(.055,1.37,side-.05), [frameTop,frameTopB]=rake(.055,2.38,side-.07);
        quad(trim,[frameLow,frameLowB,frameTopB,frameTop]);
        const [glassLow,glassLowB]=rake(.07,1.43,side-.15), [glassTop,glassTopB]=rake(.07,2.31,side-.16);
        const sky=document.createElement('canvas');
        sky.width=16;sky.height=256;
        const paint=sky.getContext('2d'), fade=paint.createLinearGradient(0,256,0,0);
        fade.addColorStop(0,'#080e19');fade.addColorStop(.3,'#1c3046');fade.addColorStop(.62,'#5d7f9a');fade.addColorStop(.8,'#22384d');fade.addColorStop(1,'#0a111c');
        paint.fillStyle=fade;paint.fillRect(0,0,16,256);
        const reflection=new T.CanvasTexture(sky);
        reflection.colorSpace=T.SRGBColorSpace;
        quad(new T.MeshPhysicalMaterial({color:0xb8cadb,map:reflection,metalness:.5,roughness:.06,clearcoat:1,envMapIntensity:2.2,side:T.DoubleSide}),
            [glassLow,glassLowB,glassTopB,glassTop]);
        for(const z of [-.45,.3])box(exterior,trim,-3.27,1.44,z,.03,.022,.66,.01).rotation.y=.12;
        // Nose: chrome bar between swept LED headlamps, wide lower grille,
        // body-colour bumper with a black intake, fog lamps and a plate.
        box(exterior,chrome,-3.71,.99,0,.024,.045,1.22,.012);
        box(exterior,trim,-3.705,.78,0,.04,.24,1.32,.04);
        for(let j=0;j<3;j++)box(exterior,0x2c313c,-3.728,.7+j*.07,0,.01,.02,1.2);
        box(exterior,pearl,-3.65,.47,0,.18,.27,2*side-.02,.09);
        box(exterior,trim,-3.745,.42,0,.03,.11,1.2,.03);
        for(const z of [-.88,.88])disk(exterior,led,-3.745,.44,z,.05,.02).rotation.z=Math.PI/2;
        box(exterior,0x1f2b52,-3.745,.6,0,.012,.11,.42,.01);
        text(exterior,'NhaTrip',-3.752,.6,0,.38,.07,-Math.PI/2);
        for(const sign of [-1,1])headlamp(-3.68,.99,side-.33,sign,{length:.54,tall:.17});

        for(const sign of [-1,1]){
            const at=sign*(side+.004);
            // Front door window follows the A-pillar; the passenger band runs flush to the back.
            quad(tinted,[[-3.0,1.42,at],[-2.06,1.42,at],[-2.06,2.3,at],[-2.55,2.3,at]]);
            box(exterior,tinted,.73,1.88,at,5.3,.92,.012,.008);
            box(exterior,trim,-2.0,.98,at,.012,1.36,.008);
            box(exterior,chrome,-2.2,1.3,sign*(side+.01),.16,.03,.02,.008);
            if(sign>0){
                // Sliding door on the kerb side: seams, rail and handle.
                for(const x of [-1.86,-.62])box(exterior,trim,x,.98,at,.012,1.36,.008);
                box(exterior,trim,.3,1.4,at,1.7,.02,.008);
                box(exterior,chrome,-.8,1.22,sign*(side+.01),.18,.035,.02,.008);
            }
            // Black lower cladding along the sill.
            box(exterior,trim,.02,.39,at,7.1,.14,.014,.01);
            const swoosh=new T.Mesh(new T.PlaneGeometry(7,1),livery(sign<0));
            swoosh.position.set(0,.88,sign*(side+.007));
            swoosh.rotation.y=sign>0?0:Math.PI;
            exterior.add(swoosh);
            // Mirrors on stalks at the A-pillar.
            box(exterior,trim,-2.92,1.5,sign*(side+.08),.1,.05,.2,.02);
            box(exterior,trim,-2.92,1.62,sign*(side+.2),.09,.3,.14,.04);
            box(exterior,0xd23a22,half-.03,1.25,sign*(side-.1),.06,.8,.16,.03);
            for(const x of wheels)details.wheel(exterior,x,arch,side,sign);
        }
        // Rear: tailgate glass, bumper and the wordmark.
        box(exterior,tinted,half+.006,1.92,0,.012,.8,2*side-.4,.006);
        text(exterior,'NhaTrip',half+.016,2.05,0,1.1,.2,Math.PI/2);
        box(exterior,trim,half+.04,.42,0,.14,.24,2*side-.03,.08);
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
