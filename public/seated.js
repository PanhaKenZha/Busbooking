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

    if(van)highRoofVan();
    else modernCoach();

    /**
     * The seated coach is the night bus's day-time sibling: the same body,
     * glazing, swoosh livery, lamps and wheels, but a flat single-deck roof,
     * royal-blue paint and an amber destination display behind the windscreen.
     */
    function modernCoach(){
        details.coachBody(exterior,{color:0x1f4a9c,raisedFront:false,frontWordmark:false});
        plane(plate('NhaTrip   ភ្នំពេញ ⇄ '+t('សៀមរាប'),{width:1024,height:96,background:'#06080c',color:'#ffb23f',font:'bold 62px Arial'}),
            -7.226,3.38,0,1.9,.19,'front');
        const number=plate('ភ្នំពេញ 3A-2026',{width:512,height:160,font:'bold 64px Arial',border:'#14306e'});
        plane(number,-7.266,.37,0,.56,.17,'front');
        plane(number,7.09,.52,0,.56,.17,'rear');
        // Roof escape hatches ahead of the air-conditioning pod.
        for(const x of [-4.2,-.6])box(exterior,0xd9dde3,x,3.9,0,.8,.06,.8,.03);
        // Step light under the entrance door.
        box(exterior,led,-5.95,.55,1.545,.7,.015,.006);
    }

    /**
     * The high-roof commuter van that runs most minibus routes in Cambodia:
     * a short, steep nose under a big raked windscreen, a tall roof that
     * curves forward over the glass, one flush black window band, wraparound
     * headlamps joined by a chrome grille bar, tall rear lamps and a roof
     * luggage rack. Pearl white with the NhaTrip stripe; no maker's badges.
     */
    function highRoofVan(){
        // Outline points sit .05 inside the finished surface: the bevel adds it back.
        const bevel=.05, thick=.09, roof=2.8, wheelRadius=.48, wheels=[nose+1.22,half-1.69];
        const foot=[-3.12,1.38], head=[-2.44,2.3];
        const screenAt=y=>foot[0]+(y-foot[1])*(head[0]-foot[0])/(head[1]-foot[1]);
        const extrude=(shape,depth,material)=>{
            const solid=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:thick,bevelSize:bevel,bevelSegments:5,curveSegments:24});
            solid.translate(0,0,-depth/2);
            const part=new T.Mesh(solid,material);
            exterior.add(part);
            return part;
        };
        const profile=new T.Shape();
        profile.moveTo(-3.45,.32);
        for(const x of wheels){
            profile.lineTo(x-.55,.32);
            profile.absarc(x,wheelRadius,.58,Math.PI+.317,-.317,true);
        }
        profile.lineTo(half-.12,.32);
        profile.quadraticCurveTo(half-.05,.32,half-.05,.42);
        profile.lineTo(half-.05,roof-.18);
        profile.quadraticCurveTo(half-.05,roof,half-.25,roof);
        profile.lineTo(-1.75,roof);
        // The roof's brow curves down into the windscreen line.
        profile.quadraticCurveTo(-2.168,2.668,head[0],head[1]);
        profile.lineTo(foot[0],foot[1]);
        profile.quadraticCurveTo(-3.5,1.33,-3.58,1.16);
        profile.lineTo(-3.6,.62);
        profile.quadraticCurveTo(-3.6,.32,-3.45,.32);
        extrude(profile,2*side-2*thick,pearl);
        for(const x of wheels)wheelWell(x,wheelRadius+.18,.56,2*side-.2);

        // One flush black glass band from the windscreen to the tailgate.
        const band=new T.Shape();
        band.moveTo(screenAt(1.5)-.02,1.5);
        band.lineTo(screenAt(2.28)-.02,2.28);
        band.lineTo(half-.3,2.28);
        band.quadraticCurveTo(half-.18,2.28,half-.18,2.16);
        band.lineTo(half-.18,1.62);
        band.quadraticCurveTo(half-.18,1.5,half-.3,1.5);
        band.lineTo(screenAt(1.5)-.02,1.5);
        extrude(band,2*side-2*thick+.012,tinted);

        // Windscreen glass laid on the rake just proud of the band, and wipers.
        const across=Math.hypot(head[0]-foot[0],head[1]-foot[1]);
        const normal=[-(head[1]-foot[1])/across,(head[0]-foot[0])/across];
        const onScreen=(y,z)=>[screenAt(y)+normal[0]*.074,y+normal[1]*.074,z];
        const reach=side-.1;
        quad(skyGlass(),[onScreen(1.47,reach),onScreen(1.47,-reach),onScreen(2.31,-reach),onScreen(2.31,reach)]);
        for(const z of [-.45,.32]){
            const [x,y]=onScreen(1.53,0);
            box(exterior,rubber,x-.01,y,z,.025,.022,.7,.01).rotation.y=z<0?.1:-.1;
        }

        // Nose: wraparound headlamps, chrome grille bar, black grille, two-tone bumper, fog lamps and plate.
        for(const sign of [-1,1]){
            headlamp(-3.6,1.0,side-.34,sign,{length:.7,tall:.3});
            box(exterior,amber,-3.53,1.02,sign*(side+.005),.2,.08,.012,.01);
            box(exterior,amber,-3.665,.5,sign*(side-.16),.012,.06,.18,.01);
        }
        box(exterior,chrome,-3.652,1.12,0,.024,.06,1.06,.012);
        text(exterior,'NhaTrip',-3.668,1.12,0,.5,.07,-Math.PI/2,0,'italic bold 100px Arial');
        box(exterior,trim,-3.645,.93,0,.03,.2,1.12,.04);
        for(let j=0;j<3;j++)box(exterior,0x2c313c,-3.664,.87+j*.06,0,.01,.018,1.05);
        box(exterior,rubber,-3.62,.4,0,.1,.18,2*side-.04,.05);
        for(const sign of [-1,1])disk(exterior,led,-3.672,.42,sign*(side-.3),.045,.02).rotation.z=Math.PI/2;
        plane(plate('ភ្នំពេញ 2B-1515',{width:512,height:160,font:'bold 64px Arial',border:'#14306e'}),-3.662,.62,0,.5,.15,'front');

        for(const sign of [-1,1]){
            const at=sign*(side+.008), facing=sign>0?'near':'far';
            // Black pillars and seams in the glass band.
            for(const x of [-1.98,-.1,1.62,3.2])box(exterior,rubber,x,1.89,at,.05,.84,.006);
            // Front door seam and handle, black lower cladding.
            box(exterior,trim,-2.0,.94,at,.012,1.0,.006);
            box(exterior,chrome,-2.2,1.36,sign*(side+.012),.16,.03,.02,.008);
            box(exterior,rubber,.15,.36,at,7.0,.12,.014,.01);
            if(sign>0){
                // Sliding door on the kerb side: seams, handle and step.
                for(const x of [-1.88,-.1])box(exterior,trim,x,.94,at,.012,1.0,.006);
                box(exterior,chrome,-.32,1.24,sign*(side+.012),.18,.035,.02,.008);
                box(exterior,rubber,-.99,.27,sign*(side-.05),1.7,.05,.22,.02);
            }else{
                box(exterior,0xdfe2e6,2.6,1.2,sign*(side+.008),.18,.12,.01,.02);
            }
            // The NhaTrip stripe under the windows, with the wheel arches cut out.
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
            const along=x=>(x+3.45)/7.1*1024, down=y=>(1.425-y)/.89*128;
            c.globalCompositeOperation='destination-out';
            c.fillRect(0,0,along(wheels[0]),128);
            for(const x of wheels){
                c.beginPath();
                c.ellipse(along(x),down(wheelRadius),.64/7.1*1024,.64/.89*128,0,0,Math.PI*2);
                c.fill();
            }
            c.setTransform(1,0,0,1,0,0);
            c.globalCompositeOperation='source-over';
            c.fillStyle='#ffffff';c.font='italic bold 44px Arial';c.textAlign='center';c.textBaseline='middle';
            c.fillText('NhaTrip',sign>0?along(.4):1024-along(.4),64);
            const map=new T.CanvasTexture(stripe);
            map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
            plane(new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),.1,.98,sign*(side+.01),7.1,.89,facing);
            // Door mirrors at the foot of the windscreen pillar.
            box(exterior,rubber,-3.0,1.56,sign*(side+.06),.1,.05,.16,.02);
            box(exterior,rubber,-3.02,1.66,sign*(side+.2),.09,.3,.15,.04);
            // Tall rear lamps up the corners, and mud flaps.
            box(exterior,red,half-.02,1.1,sign*(side-.12),.06,.7,.2,.03);
            box(exterior,amber,half-.015,1.53,sign*(side-.12),.05,.14,.2,.02);
            for(const x of wheels)box(exterior,rubber,x+.62,.36,sign*(side-.1),.03,.3,.24,.01);
            for(const x of wheels)details.wheel(exterior,x,wheelRadius,side,sign);
        }
        // Roof luggage rack: two rails on short legs with cross bars.
        for(const sign of [-1,1]){
            box(exterior,trim,.55,roof+.17,sign*(side-.16),4.5,.04,.04,.015);
            for(const x of [-1.6,.55,2.7])box(exterior,trim,x,roof+.1,sign*(side-.16),.05,.12,.05);
        }
        for(let x=-1.4;x<2.6;x+=.66)box(exterior,trim,x,roof+.17,0,.035,.03,2*side-.32);
        // Rear: tailgate glass with the wordmark, handle, bumper and plate.
        box(exterior,rubber,half+.004,2.02,0,.012,.86,2*side-.32,.03);
        box(exterior,tinted,half+.008,2.02,0,.012,.78,2*side-.4,.03);
        text(exterior,'NhaTrip',half+.016,2.16,0,1.1,.2,Math.PI/2);
        box(exterior,chrome,half+.01,1.42,0,.02,.04,.34,.01);
        box(exterior,rubber,half+.04,.42,0,.14,.24,2*side-.03,.08);
        plane(plate('ភ្នំពេញ 2B-1515',{width:512,height:160,font:'bold 64px Arial',border:'#14306e'}),half+.112,.66,0,.5,.15,'rear');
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
