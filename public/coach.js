import * as T from 'three';
import {exteriorDetails} from './exterior.js';
import {cabinLight} from './cabin-light.js';
import {RoundedBoxGeometry} from './three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {createScenery} from './scenery.js';
import {seatedVehicle} from './seated.js';
import {seatDressing} from './seat-dressing.js';
import {t} from './i18n.js';

export function createCoach(canvas, berths) {
    const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true});
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(36,1,.025,150);
    const drawCabin=cabinLight(renderer,camera);
    const shell = new T.Group();
    scene.add(shell);
    // Softbox reflections move across the glazing as the camera swings.
    const backdrop=document.createElement('canvas');
    backdrop.width=1024;backdrop.height=512;
    const light=backdrop.getContext('2d');
    light.fillStyle='#232b3b';
    light.fillRect(0,0,1024,512);
    for(const x of [30,310,370,670,890]){
        light.fillStyle='#e6f5ff';
        light.fillRect(x,65,36,180);
    }
    light.fillStyle='#bfd9ed';
    light.fillRect(0,132,1024,23);
    const environment=new T.CanvasTexture(backdrop);
    environment.mapping=T.EquirectangularReflectionMapping;
    scene.environment=environment;
    scene.environmentIntensity=.38;
    // Poly Haven, Venice Sunset (CC0). Used for reflections only.
    new T.TextureLoader().load('/assets/nhatrip/venice-sunset.jpg',texture=>{
        texture.colorSpace=T.SRGBColorSpace;
        texture.mapping=T.EquirectangularReflectionMapping;
        scene.environment=texture;
        scene.environmentRotation.y=1.4;
        environment.dispose();
        start();
    });
    const sky = new T.HemisphereLight(0xffffff,0xb0bece,1.9);
    const sun = new T.DirectionalLight(0xfff6de,2.2);
    sun.position.set(-6,9,4);
    const rim = new T.DirectionalLight(0xceeaff,1.6);
    rim.position.set(4,4,-5);
    scene.add(sky,sun,rim);
    const shade=document.createElement('canvas');
    shade.width=512;shade.height=256;
    const brush=shade.getContext('2d');
    brush.filter='blur(17px)';
    brush.fillStyle='rgba(4,8,18,.91)';
    brush.fillRect(36,51,440,156);
    brush.filter='blur(4px)';
    brush.fillRect(67,66,378,124);
    const shadow=new T.Mesh(new T.PlaneGeometry(17,6.5),new T.MeshBasicMaterial({
        map:new T.CanvasTexture(shade),transparent:true,depthWrite:false
    }));
    shadow.rotation.x=-Math.PI/2;
    shadow.position.y=-.015;
    scene.add(shadow);
    const materials = new Map(), shapes = new Map();
    const ink = 0x12192b, glass = 0x16243a, chrome = 0xbccada;
    function mesh(group, shape, color,x,y,z) {
        const key = group.uuid+color;
        if (!color.isMaterial && !materials.has(key)) materials.set(key,new T.MeshStandardMaterial({
            color,metalness:color===chrome?.58:.09,roughness:color===glass?.16:.43
        }));
        const m = new T.Mesh(shape,color.isMaterial?color:materials.get(key));
        m.position.set(x,y,z);
        group.add(m);
        return m;
    }
    function box(g,c,x,y,z,w,h,d,r=0) {
        const key = [w,h,d,r].join('/');
        if (!shapes.has(key)) shapes.set(key,r ? new RoundedBoxGeometry(w,h,d,2,r) : new T.BoxGeometry(w,h,d));
        return mesh(g,shapes.get(key),c,x,y,z);
    }
    function disk(g,c,x,y,z,r,d) {
        const m=mesh(g,new T.CylinderGeometry(r,r,d,36),c,x,y,z);
        m.rotation.x=Math.PI/2;
        return m;
    }
    const decals=new Map();
    function decal(word,color='white',font='bold 100px Arial') {
        const key=[word,color,font].join('/');
        if(decals.has(key))return decals.get(key);
        const surface=document.createElement('canvas');
        surface.width=768; surface.height=128;
        const ctx=surface.getContext('2d');
        const deck=word.startsWith('ជ');
        ctx.fillStyle=color;ctx.font=deck?'bold 64px Khmer UI, sans-serif':font;
        ctx.textAlign='center';
        // Longer translations shrink to fit the sign rather than run off it.
        const fit=Math.min(1,744/ctx.measureText(word).width);
        if(fit<1){
            ctx.font=ctx.font.replace(/(\d+(\.\d+)?)px/,(size,pixels)=>pixels*fit+'px');
            ctx.textBaseline='middle';
            ctx.fillText(word,384,deck?56:64);
        }else{
            ctx.fillText(word,384,deck?80:102);
        }
        const map=new T.CanvasTexture(surface);
        map.colorSpace=T.SRGBColorSpace;
        decals.set(key,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
        return decals.get(key);
    }
    function text(g,word,x,y,z,w,h,ry,rx=0,font=undefined) {
        const label=new T.Mesh(new T.PlaneGeometry(w,h),decal(word,'white',font));
        label.position.set(x,y,z); label.rotation.set(rx,ry,0);g.add(label);
        return label;
    }
    /**
     * Paints a repeating canvas texture for upholstery, timber and fabric.
     */
    function pattern(width,height,paint,repeatX=1,repeatY=1) {
        const surface=document.createElement('canvas');
        surface.width=width; surface.height=height;
        paint(surface.getContext('2d'),width,height);
        const texture=new T.CanvasTexture(surface);
        texture.wrapS=texture.wrapT=T.RepeatWrapping;
        texture.repeat.set(repeatX,repeatY);
        texture.colorSpace=T.SRGBColorSpace;
        return texture;
    }
    /**
     * A tied-back curtain: pleated, gathered by a band and flaring at the hem.
     */
    function drape(height,radius) {
        const shape=new T.CylinderGeometry(radius,radius,height,48,32);
        const p=shape.attributes.position;
        for(let i=0;i<p.count;i++){
            const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
            const t=y/height+.5;
            const gathered=1-.55*Math.exp(-(((t-.42)/.08)**2));
            const k=gathered*(1+.4*(1-t))*(1+.18*Math.sin(Math.atan2(z,x)*9));
            p.setXYZ(i,x*k,y,z*k);
        }
        shape.computeVertexNormals();
        return shape;
    }
    /**
     * Bakes many static meshes that share a material into one geometry.
     */
    function merge(parts) {
        const pieces=parts.map(part=>{
            part.updateMatrix();
            const shape=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone();
            return shape.applyMatrix4(part.matrix);
        });
        const merged=new T.BufferGeometry();
        for(const [name,size] of [['position',3],['normal',3],['uv',2]]){
            const arrays=pieces.map(shape=>shape.attributes[name].array);
            const data=new Float32Array(arrays.reduce((total,array)=>total+array.length,0));
            let offset=0;
            for(const array of arrays){data.set(array,offset);offset+=array.length}
            merged.setAttribute(name,new T.BufferAttribute(data,size));
        }
        pieces.forEach(shape=>shape.dispose());
        return merged;
    }

    const details=exteriorDetails({mesh,box,disk,merge,pattern});
    // Coach body: one extruded side profile with a raised front roof, raked
    // windscreen and wheel arches, finished in clear-coated metallic midnight blue.
    const paint=new T.MeshPhysicalMaterial({color:0x213d84,metalness:.45,roughness:.26,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.6});
    const tint=new T.MeshPhysicalMaterial({color:0x192842,metalness:.63,roughness:.04,clearcoat:1,envMapIntensity:2.2});
    const amber=new T.MeshBasicMaterial({color:0xffad3b});
    const gold=0xd3935e, arches=[-4.58,4.58], nose=-7.275;
    function extrude(shape,depth,material){
        const solid=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.06,bevelSize:.06,bevelSegments:4,curveSegments:24});
        solid.translate(0,0,-depth/2);
        return mesh(shell,solid,material,0,0,0);
    }
    const profile=new T.Shape();
    profile.moveTo(-6.95,.32);
    for(const x of arches){
        profile.lineTo(x-.95,.32);
        profile.lineTo(x-.95,.75);
        profile.absarc(x,.75,.95,Math.PI,0,true);
        profile.lineTo(x+.95,.32);
    }
    profile.lineTo(6.8,.32);
    profile.quadraticCurveTo(7,.32,7,.55);
    profile.lineTo(7,3.55);
    profile.quadraticCurveTo(7,3.85,6.7,3.85);
    profile.lineTo(-1.3,3.85);
    profile.bezierCurveTo(-1.9,3.85,-2.2,4.12,-2.8,4.12);
    profile.lineTo(-6.35,4.12);
    profile.quadraticCurveTo(-6.95,4.12,-7,3.7);
    profile.lineTo(-7.2,1.3);
    profile.lineTo(-7.21,.55);
    profile.quadraticCurveTo(-7.21,.32,-6.95,.32);
    extrude(profile,2.94,paint);

    // Flush tinted glazing: wraparound windscreen, front door and side band.
    const glazing=new T.Shape();
    glazing.moveTo(-7.212,1.34);
    glazing.lineTo(-7.019,3.62);
    glazing.lineTo(6.45,3.62);
    glazing.quadraticCurveTo(6.62,3.62,6.62,3.45);
    glazing.lineTo(6.62,2.25);
    glazing.quadraticCurveTo(6.62,2.06,6.42,2.06);
    glazing.lineTo(-5.4,2.06);
    glazing.quadraticCurveTo(-5.5,2.06,-5.5,1.9);
    glazing.lineTo(-5.5,1.34);
    glazing.lineTo(-7.212,1.34);
    // Plain flush tinted glass all the way round: one clean dark band.
    extrude(glazing,2.96,tint);
    details.windshield(shell,-7.285,2.475,2.91,2.24,.19);
    text(shell,'NhaTrip',-7.22,3.4,0,2.2,.36,-Math.PI/2);
    // Front mask: grille with gold trim, badge, bumper and LED headlamps.
    box(shell,ink,nose-.005,.62,0,.03,.2,2.1,.02);
    for(let j=0;j<3;j++) box(shell,chrome,nose-.02,.56+j*.06,0,.01,.012,1.9);
    box(shell,gold,nose-.01,.79,0,.015,.025,2.7);
    box(shell,ink,-7.18,.36,0,.16,.1,2.95,.04);
    disk(shell,chrome,nose-.01,1.02,0,.1,.03).rotation.z=Math.PI/2;

    // Rear: AC pod on the roof, tinted rear window, tail lamps and bumper.
    box(shell,paint,4.4,3.97,0,3.6,.2,2.3,.09);
    box(shell,tint,7.065,3,0,.02,.85,2.5,.04);
    text(shell,'NhaTrip',7.07,2.2,0,2.6,.43,Math.PI/2,0,'italic bold 100px Arial');
    box(shell,ink,7,.38,0,.16,.12,2.95,.04);

    // Side livery: cream swoosh, gold pinstripe, luggage bays and markers.
    const livery=document.createElement('canvas');
    livery.width=2048; livery.height=256;
    const art=livery.getContext('2d');
    const u=x=>(x+7)/14*2048, w=y=>(2-y)/1.7*256;
    art.strokeStyle='#0005'; art.lineWidth=3; art.fillStyle='#0007';
    for(const x of [-3.45,-1.15,1.15]){
        art.strokeRect(u(x),w(1.05),u(x+2.2)-u(x),w(.42)-w(1.05));
        art.fillRect(u(x+1.03),w(.52),u(x+1.17)-u(x+1.03),8);
    }
    for(let y=.55;y<1;y+=.07) art.fillRect(u(5.75),w(y),u(6.75)-u(5.75),5);
    art.fillStyle='#efe5cc';
    art.beginPath();
    art.moveTo(u(7.05),w(1.62));
    art.bezierCurveTo(u(4.6),w(1.85),u(2.2),w(1.05),u(-1.6),w(.78));
    art.bezierCurveTo(u(2.4),w(.92),u(4.6),w(1.42),u(7.05),w(1.22));
    art.closePath(); art.fill();
    art.strokeStyle='#d3935e'; art.lineWidth=5;
    art.beginPath();
    art.moveTo(u(7.05),w(1.12));
    art.bezierCurveTo(u(4.6),w(1.3),u(2.4),w(.8),u(-2.6),w(.62));
    art.stroke();
    art.fillStyle='#ffb347';
    for(const x of [-5.9,-2.3,0,2.3,5.9]) art.fillRect(u(x)-9,w(.47),18,8);
    art.globalCompositeOperation='destination-out';
    for(const x of arches){
        art.beginPath();
        art.ellipse(u(x),w(.75),.92/14*2048,.92/1.7*256,0,0,Math.PI*2);
        art.rect(u(x-.92),w(.75),u(x+.92)-u(x-.92),256);
        art.fill();
    }
    const nearSide=new T.CanvasTexture(livery);
    nearSide.colorSpace=T.SRGBColorSpace;
    nearSide.anisotropy=4;
    const farSide=nearSide.clone();
    farSide.repeat.set(-1,1);
    farSide.offset.set(1,0);
    farSide.needsUpdate=true;
    const liveryShape=new T.PlaneGeometry(14,1.7);

    for(const s of [-1,1]){
        const decor=new T.MeshStandardMaterial({map:s>0?nearSide:farSide,transparent:true,alphaTest:.5,roughness:.3,metalness:.2,
            polygonOffset:true,polygonOffsetFactor:-2});
        mesh(shell,liveryShape,decor,0,1.15,s*1.536).rotation.y=s>0?0:Math.PI;
        text(shell,'NhaTrip',-.9,1.55,s*1.548,4.8,.8,s>0?0:Math.PI,0,'italic bold 100px Arial');
        box(shell,gold,.46,1.975,s*1.545,12.1,.022,.008);
        box(shell,gold,-.2,3.705,s*1.545,13.4,.018,.008);
        for(const x of [-3.4,-1.4,.6,2.6,4.6]) box(shell,ink,x,2.84,s*1.551,.02,1.56,.004);
        box(shell,ink,-5.52,2.48,s*1.551,.07,2.4,.008);
        if(s>0) box(shell,tint,-5.95,.98,1.537,.8,.66,.01);

        details.lamps(shell,nose-.035,1.01,1.113,s);
        for(const x of [-3.42,-1.14,1.14,3.42]){
            box(shell,ink,x,.745,s*1.549,.016,.78,.009);
        }
        for(const x of [-2.28,0,2.28]){
            box(shell,ink,x,.935,s*1.551,.24,.066,.015,.007);
            box(shell,details.alloy,x,.948,s*1.561,.173,.018,.012);
        }
        for(let j=0;j<7;j++)box(shell,ink,6.15,.614+.085*j,s*1.55,1.18,.036,.018);
        for(const x of [-6.8,-5.54])box(shell,ink,x,1.885,s*1.56,.036,2.945,.02);
        box(shell,details.alloy,-5.68,1.296,s*1.565,.14,.04,.032,.014);
        for(let j=0;j<6;j++)box(shell,ink,7.08,.858+j*.116,s*.49,.016,.052,.93);

        // Rabbit-ear mirrors reaching forward from the roof corners.
        box(shell,ink,-7.25,3.62,s*1.52,.6,.06,.06,.025).rotation.z=.55;
        box(shell,ink,-7.5,3.12,s*1.56,.1,.62,.22,.05);

        box(shell,amber,-6.5,4.185,s*1.25,.14,.04,.1,.02);
        box(shell,0xe0301e,7.07,1.25,s*1.3,.04,1,.2,.03);

        for(const x of arches){
            if(s>0) box(shell,ink,x,1.1,0,1.86,1.3,2.4);
            details.wheel(shell,x,.8,1.53,s);
        }
    }

    // Cabin finishes taken from the reference interior photographs.
    const glow=new T.MeshBasicMaterial({color:0xffe1a8});
    // Poly Haven CC0 scans: leather_red_03, fabric_pattern_07 and wood_table_001.
    const loader=new T.TextureLoader();
    function finish(file,u,v){
        const texture=loader.load('/assets/nhatrip/'+file+'.jpg',start);
        texture.wrapS=texture.wrapT=T.RepeatWrapping;
        texture.repeat.set(u,v);
        texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
        return texture;
    }
    const grain=finish('leather-normal',2,1);
    const weave=finish('fabric-normal',1,1);
    const walnut=finish('wood-diffuse',5,1);
    walnut.colorSpace=T.SRGBColorSpace;
    const timber=new T.MeshStandardMaterial({roughness:.54,map:walnut,bumpMap:walnut,bumpScale:.008});
    const contact=new T.MeshBasicMaterial({
        transparent:true,depthWrite:false,map:pattern(128,128,(c,w,h)=>{
            const fade=c.createRadialGradient(64,64,8,64,64,64);
            fade.addColorStop(0,'rgba(13,7,12,.93)');
            fade.addColorStop(.62,'rgba(13,7,12,.54)');
            fade.addColorStop(1,'rgba(13,7,12,0)');
            c.fillStyle=fade;
            c.fillRect(0,0,w,h);
        })
    });
    function shadeBelow(group,x,y,z,width,depth){
        mesh(group,new T.PlaneGeometry(width,depth),contact,x,y,z).rotation.x=-Math.PI/2;
    }
    const tufted=new T.MeshStandardMaterial({roughness:.42,normalMap:grain,map:pattern(64,8,(c,w,h)=>{
        for(let x=0;x<w;x+=16){
            const channel=c.createLinearGradient(x,0,x+16,0);
            channel.addColorStop(0,'#10162b');channel.addColorStop(.5,'#314574');channel.addColorStop(1,'#10162b');
            c.fillStyle=channel;c.fillRect(x,0,16,h);
        }
    },5,1)});
    const knit=pattern(32,32,(c,w,h)=>{
        c.fillStyle='#bbb';c.fillRect(0,0,w,h);
        for(let y=0;y<h;y+=4){c.fillStyle='#fff';c.fillRect(0,y,w,2)}
        for(let x=0;x<w;x+=4){c.fillStyle='#0002';c.fillRect(x,0,1,h)}
    },6,10);
    const blanket=new T.MeshStandardMaterial({color:0x9f542f,map:knit,normalMap:weave,roughness:.95});
    const dressing=seatDressing({merge,pattern,blanket});
    const tassels=new T.MeshStandardMaterial({color:0x9f542f,roughness:.95,side:T.DoubleSide,alphaTest:.5,
        alphaMap:pattern(128,16,(c,w,h)=>{
            c.fillStyle='#fff';
            for(let x=0;x<w;x+=4)c.fillRect(x,0,2,h-Math.random()*6);
        },1.5,1)});
    const curtain=new T.MeshStandardMaterial({color:0xf3e8cf,normalMap:weave,roughness:.92});
    const sheer=drape(.8,.055), tie=new T.CylinderGeometry(.039,.039,.045,24);
    // Plump centre with compressed edges and little folds along the seams.
    const pillowShape=new T.BoxGeometry(.16,.32,.55,8,24,36);
    const cloth=pillowShape.attributes.position;
    for(let i=0;i<cloth.count;i++){
        const x=cloth.getX(i), y=cloth.getY(i), z=cloth.getZ(i);
        const u=y/.16, v=z/.275;
        const fullness=Math.sqrt(Math.max(0,(1-u*u)*(1-v*v)));
        const folds=.06*Math.sin(54*v+8*u)*Math.cos(12*u+3*v);
        const edge=Math.max(Math.abs(u),Math.abs(v));
        cloth.setXYZ(i,x*(.12+1.06*fullness+folds*edge**3),
            y*(1+.08*v**4+.014*Math.sin(15*v)),z*(1+.04*u**4));
    }
    pillowShape.computeVertexNormals();
    const linen=new T.MeshStandardMaterial({color:0xfff1db,roughness:.94,normalMap:weave});
    const reading=new T.PointLight(0xffb565,0,1.52,1.8);
    const downwash=new T.PointLight(0xffdb9f,0,2.4,1.8);
    scene.add(reading,downwash);
    const logoShape=new T.PlaneGeometry(.36,.06), fringeShape=new T.PlaneGeometry(.46,.06);
    const lampShape=new T.CircleGeometry(.03,20), downlight=new T.CircleGeometry(.045,24);
    const trim=new T.RingGeometry(.045,.065,24), vent=new T.PlaneGeometry(.3,.16);
    function hang(g,x,z,scale=1){
        const drop=mesh(g,sheer,curtain,x,.47+.4*scale,z);
        drop.scale.setScalar(scale);
        mesh(g,tie,0xe2cfa8,x,.47+.336*scale,z).scale.setScalar(scale);
    }
    function overhead(g,shape,color,x,z,y=1.316){
        mesh(g,shape,color,x,y,z).rotation.x=Math.PI/2;
    }

    const pane=new T.MeshStandardMaterial({color:0xa8cbe0,transparent:true,opacity:.12,roughness:.05,metalness:.6,depthWrite:false});
    const outdoors=createScenery();
    scene.add(outdoors.group);
    // Single-sided ceiling is only visible from below, keeping the plan open.
    const floorLabels=[];
    const restroomDoor=new T.Group();
    function rearCabin(g){
        box(g,ink,7.17,0,0,.92,.18,3,.05);
        box(g,0xc8baa5,7.17,.11,0,.92,.04,2.84);
        // One floor-to-ceiling enclosure spans both tiers at the end of the aisle.
        const floor=.13, ceiling=2.68, height=ceiling-floor, middle=(floor+ceiling)/2;
        box(g,timber,7.58,middle,0,.08,height,2.9);
        overhead(g,new T.PlaneGeometry(.94,3),timber,7.16,0,ceiling);
        for(const z of [-1.44,1.44])box(g,ink,7.17,middle,z,.92,height,.08);
        for(const z of [-.14,.86])box(g,0xe7dbc5,7.21,middle,z,.68,height,.045);
        for(const [z,width] of [[-.68,1.54],[1.04,.82]]){
            box(g,0xeadcc8,6.77,middle,z,.05,height,width);
        }
        for(const z of [.093,.627])box(g,gold,6.78,middle,z,.07,height,.019);
        box(g,ink,6.78,2.59,.36,.07,.18,.55);
        box(g,glow,6.737,2.51,.36,.012,.016,.49);
        box(g,chrome,6.81,.136,.36,.13,.012,.54);
        g.add(restroomDoor);
        box(restroomDoor,timber,6.84,1.32,.36,.04,2.36,.56,.012);
        box(restroomDoor,ink,6.813,1.85,.36,.016,.36,.32,.008);
        text(restroomDoor,'WC',6.802,1.89,.36,.39,.113,-Math.PI/2);
        box(restroomDoor,glow,6.8,1.76,.36,.008,.013,.13);
        box(restroomDoor,ink,6.811,1.24,.545,.014,.34,.065,.007);
        box(restroomDoor,gold,6.8,1.24,.545,.01,.27,.023,.004);
        box(g,glow,7.1,2.65,.36,.31,.016,.11);
        // Wayfinding from the aisle: a lit blade sign over the door, an arrow
        // on the floor, a doormat and a glowing threshold strip.
        box(g,ink,6.62,2.28,.36,.05,.22,.54,.03);
        text(g,t('បន្ទប់ទឹក'),6.592,2.29,.36,.46,.15,-Math.PI/2);
        box(g,glow,6.6,2.165,.36,.01,.012,.48);
        text(g,t('បន្ទប់ទឹក →'),5.72,.131,.36,1,.22,0,-Math.PI/2);
        box(g,0x2a2f45,6.45,.13,.36,.4,.012,.5,.004);
        box(g,gold,6.45,.137,.36,.36,.002,.46);
        box(g,glow,6.7,.137,.36,.03,.008,.52);
        box(g,0xfff9ee,7.43,.53,.36,.16,.45,.38,.04);
        box(g,chrome,7.34,.68,.36,.024,.055,.105,.008);
        disk(g,linen,7.08,.83,.779,.085,.128);
        disk(g,chrome,7.08,.83,.779,.022,.16);
        box(g,chrome,7.08,.923,.779,.19,.012,.14,.005);
        box(g,0xf8f4ee,7.24,.26,.36,.28,.27,.26,.08);
        const bowl=mesh(g,new T.SphereGeometry(.2,28,16),0xfffaf0,7.2,.39,.36);
        bowl.scale.set(1.14,.56,.83);
        mesh(g,new T.CircleGeometry(.143,32),0x344366,7.2,.506,.36).rotation.x=-Math.PI/2;
        const seat=mesh(g,new T.TorusGeometry(.15,.025,12,32),0xffffff,7.2,.51,.36);
        seat.rotation.x=Math.PI/2;
        seat.scale.x=1.22;
        seat.scale.y=.96;
        box(g,chrome,7.48,1.69,.36,.036,.81,.48,.015);
        const mirror=new T.MeshStandardMaterial({color:0xc2d0dc,metalness:.96,roughness:.15,envMapIntensity:1.35});
        box(g,mirror,7.456,1.69,.36,.015,.77,.44);
        for(const z of [.112,.608])box(g,glow,7.447,1.69,z,.019,.76,.014);
        box(g,chrome,7.48,.92,.36,.04,.15,.26,.015);
        for(const z of [.31,.41])disk(g,ink,7.454,.92,z,.034,.012).rotation.z=Math.PI/2;
        box(g,0xfaf6ec,7.18,1.08,-.052,.3,.085,.16,.04);
        box(g,chrome,7.2,1.16,-.086,.03,.13,.03);
        box(g,chrome,7.2,1.22,-.04,.03,.022,.1);
    }
    function cockpit(g){
        // The driver's cab is open to the roof: one tall space behind a
        // windscreen spanning both tiers, edged by the upper floor's beam.
        for(const side of [-1,1])box(g,ink,-6.04,1.313,side*1.44,1.65,.147,.09);
        box(g,ink,-5.23,1.31,0,.14,.15,2.91,.029);
        box(g,gold,-5.23,1.39,0,.02,.02,2.9);
        box(g,0x262936,-5.94,.127,-.74,1.23,.008,1.15);
        box(g,ink,-5.8,.29,-.74,.42,.32,.42,.045);
        box(g,tufted,-5.82,.48,-.74,.58,.16,.53,.065);
        box(g,tufted,-5.53,.76,-.74,.14,.6,.54,.065).rotation.z=-.11;
        box(g,linen,-5.49,1.095,-.74,.16,.19,.36,.05);
        for(const z of [-1.04,-.44])box(g,ink,-5.74,.69,z,.36,.055,.07,.025);
        for(const z of [-.85,-.63]){
            box(g,ink,-6.22,.235,z,.07,.13,.069,.015).rotation.z=-.35;
            for(let j=0;j<3;j++)box(g,chrome,-6.173,.206+j*.025,z,.009,.009,.05);
        }
        box(g,ink,-6.4,.67,0,.36,.21,2.77,.055);
        box(g,gold,-6.215,.67,0,.014,.014,2.71);
        box(g,ink,-6.37,.8,-.74,.25,.22,.55,.06);
        for(const z of [-.85,-.63]){
            disk(g,chrome,-6.232,.81,z,.085,.02).rotation.z=Math.PI/2;
            disk(g,glass,-6.218,.81,z,.072,.012).rotation.z=Math.PI/2;
            box(g,glow,-6.207,.825,z,.008,.012,.078).rotation.x=.8;
        }
        box(g,glass,-6.204,.751,-.16,.06,.24,.38,.024);
        box(g,0x4985c4,-6.17,.75,-.16,.009,.19,.32);
        text(g,'NhaTrip',-6.163,.787,-.16,.26,.046,Math.PI/2);
        for(let j=0;j<9;j++)box(g,glow,-6.163,.71,-.27+j*.026,.003,.009+.039*Math.abs(Math.sin(j*1.36)),.013);
        shadeBelow(g,-5.8,.126,-.74,1.02,.92);
        for(let j=0;j<6;j++)box(g,j%2?chrome:glow,-6.187,.588,-.3+j*.055,.05,.035,.033);
        const wheel=mesh(g,new T.TorusGeometry(.176,.02,12,36),ink,-6.07,.795,-.74);
        wheel.rotation.y=1.13;
        box(g,chrome,-6.07,.795,-.74,.035,.027,.34);
        box(g,ink,-6.07,.795,-.74,.07,.095,.12,.024);
        box(g,ink,-6.42,1.235,0,.04,.16,.035);
        box(g,chrome,-6.42,1.15,0,.047,.11,.35,.018);
        for(let j=0;j<3;j++)box(g,0xbcc6cc,-5.8,.19+j*.1,1.26-j*.25,1.12,.12,.24);
    }
    /**
     * The upper half of the driver's cab, shown above the cockpit while the
     * decks are laid side by side. Once they stack, the upper deck's own
     * front takes its place.
     */
    const cabWell=[];
    const cabTops=[];
    function cabTop(g){
        const top=new T.Group();
        g.add(top);
        cabTops.push(top);
        const tall=1.3, middle=1.33+tall/2;
        box(top,pane,-6.8,middle,0,.012,tall,2.84);
        box(top,ink,-6.8,2.62,0,.14,.14,2.94);
        for(const side of [-1,1]){
            box(top,ink,-6.8,middle,side*1.42,.13,tall,.13);
            box(top,wallCream,-6.02,1.55,side*1.46,1.6,.42,.08);
            box(top,pane,-6.02,2.12,side*1.45,1.5,.72,.008);
            box(top,ink,-6.02,2.55,side*1.45,1.6,.14,.09);
            box(top,ink,-5.24,middle,side*1.42,.1,tall,.1);
        }
        // Destination sign, overhead screen, sun visor and mirror.
        box(top,ink,-6.7,2.43,0,.14,.2,1.5,.03);
        text(top,'NhaTrip · '+t('ភ្នំពេញ'),-6.62,2.43,0,1.4,.15,Math.PI/2,0,'bold 100px Arial');
        box(top,ink,-6.45,2.2,.4,.3,.3,.62,.03);
        box(top,glass,-6.3,2.2,.4,.012,.24,.54);
        box(top,0x2b3048,-6.6,2.05,-.74,.34,.03,.62,.012);
        box(top,ink,-6.66,2.1,0,.05,.09,.36,.02);
        box(top,chrome,-6.63,2.1,0,.01,.07,.32);
    }
    const wallCream=new T.MeshStandardMaterial({color:0xeee5d9,roughness:.79});
    const decks = [0,1].map(level=>{
        const g=new T.Group();scene.add(g);
        const panel=new T.MeshStandardMaterial({color:0xe8dbc1,normalMap:grain,roughness:.61});
        const wall=new T.MeshStandardMaterial({color:0xeee5d9,normalMap:weave,roughness:.79});
        g.scale.x=.94;
        if(level){
            // Leave the aisle open between the two tiers.
            for(const [z,width] of [[-.705,1.59],[1.075,.85]]){
                box(g,panel,.76,.045,z,11.88,.15,width,.025);
            }
            floorLabels.push(box(g,ink,.76,.04,.36,11.88,.15,.55));
        }else{
            box(g,ink,0,0,0,13.8,.18,3,.08);
            box(g,0x7c766e,0,.1,0,13.62,.045,2.86);
            box(g,new T.MeshStandardMaterial({color:0x646075,normalMap:weave,roughness:1}),.7,.123,.36,11.96,.012,.55);
        }
        for(const z of [.106,.614]){
            box(g,glow,.72,.133,z,11.9,.008,.014);
            if(level)box(g,glow,.72,1.287,z,11.9,.021,.019);
        }
        if(!level)rearCabin(g);
        if(level){
            overhead(g,new T.PlaneGeometry(13.6,.067),ink,0,.36);
            for(let i=0;i<12;i++){
                for(let j=0;j<6;j++)overhead(g,new T.CircleGeometry(.012,10),glow,-6.35+i*1.14+j*.034,.36,1.311);
            }
            const ceiling=mesh(g,new T.PlaneGeometry(13.8,3),timber,0,1.32,0);
            ceiling.rotation.x=Math.PI/2;
            for(const z of [-1.23,-.08,.89]){
                const strip=mesh(g,new T.PlaneGeometry(13.7,.046),0xffefca,0,1.315,z);
                strip.material.emissive.setHex(0xffd281);
                strip.rotation.x=Math.PI/2;
            }
        }else{
            for(const [z,width] of [[-.705,1.59],[1.075,.85]]){
                overhead(g,new T.PlaneGeometry(11.88,width),timber,.76,z,1.317);
            }
        }
        // Side walls open onto a long window over a padded cream sill.
        for(const side of [-1,1]){
            box(g,wall,0,.3,side*1.46,13.62,.5,.08);
            box(g,wall,0,1.24,side*1.46,13.62,.18,.08);
            box(g,0xe2cb9c,0,.575,side*1.38,13.51,.15,.1,.035);
            box(g,pane,0,.9,side*1.44,13.51,.5,.008);
            box(g,ink,0,1.155,side*1.43,13.51,.025,.03);
            box(g,0xffcf80,0,1.18,side*1.41,13.51,.03,.04);
        }
        // Cream berth partitions with warm LED edging facing the aisle.
        for(let i=0;i<=6;i++){
            for(const [z,d,toAisle] of [[-.66,1.5,1],[1.025,.75,-1]]){
                box(g,panel,-5.18+i*1.98,.7,z,.075,1.18,d,.02);
                box(g,wall,-5.18+i*1.98,1.29,z,.09,.035,d);
                box(g,glow,-5.18+i*1.98,.7,z+toAisle*(d/2+.003),.022,1.12,.006);
            }
        }
        box(g,pane,-6.8,.97,0,.012,.68,2.84);
        box(g,ink,-6.8,1.25,0,.12,.13,2.88);
        for(const z of [-1.37,1.37])box(g,ink,-6.8,.72,z,.12,1.2,.12);
        if(!level)box(g,ink,-6.56,.39,0,.44,.59,2.8,.06);
        if(!level){
            cockpit(g);
            cabTop(g);
        }else{
            // A glass balustrade at the front edge of the upper floor looks
            // down into the driver's cab.
            box(g,pane,-5.2,.62,.37,.02,.9,.56);
            box(g,chrome,-5.2,1.08,.37,.05,.04,.6,.02);
            for(const z of [.1,.64])box(g,chrome,-5.2,.62,z,.04,.94,.04);
            const well=mesh(g,new T.PlaneGeometry(1.55,2.84),new T.MeshBasicMaterial({map:pattern(64,256,(c,w,h)=>{
                const depth=c.createLinearGradient(0,0,w,0);
                depth.addColorStop(0,'#0b1022');depth.addColorStop(1,'#2a3352');
                c.fillStyle=depth;c.fillRect(0,0,w,h);
            })}),-6.02,.03,0);
            well.rotation.x=-Math.PI/2;
            const below=text(g,t('↓ កន្លែងអ្នកបើកបរ'),-6.02,.05,.36,1.45,.24,0,-Math.PI/2);
            cabWell.push(well,below);
            // The restroom is downstairs: say so where the upper aisle ends.
            const end=box(g,wallCream,6.76,.66,0,.05,1.3,2.84);
            const notice=text(g,t('បន្ទប់ទឹកនៅជាន់ក្រោម ↓'),6.73,.86,.36,.54,.11,-Math.PI/2);
            cabWell.push(end,notice);
            floorLabels.push(text(g,t('បន្ទប់ទឹក ↓ ជាន់ក្រោម'),5.72,.122,.36,1.05,.2,0,-Math.PI/2));
        }
        floorLabels.push(text(g,t(level?'ជាន់លើ':'ជាន់ក្រោម'),.7,.14,.36,3.9,.49,0,-Math.PI/2));
        return g;
    });
    // Diamond-quilted leather: each diamond puffs up and darkens into its seams.
    const leather=pattern(128,128,(c,w,h)=>{
        const pixels=c.createImageData(w,h);
        for(let y=0;y<h;y++){
            for(let x=0;x<w;x++){
                const d=(Math.abs(x-w/2)+Math.abs(y-h/2))/(w/2);
                const seam=Math.min(d,2-d);
                const shade=seam>.94?150:255-70*seam*seam+(Math.random()*10-5);
                pixels.data.set([shade,shade,shade,255],(y*w+x)*4);
            }
        }
        c.putImageData(pixels,0,0);
    },14,5);
    const fittings=new Set();
    for(const b of berths){
        const g=decks[b.level];
        const toAisle=b.z>.5?-1:b.z>-.5?1:0;
        const toWindow=b.z>.5?1:b.z<-.5?-1:0;
        const head=b.x+.915;
        box(g,0xe4d3b4,b.x,.22,b.z,1.91,.18,.69,.04);
        const bed=box(g,0xaec8ff,b.x,.365,b.z,1.83,.17,.65,.078);
        bed.material=bed.material.clone();
        bed.material.map=leather;
        bed.material.normalMap=grain;
        bed.material.roughness=.49;
        b.material=bed.material;
        fittings.add(bed.material);

        // Tufted headboard with bolster, reading lamp and charging plate.
        box(g,tufted,b.x+.935,.88,b.z,.03,.78,.69);
        box(g,0xd8c4a0,b.x+.88,.53,b.z,.07,.1,.64,.03);
        disk(g,chrome,b.x+.905,1.07,b.z-.14,.045,.03).rotation.z=Math.PI/2;
        mesh(g,lampShape,glow,b.x+.889,1.07,b.z-.14).rotation.y=-Math.PI/2;
        box(g,0xb3925f,b.x+.915,.92,b.z-.14,.014,.08,.08);
        box(g,0x1e1e1e,b.x+.908,.92,b.z-.14,.006,.043,.054);
        for(const dz of [-.012,.012])box(g,chrome,b.x+.904,.92,b.z-.14+dz,.004,.018,.005);
        box(g,glow,b.x+.904,.895,b.z-.14,.005,.005,.015);
        mesh(g,new T.RingGeometry(.031,.037,24),gold,b.x+.887,1.07,b.z-.14).rotation.y=-Math.PI/2;

        // Pillow leaning on the headboard, folded blanket with its fringe.
        shadeBelow(g,b.x+.54,.451,b.z,1.04,.74);
        const pillow=mesh(g,pillowShape,linen,head-.18,.62,b.z);
        pillow.rotation.z=-.3;
        const logo=new T.Mesh(logoShape,decal('NhaTrip','#233567','bold 100px Georgia, serif'));
        logo.position.set(-.098,.01,0);
        logo.rotation.y=-Math.PI/2;
        pillow.updateMatrix();
        logo.applyMatrix4(pillow.matrix);
        g.add(logo);
        box(g,blanket,b.x+.38,.485,b.z,.34,.07,.5,.025);
        box(g,blanket,b.x+.385,.535,b.z,.31,.04,.47,.018);
        for(const x of [.264,.278])box(g,0xe7b17c,b.x+x,.555,b.z,.005,.002,.431);
        mesh(g,fringeShape,tassels,b.x+.207,.465,b.z).rotation.y=-Math.PI/2;

        // Ceiling downlight and air-vent console above each berth.
        overhead(g,trim,chrome,b.x-.15,b.z);
        overhead(g,downlight,glow,b.x-.15,b.z,1.313);
        overhead(g,vent,0x2a2622,b.x+.45,b.z);
        for(const dz of [-.07,.07])overhead(g,lampShape,glow,b.x+.45,b.z+dz,1.313);

        if(toAisle){
            // Padded leather rail, tied-back curtains and LED edging on the aisle.
            const edge=b.z+toAisle*.345;
            box(g,0x253861,b.x+.36,.485,edge-toAisle*.025,.95,.11,.071,.03);
            box(g,0x253861,b.x+.75,.56,edge-toAisle*.025,.16,.226,.075,.035);
            box(g,glow,b.x,.2,edge+toAisle*.002,1.85,.012,.006);
            box(g,chrome,b.x,1.29,edge+toAisle*.03,1.9,.015,.015);
            for(const end of [-.86,.86])hang(g,b.x+end,edge-toAisle*.04);
        }
        if(toWindow)hang(g,b.x+.8,toWindow*1.33,.85);
    }

    // Fold the static cabin into one draw call per material.
    for(const g of decks){
        const sets=new Map();
        for(const part of g.children){
            if(!part.isMesh || fittings.has(part.material) || floorLabels.includes(part))continue;
            if(!sets.has(part.material))sets.set(part.material,[]);
            sets.get(part.material).push(part);
        }
        for(const [material,parts] of sets){
            if(parts.length<2)continue;
            g.remove(...parts);
            g.add(new T.Mesh(merge(parts),material));
        }
    }

    const v=(...args)=>new T.Vector3(...args);
    const fabric=new T.Color(0x273a63);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let progress=0, goal=0, focus, looking=0, turn=0, width,height, frame;
    const orbit=0;
    let outsideYaw=0, outsidePitch=0, cabinYaw=0, cabinPitch=0;
    let aimYaw=0,aimPitch=0,zoom=1,aimZoom=1;
    // Seat picking looks down into a cutaway cabin the traveller can orbit.
    let pickYaw=0,pickPitch=0,pickZoom=1,hovered=null;
    // The cut removes everything above a height, except (on the sleeper)
    // the driver's cab in front of a vertical plane, which stays full height.
    const cut=new T.Plane(new T.Vector3(0,-1,0),1e5), cabEdge=new T.Plane(new T.Vector3(-1,0,0),-1e5);
    const cutPlanes=[cut,cabEdge];
    renderer.localClippingEnabled=true;
    function clipAll(){
        scene.traverse(part=>{
            for(const material of [].concat(part.material ?? [])){
                if(material.clippingPlanes===cutPlanes)continue;
                material.clippingPlanes=cutPlanes;
                material.clipIntersection=true;
                material.needsUpdate=true;
            }
        });
    }
    const raycaster=new T.Raycaster();
    const resetPick=()=>{pickYaw=pickPitch=0;pickZoom=1;hovered=null};
    // The restroom can be opened from the seat picker: peek eases 0 to 1.
    let restroom=null, peek=0, peekGoal=0;
    const anchorOf=place=>seated?seated.room:decks[place.level ?? 0];
    /**
     * Where a place's number chip and details card sit on screen.
     */
    function screenOf(place){
        const point=place.toilet?v(7.17,1.5,.36):seated?v(place.x+.2,1.74,place.z):v(place.x+.1,.98,place.z);
        anchorOf(place).localToWorld(point).project(camera);
        return {x:(point.x+1)/2*width,y:(1-point.y)/2*height,visible:point.z<1};
    }
    // Move sideways over the rail before travelling along the centre aisle.
    let aisle=0, aisleGoal=0, along=0, alongGoal=0, direction=1, original;
    let pendingBed=null;
    const markers=new Map();
    const walking=()=>goal===2 && focus;
    const deckX=(x,level)=>x*decks[level].scale.x;
    // Signed distance from the front stairs. The route folds back along the lower aisle.
    const front=-5.49, rear=6.31, cockpitLength=3;
    const guide=document.querySelector('.in-aisle');
    const seatGuide=guide.textContent;
    let route=0;
    const stopAt=seat=>{
        if(seated)return seat.x+.24;
        const distance=seat.x-.51-front;
        return seat.level ? -distance : cockpitLength+distance;
    };
    function trackCabin(){
        const level=route<0?1:0;
        direction=level?-1:1;
        along=front+Math.max(-route,route-cockpitLength,0);
        const location=level?'ជាន់លើ':route<cockpitLength?'កន្លែងអ្នកបើកបរ':along>5.6?'បន្ទប់ទឹក':'ជាន់ក្រោម';
        const hint=t(location)+' · '+t('រំកិលទៅមុខ ឬថយក្រោយ');
        if(guide.textContent!==hint)guide.textContent=hint;
    }
    const deckY=(y,level)=>decks[level].position.y+y*decks[level].scale.y;
    const deckZ=(z,level)=>decks[level].position.z+z*decks[level].scale.z;
    const aisleCenter=()=>seated?(seated.length<10?.2725:0):deckZ(.36,focus.level);
    function walk(delta){
        if(!walking())return false;
        pendingBed=null;
        if(!aisleGoal){
            direction=focus.x<.7?1:-1;
            route=alongGoal=stopAt(focus);
            if(seated){
                along=route;
                guide.textContent=seatGuide;
            }else trackCabin();
            aisleGoal=1;
            aimYaw=aimPitch=0;
            aimZoom=1;
        }else if(!seated){
            alongGoal=T.MathUtils.clamp(alongGoal+delta,front-rear,cockpitLength+rear-front);
        }else{
            const min=seated.length<10?-2.06:-5.98;
            const max=seated.length/2-.39;
            alongGoal=T.MathUtils.clamp(alongGoal+direction*(Math.cos(aimYaw)<0?-1:1)*delta,min,max);
        }
        start();
        return true;
    }
    function visit(bed){
        if(!walking())return;
        pendingBed=bed;
        alongGoal=seated?stopAt(bed):route<0?front-bed.x+.51:cockpitLength+bed.x-.51-front;
        aimYaw=aimPitch=0;
        aimZoom=1;
        start();
    }
    function markBeds(){
        const active=walking() && progress===2 && aisle>.96 && aisleGoal && !pendingBed;
        document.body.classList.toggle('walking',!!active);
        if(!active)return;
        for(const b of places){
            if(!markers.has(b)){
                const marker=document.createElement('button');
                marker.type='button';
                marker.className='bed-spot';
                marker.textContent=b.label;
                marker.setAttribute('aria-label',t(seated?'មើលកៅអី :seat':'មើលគ្រែ :seat',{seat:b.label}));
                marker.onclick=()=>visit(b);
                document.querySelector('#walkStops').append(marker);
                markers.set(b,marker);
            }
            const marker=markers.get(b);
            const p=seated?v(b.x+.18,1.27,b.z):v(deckX(b.x+.08,b.level),deckY(b.z<-.5?1.065:.83,b.level),deckZ(b.z>0?.72:.02,b.level));
            const distance=camera.position.distanceTo(p);
            p.project(camera);
            marker.hidden=distance>(seated?2.1:2.85) || p.z>1 || p.z<0 ||
                Math.abs(p.x)>.90 || p.y>.68 || p.y<-.48;
            if(!marker.hidden){
                marker.style.left=(1+p.x)*50+'%';
                marker.style.top=(1-p.y)*50+'%';
            }
        }
    }
    const blend=(a,b,t)=>a+(b-a)*t;
    const smooth=(t)=>T.MathUtils.smoothstep(t,0,1);
    const fleet=new Map();
    let seated=null, places=berths;
    // Stepping through the fleet with ‹ ›: the current vehicle pulls away along
    // its heading, the next one rolls in from behind and brakes to a stop.
    let convoy=null, slide=0, pitch=0;
    const offstage=34;
    function vehicle(type,seats,toilet=null,{drive=false}={}){
        const swap=()=>swapVehicle(type,seats,toilet);
        if(drive && !reduced && goal===0 && progress===0){
            convoy={leg:'out',t:0,from:slide,next:swap};
            start();
            return;
        }
        convoy=null;
        slide=pitch=0;
        swap();
    }
    function roll(dt){
        convoy.t=Math.min(1,convoy.t+dt/(convoy.leg==='out'?.55:.85));
        const t=convoy.t;
        if(convoy.leg==='out'){
            slide=blend(convoy.from,-offstage,t**2.6);
            pitch=-.03*Math.min(1,t*4);
            if(t===1){
                convoy.next();
                convoy={leg:'in',t:0};
            }
        }else{
            slide=offstage*(1-t)**3;
            pitch=.035*Math.sin(Math.PI*Math.min(1,t*1.15))*(1-t*.6);
            if(t===1){
                convoy=null;
                slide=pitch=0;
            }
        }
    }
    function swapVehicle(type,seats,toilet){
        const change=type==='sleeper' ? !!seated : seated!==fleet.get(type);
        if(change){
            aisle=aisleGoal=along=route=alongGoal=0;
            pendingBed=null;
            progress=goal=0;
            // The outside view keeps its angle, so switching vehicles compares like with like.
            cabinYaw=cabinPitch=0;
            focus=null;
            resetPick();
            if(seated)seated.exterior.visible=seated.room.visible=false;
            if(type!=='sleeper' && !fleet.has(type)){
                const model=seatedVehicle(type,{details,box,disk,mesh,text,ink,glass,chrome,timber,glow,merge,shadeBelow,leather,grain,weave});
                fleet.set(type,model);
                scene.add(model.exterior,model.room);
            }
            seated=fleet.get(type)??null;
        }
        for(const marker of markers.values())marker.remove();
        markers.clear();
        places=seated?seats:berths;
        seated?.bind(places);
        hovered=null;
        restroom=seated?null:toilet;
        peek=peekGoal=0;
        // Every vehicle has its driver at the wheel.
        const driver=seated?{group:seated.room,...seated.driverSeat}:{group:decks[0],x:-5.82,z:-.74,drop:-.1};
        dressing.dress(places,anchorOf,{driver,restroom:restroom && {place:restroom,group:decks[0]}});
        clipAll();
        shadow.scale.set(seated?seated.length/14:1,1,seated?seated.side/1.5:1);
        render();
    }
    function render(){
        const mobile=width/height<.82;
        const aspect=width/height;
        const open=smooth(progress), inside=smooth(progress-1);
        const explode=smooth((progress-.32)/.68);
        const lift=smooth(progress/.65);
        // Sold places go grey under their traveller, chosen ones glow amber
        // and the one under the pointer brightens, all fading to plain
        // upholstery once the camera is inside.
        const picking=smooth(1-Math.abs(progress-1)/.55);
        for(const b of places){
            const sold=b.button.disabled, chosen=b.button.getAttribute('aria-pressed')==='true';
            const hot=b===hovered && !sold;
            b.material.color.setHex(sold?{male:0x8193bd,female:0xc596ad}[b.gender] ?? 0x8d90a8:chosen?0xf4aa69:hot?0xd8e5ff:0xaec8ff);
            b.material.color.lerp(fabric,inside);
            b.material.emissive.setHex(chosen?0x7a3300:hot?0x1c3270:0).multiplyScalar(picking);
        }
        dressing.mark(places,hovered,picking);
        const opacity=1-smooth((progress-.14)/.33);
        shell.visible=!seated && opacity>0;
        if(seated){
            seated.exterior.visible=opacity>0;
            seated.room.visible=progress>.14;
            seated.room.position.y=seated.base*(1-explode);
            if(opacity>0)seated.exterior.traverse(part=>{
                if(!part.material)return;
                part.material.transparent=true;
                part.material.opacity=opacity;
            });
        }
        shadow.material.opacity=Math.max(opacity,.55*picking);
        shadow.position.x=slide;
        for(const body of seated?[seated.exterior,seated.room]:[shell]){
            body.position.x=slide;
            body.rotation.z=pitch;
        }
        if(shell.visible) shell.traverse(m=>{
            for(const material of [].concat(m.material ?? [])){
                material.transparent=true;
                material.opacity=opacity;
            }
        });
        const cabin=progress>1.3 && focus;
        for(const label of floorLabels)label.visible=!cabin;
        const warmth=cabin ? smooth((progress-1.42)/.52) : 0;
        sky.intensity=1.65-(1.24-.12*aisle)*warmth;
        sky.color.setRGB(1,1-.09*warmth,1-.21*warmth);
        sun.intensity=2.2-2.02*warmth;
        rim.intensity=1.3-.91*warmth;
        reading.intensity=.36*warmth*(1-aisle);
        downwash.intensity=(.68-.35*aisle)*warmth;
        const stack=smooth((progress-1.46)/.54);
        for(const part of [...cabTops,...cabWell])part.visible=stack<.5;
        const verticalScale=blend(1,.82,stack);
        decks.forEach((g,i)=>{
            g.visible=!seated && progress>.14 && (!cabin || i===focus.level || stack>.99);
            g.scale.y=verticalScale;
            g.scale.z=1+.22*stack;
            g.position.set(slide,blend(1.03+i*1.36,0,explode)+i*1.36*verticalScale*stack,(i?-1:1)*1.91*explode*(1-stack));
        });
        // Keep one walking height along the bunks, dipping only at the two ends.
        const byDriver=smooth((route+2)/2)*(1-smooth((route-1.55)/1.45));
        const byRestroom=smooth((route-13.95)/.85);
        const aisleHeight=blend(1.65,1.06*verticalScale,byDriver)-.28*byRestroom;
        if(warmth){
            const z=seated?focus.z:deckZ(focus.z,focus.level);
            const lightX=x=>seated?x:deckX(x,focus.level);
            reading.position.set(lightX(focus.x+(seated?-.77:.77)),seated?1.72:deckY(1.025,focus.level),z-.14);
            downwash.position.set(lightX(blend(focus.x+.05,along+direction*.65,aisle)),seated?1.88:blend(deckY(1.19,focus.level),aisleHeight+.23,aisle),blend(z,aisleCenter(),aisle));
        }
        outdoors.group.visible=!!cabin;
        const opening=smooth(Math.min(1,peek*1.7));
        restroomDoor.position.z=-.57*Math.max(cabin && !seated && route>0 ? byRestroom*aisle : 0,opening);
        if(cabin)outdoors.place(seated?0:decks[focus.level].position.z,false);
        const van=seated && seated.length<10;
        const radius=Math.max(26,28/aspect)*(van?.65:1);
        const distance=seated
            ? Math.max(mobile?seated.length*2.15:seated.side*6.5,(mobile?seated.side*4.5:seated.length*1.86)/aspect)+1
            : Math.max(mobile?31:17,(mobile?14.3:26.5)/aspect);
        // A three-quarter view down into the cabin, side on for wide screens
        // and from behind for tall ones, so the whole floor plan fits.
        const pickAngle=T.MathUtils.clamp((seated && !mobile?.98:1.12)+pickPitch,.42,Math.PI/2-.0001);
        const pickTurn=(mobile?Math.PI/2:-.16)+pickYaw;
        const framing=(mobile?(van?.95:seated?.86:.86):(van?1.12:seated?.9:1.03))/pickZoom;
        const angle=blend(.19+.09*orbit+outsidePitch,pickAngle,open);
        const yaw=blend(-.82+.98*orbit+outsideYaw,pickTurn,lift);
        const target=v(-.88*(1-orbit)*(1-open),blend(1.65,seated?.55:.3,open),0);
        const eye=v(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),Math.cos(yaw)*Math.cos(angle))
            .multiplyScalar(blend(radius,distance*framing,open)).add(target);
        const up=v(0,1,0);
        if(inside && focus && seated){
            const {x,z}=focus;
            const approach=smooth((progress-1)/.6);
            const dive=smooth((progress-1.4)/.6);
            const travel=smooth(aisle);
            const heading=cabinYaw+blend(Math.sign(z)*.26,direction>0?Math.PI:0,travel);
            const px=blend(x+.08,along,travel);
            const py=1.47+.17*travel;
            const pz=blend(z,aisleCenter(),travel);
            eye.lerp(v(x+.21,3.6,z),approach);
            eye.lerp(v(px,py,pz),dive);
            target.lerp(v(x,.57,z),approach);
            target.lerp(v(px-Math.cos(heading),py+Math.tan(cabinPitch-.13),pz+Math.sin(heading)),dive);
        }else if(inside && focus){
            const {x,z,level}=focus;
            const center=deckZ(z,level);
            const dive=smooth((progress-1.46)/.54);
            const sign=z>.5?-1:1;
            const screenOffset=mobile && z<0 ? Math.atan2(-.66-z,1.4) : 0;
            const towardWindow=(z>.5?1:-1)*(mobile?.16:.38);
            const startAngle=-Math.PI-towardWindow+screenOffset*.3;
            const travel=smooth(aisle);
            const driver=smooth((route+1.05)/1.05);
            const turnBack=smooth((route-1.55)/(cockpitLength-1.55));
            const heading=blend(-1.05*driver,-Math.PI,turnBack);
            const tilt=(.12*driver*(1-turnBack)+.60*byRestroom)*travel;
            const sideAngle=blend(startAngle,heading,travel)+cabinYaw;
            const approach=smooth((progress-1)/.61);
            eye.lerp(v(deckX(x-.51,level),3.8,center),approach);
            const px=deckX(blend(x-.51,along,travel),level);
            const pz=blend(center,deckZ(.36,level),smooth(aisle/.65));
            const py=blend(deckY(.96,level),aisleHeight,smooth((aisle-.59)/.41));
            eye.lerp(v(px,py,pz),dive);
            target.lerp(v(deckX(x,level),.36,center),approach);
            target.lerp(v(px-Math.cos(sideAngle)*1.5,py+1.5*Math.tan(T.MathUtils.clamp(cabinPitch-.172+.026*travel-tilt,-1.48,1.48)),pz+Math.sin(sideAngle)*1.5),dive);
        }
        const peering=smooth(peek);
        if(peering && restroom){
            // Stand in the aisle by the open door and look into the cubicle.
            decks[0].updateMatrixWorld();
            eye.lerp(decks[0].localToWorld(v(6.4,1.42,.36)),peering);
            target.lerp(decks[0].localToWorld(v(7.45,.6,.38)),peering);
        }
        camera.position.copy(eye);
        camera.up.copy(up);
        camera.lookAt(target);
        camera.fov=36+inside*((78+aisle*(seated?14:5))/zoom-36)+peering*30;
        camera.aspect=aspect;
        camera.setViewOffset(width,height,mobile?0:-width*.087*(1-open),height*((mobile?.09:.115)*(1-open)+(mobile?.085:.037)*open*(1-inside)),width,height);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        scene.environmentIntensity=blend(1.05,.32,warmth);
        // Slice the roof, racks and upper walls off while picking, lifting
        // the cut away as the camera moves in or out.
        const slicing=picking*(1-peering);
        cut.constant=slicing>0?(seated?1.68:1.06)+(1-slicing)*3.5:1e5;
        cabEdge.constant=seated?-1e5:-4.92;
        if(progress===2)drawCabin(scene);
        else renderer.render(scene,camera);
        markBeds();
        if(progress===1){
            for(const b of restroom?[...places,restroom]:places){
                const {x,y}=screenOf(b);
                b.button.style.left=x+'px';
                b.button.style.top=y+'px';
            }
        }
        document.body.classList.toggle('mapped',progress===1 && goal===1 && !peekGoal);
        document.body.classList.toggle('inside',progress===2 && goal===2);
    }
    let last;
    function animate(now){
        frame=null;
        const dt=Math.min((now-last)/1000,.1);
        last=now;
        const move=(a,b,s)=>a+Math.sign(b-a)*Math.min(Math.abs(b-a),reduced?3:dt*s);
        progress=move(progress,goal,.55);
        aisle=move(aisle,aisleGoal,1.05);
        if(aisle===1){
            route=move(route,alongGoal,3.1);
            if(seated)along=route;
            else trackCabin();
            if(pendingBed && route===alongGoal){
                focus=pendingBed;
                pendingBed=null;
                aisleGoal=0;
                canvas.dispatchEvent(new CustomEvent('viewberth',{detail:focus}));
            }
        }
        turn=move(turn,looking,1.35);
        const ease=reduced?1:1-Math.exp(-dt*13);
        cabinYaw=blend(cabinYaw,aimYaw,ease);
        cabinPitch=blend(cabinPitch,aimPitch,ease);
        zoom=blend(zoom,aimZoom,ease);
        const settling=Math.abs(aimYaw-cabinYaw)+Math.abs(aimPitch-cabinPitch)+Math.abs(aimZoom-zoom)>.0002;
        const driving=goal===2 && progress>1.3 && !reduced;
        if(driving) outdoors.scroll(dt);
        if(convoy)roll(dt);
        render();
        peek=move(peek,peekGoal,.8);
        if(peek!==peekGoal || progress!==goal || turn!==looking || driving || settling || aisle!==aisleGoal || route!==alongGoal || pendingBed || convoy) frame=requestAnimationFrame(animate);
    }
    function start(){
        if(!frame){last=performance.now();frame=requestAnimationFrame(animate)}
    }
    function resize(){
        width=innerWidth;height=innerHeight;
        renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
        renderer.setSize(width,height);
        render();
    }
    addEventListener('resize',resize);
    resize();
    if(!reduced)start();
    return {
        vehicle,
        walk,
        move(to,seat){
            if(to===2 && walking() && focus.level===seat.level && focus!==seat){
                original=seat;
                if(!aisleGoal)walk(0);
                visit(seat);
                return;
            }
            pendingBed=null;
            aisle=aisleGoal=along=route=alongGoal=0;
            if(to===2)original=seat;
            if(to===1 && goal===0)resetPick();
            if(to!==1)hovered=null;
            goal=to;
            if(seat)focus=seat;
            if(to===2){
                cabinYaw=cabinPitch=aimYaw=aimPitch=0;
                zoom=aimZoom=1;
            }
            looking=0;
            start();
        },
        look(dx,dy){
            if(goal===0){
                outsideYaw+=dx;
                const base=.19+.09*orbit;
                outsidePitch=T.MathUtils.clamp(outsidePitch+dy,.05-base,1.46-base);
            }else if(goal===1){
                pickYaw=T.MathUtils.clamp(pickYaw+dx,-1.5,1.5);
                pickPitch=T.MathUtils.clamp(pickPitch+dy,-.55,.6);
            }else if(goal===2){
                aimYaw+=dx;
                aimPitch=T.MathUtils.clamp(aimPitch+dy,-1.05,1.25);
            }
            start();
        },
        reset(){
            if(walking() && (aisleGoal || focus!==original)){
                if(!aisleGoal)walk(0);
                visit(original);
            }
            if(goal===0){
                outsidePitch=outsideYaw=0;
            }else if(goal===1){
                pickYaw=pickPitch=0;
                pickZoom=1;
            }else{
                aimYaw=aimPitch=looking=turn=0;
                aimZoom=1;
            }
            start();
        },
        zoom(factor){
            if(goal===1)pickZoom=T.MathUtils.clamp(pickZoom*factor,.75,2.8);
            else aimZoom=T.MathUtils.clamp(aimZoom*factor,.88,1.85);
            start();
        },
        /**
         * The seat or berth under a point on screen while picking, or null.
         */
        pick(x,y){
            if(goal!==1 || progress!==1 || peekGoal)return null;
            raycaster.setFromCamera(new T.Vector2(x/width*2-1,1-y/height*2),camera);
            return dressing.hit(raycaster);
        },
        /**
         * Opens the restroom door and looks in, or steps back out.
         */
        peek(open){
            if(!restroom)return;
            peekGoal=open?1:0;
            if(open)hovered=null;
            start();
        },
        hover(place){
            if(hovered===place)return;
            hovered=place;
            render();
        },
        screen:screenOf,
        paint(){render()}
    };
}