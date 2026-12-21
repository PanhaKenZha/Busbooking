import * as T from 'three';

export function exteriorDetails({mesh,box,disk,merge,pattern,text,ink,chrome}){
    const rubber=new T.MeshStandardMaterial({color:0x161920,roughness:.84});
    const alloy=new T.MeshStandardMaterial({color:0xd0d8e2,metalness:.81,roughness:.23});
    const recess=new T.MeshStandardMaterial({color:0x0b101a,roughness:.5});
    const lens=new T.MeshBasicMaterial({color:0xe6f6ff});
    const glass=new T.MeshPhysicalMaterial({
        color:0x88b0cf,metalness:.52,roughness:.085,clearcoat:1,clearcoatRoughness:.045,
        envMapIntensity:2.3,side:T.DoubleSide,
        map:pattern(32,256,(c,w,h)=>{
            const sky=c.createLinearGradient(0,0,0,h);
            sky.addColorStop(0,'#09111e');
            sky.addColorStop(.18,'#52748c');
            sky.addColorStop(.58,'#254256');
            sky.addColorStop(.72,'#142537');
            sky.addColorStop(1,'#080f1a');
            c.fillStyle=sky;
            c.fillRect(0,0,w,h);
        })
    });

    // Bow the glass forward at the centre, tapering towards the roof pillars.
    function windshield(group,x,y,width,height,rake){
        const shape=new T.PlaneGeometry(width,height,36,12);
        const p=shape.attributes.position;
        for(let i=0;i<p.count;i++){
            const u=p.getX(i)*2/width, v=p.getY(i)*2/height;
            const bow=.135*u*u+.038*v*v;
            p.setXYZ(i,rake*v/2+bow,p.getY(i),u*width*.5*(1-.022*v));
        }
        shape.computeVertexNormals();
        mesh(group,shape,glass,x,y,0);
        for(const sign of [-1,1]){
            const anchor=x-rake*.39+.055;
            box(group,rubber,anchor,y-height*.39,sign*width*.202,.025,.035,width*.382,.009).rotation.x=sign*.12;
            box(group,rubber,anchor-.014,y-height*.441,sign*width*.16,.023,.024,width*.285,.008).rotation.x=-sign*.25;
        }
    }

    // Build a single reusable wheel in local coordinates, with its face towards +Z.
    const parts=new T.Group();
    const ring=(material,r,t,z)=>mesh(parts,new T.TorusGeometry(r,t,10,52),material,0,0,z);
    disk(parts,rubber,0,0,0,.98,.36);
    ring(rubber,.831,.169,.074);
    ring(recess,.862,.009,.246);
    ring(recess,.75,.009,.232);
    disk(parts,recess,0,0,.185,.692,.054);
    ring(alloy,.63,.045,.24);
    disk(parts,alloy,0,0,.215,.566,.041);
    disk(parts,recess,0,0,.245,.32,.036);
    disk(parts,alloy,0,0,.272,.225,.074);
    ring(alloy,.19,.016,.315);
    for(let j=0;j<10;j++){
        const a=j*Math.PI/5;
        disk(parts,recess,.458*Math.cos(a),.458*Math.sin(a),.24,.082,.021);
        disk(parts,alloy,.272*Math.cos(a),.272*Math.sin(a),.27,.035,.056);
    }
    const wheelParts=[rubber,alloy,recess].map(material=>
        new T.Mesh(merge(parts.children.filter(part=>part.material===material)),material)
    );
    function wheel(group,x,radius,side,sign){
        for(const part of wheelParts){
            const copy=part.clone();
            copy.position.set(x,radius,sign*(side-radius*.135));
            copy.scale.setScalar(radius);
            if(sign<0)copy.rotation.y=Math.PI;
            group.add(copy);
        }
        const arch=new T.TorusGeometry(radius*1.055,.034,8,48,Math.PI);
        mesh(group,arch,recess,x,radius,side*sign);
    }

    function lamps(group,x,y,z,sign){
        const pod=box(group,recess,x,y,z*sign,.096,.32,.54,.046);
        pod.rotation.y=sign*.12;
        for(const offset of [-.105,.065]){
            const depth=x-.051+sign*pod.rotation.y*offset;
            disk(group,alloy,depth,y+.024,(z+offset)*sign,.086,.025).rotation.z=Math.PI/2;
            disk(group,lens,depth-.016,y+.024,(z+offset)*sign,.058,.014).rotation.z=Math.PI/2;
        }
        box(group,lens,x-.064,y-.092,z*sign,.021,.027,.45,.01).rotation.y=sign*.12;
        box(group,lens,x-.035,y+.012,(z+.215)*sign,.019,.224,.027,.008);
    }
    /**
     * The NhaTrip coach body shared by the sleeper and the seated coach: one
     * extruded side profile with a raked windscreen and wheel arches, flush
     * tinted glazing, the cream swoosh livery with its gold pinstripe, LED
     * lamps, rabbit-ear mirrors and alloy wheels. The sleeper has a raised
     * front roof over its upper deck; the seated coach a flat single-deck roof.
     */
    function coachBody(group,{color=0x213d84,raisedFront=true,frontWordmark=true,brand='NhaTrip'}={}){
        const paint=new T.MeshPhysicalMaterial({color,metalness:.45,roughness:.26,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.6});
        const tint=new T.MeshPhysicalMaterial({color:0x192842,metalness:.63,roughness:.04,clearcoat:1,envMapIntensity:2.2});
        const amber=new T.MeshBasicMaterial({color:0xffad3b});
        const gold=0xd3935e, arches=[-4.58,4.58], nose=-7.275;
        function extrude(shape,depth,material){
            const solid=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.06,bevelSize:.06,bevelSegments:4,curveSegments:24});
            solid.translate(0,0,-depth/2);
            return mesh(group,solid,material,0,0,0);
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
        if(raisedFront){
            profile.lineTo(-1.3,3.85);
            profile.bezierCurveTo(-1.9,3.85,-2.2,4.12,-2.8,4.12);
            profile.lineTo(-6.35,4.12);
            profile.quadraticCurveTo(-6.95,4.12,-7,3.7);
        }else{
            profile.lineTo(-6.55,3.85);
            profile.quadraticCurveTo(-6.97,3.85,-7,3.7);
        }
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
        extrude(glazing,2.96,tint);
        windshield(group,-7.285,2.475,2.91,2.24,.19);
        if(frontWordmark)text(group,brand,-7.22,3.4,0,2.2,.36,-Math.PI/2);
        // Front mask: grille with gold trim, badge, bumper and LED headlamps.
        box(group,ink,nose-.005,.62,0,.03,.2,2.1,.02);
        for(let j=0;j<3;j++) box(group,chrome,nose-.02,.56+j*.06,0,.01,.012,1.9);
        box(group,gold,nose-.01,.79,0,.015,.025,2.7);
        box(group,ink,-7.18,.36,0,.16,.1,2.95,.04);
        disk(group,chrome,nose-.01,1.02,0,.1,.03).rotation.z=Math.PI/2;

        // Rear: AC pod on the roof, tinted rear window, tail lamps and bumper.
        box(group,paint,4.4,3.97,0,3.6,.2,2.3,.09);
        box(group,tint,7.065,3,0,.02,.85,2.5,.04);
        text(group,brand,7.07,2.2,0,2.6,.43,Math.PI/2,0,'italic bold 100px Arial');
        box(group,ink,7,.38,0,.16,.12,2.95,.04);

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
        // Each side gets its own copy, mirrored for the far side, with the
        // wordmark painted in so it reads forwards on both.
        const sideArt=s=>{
            const surface=document.createElement('canvas');
            surface.width=2048; surface.height=256;
            const c=surface.getContext('2d');
            if(s<0){c.translate(2048,0);c.scale(-1,1)}
            c.drawImage(livery,0,0);
            c.setTransform(1,0,0,1,0,0);
            c.fillStyle='white'; c.font='italic bold 94px Arial'; c.textAlign='center';
            c.fillText(brand,s>0?u(-.9):2048-u(-.9),w(1.3125),800);
            const map=new T.CanvasTexture(surface);
            map.colorSpace=T.SRGBColorSpace;
            map.anisotropy=4;
            return map;
        };
        const liveryShape=new T.PlaneGeometry(14,1.7);
        const pillars=raisedFront?[-3.4,-1.4,.6,2.6,4.6]:[-3.5,-1.22,1.06,3.34,5.62];

        for(const s of [-1,1]){
            const decor=new T.MeshStandardMaterial({map:sideArt(s),transparent:true,alphaTest:.5,roughness:.3,metalness:.2,
                polygonOffset:true,polygonOffsetFactor:-2});
            mesh(group,liveryShape,decor,0,1.15,s*1.536).rotation.y=s>0?0:Math.PI;
            box(group,gold,.46,1.975,s*1.545,12.1,.022,.008);
            box(group,gold,-.2,3.705,s*1.545,13.4,.018,.008);
            for(const x of pillars) box(group,ink,x,2.84,s*1.551,.02,1.56,.004);
            box(group,ink,-5.52,2.48,s*1.551,.07,2.4,.008);
            if(s>0) box(group,tint,-5.95,.98,1.537,.8,.66,.01);

            lamps(group,nose-.035,1.01,1.113,s);
            for(const x of [-3.42,-1.14,1.14,3.42]){
                box(group,ink,x,.745,s*1.549,.016,.78,.009);
            }
            for(const x of [-2.28,0,2.28]){
                box(group,ink,x,.935,s*1.551,.24,.066,.015,.007);
                box(group,alloy,x,.948,s*1.561,.173,.018,.012);
            }
            for(let j=0;j<7;j++)box(group,ink,6.15,.614+.085*j,s*1.55,1.18,.036,.018);
            for(const x of [-6.8,-5.54])box(group,ink,x,1.885,s*1.56,.036,2.945,.02);
            box(group,alloy,-5.68,1.296,s*1.565,.14,.04,.032,.014);
            for(let j=0;j<6;j++)box(group,ink,7.08,.858+j*.116,s*.49,.016,.052,.93);

            // Rabbit-ear mirrors reaching forward from the roof corners.
            box(group,ink,-7.25,3.62,s*1.52,.6,.06,.06,.025).rotation.z=.55;
            box(group,ink,-7.5,3.12,s*1.56,.1,.62,.22,.05);

            box(group,amber,-6.5,(raisedFront?4.12:3.85)+.065,s*1.25,.14,.04,.1,.02);
            box(group,0xe0301e,7.07,1.25,s*1.3,.04,1,.2,.03);

            for(const x of arches){
                if(s>0) box(group,ink,x,1.1,0,1.86,1.3,2.4);
                wheel(group,x,.8,1.53,s);
            }
        }
    }
    return {windshield,wheel,lamps,alloy,coachBody};
}
