import * as T from 'three';

export function exteriorDetails({mesh,box,disk,merge,pattern}){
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
    return {windshield,wheel,lamps,alloy};
}
