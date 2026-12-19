import * as T from 'three';

export function roadCurve(x){
    return 1.25*Math.sin(x*.035)+.42*Math.sin(x*.011+.8);
}

/**
 * The roadside the coach drives past: sugar palms, coconut palms, leafy
 * broadleaf trees and scrub, grass tufts, white guide posts, power poles with
 * their wires and kilometre stones, all modelled in 3D and kept off the
 * carriageway. Everything stands on both
 * verges and scrolls towards the back of the coach, wrapping round inside
 * the horizon ring so the drive never runs out of countryside.
 *
 * Colours are baked into the vertices for a dusk light from the west, so the
 * trees stay readable against the sunset without any scene lights.
 */
export function createRoadside({ground, speed, horizon}){
    const group=new T.Group();
    const sun=new T.Vector3(-.55,.62,.56).normalize();
    const random=seeded(7);

    /** Light each vertex from the dusk sun, darker towards the ground. */
    function shade(geometry,color,{ambient=.42,spread=0,height=1}={}){
        const base=new T.Color(color), tint=new T.Color();
        const normals=geometry.attributes.normal, positions=geometry.attributes.position;
        const colors=new Float32Array(positions.count*3);
        const jitter=1+(random()-.5)*spread;
        for(let i=0;i<positions.count;i++){
            const light=Math.max(0,normals.getX(i)*sun.x+normals.getY(i)*sun.y+normals.getZ(i)*sun.z);
            const lift=.75+.25*Math.min(1,Math.max(0,positions.getY(i)/height));
            tint.copy(base).multiplyScalar((ambient+(1-ambient)*light)*lift*jitter);
            tint.toArray(colors,i*3);
        }
        geometry.setAttribute('color',new T.BufferAttribute(colors,3));
        return geometry;
    }
    function place(geometry,{x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1,sx=s,sy=s,sz=s}){
        const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),
            new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(sx,sy,sz));
        return geometry.applyMatrix4(matrix);
    }
    function merge(parts){
        const pieces=parts.map(part=>part.index?part.toNonIndexed():part);
        const merged=new T.BufferGeometry();
        for(const [name,size] of [['position',3],['normal',3],['uv',2],['color',3]]){
            const total=pieces.reduce((sum,piece)=>sum+piece.attributes[name].array.length,0);
            const data=new Float32Array(total);
            let offset=0;
            for(const piece of pieces){
                data.set(piece.attributes[name].array,offset);
                offset+=piece.attributes[name].array.length;
            }
            merged.setAttribute(name,new T.BufferAttribute(data,size));
        }
        return merged;
    }
    function canvasTexture(width,height,paint){
        const surface=document.createElement('canvas');
        surface.width=width;surface.height=height;
        paint(surface.getContext('2d'),width,height);
        const map=new T.CanvasTexture(surface);
        map.colorSpace=T.SRGBColorSpace;
        map.anisotropy=4;
        return map;
    }

    // Leaf textures: a pleated sugar-palm fan and a feathered coconut frond.
    const fan=canvasTexture(256,256,(c,w,h)=>{
        const cx=w/2, cy=h/2;
        for(let i=0;i<46;i++){
            const a=Math.PI*2*i/46, b=a+Math.PI*2/46*.86;
            const reach=w*(.4+random()*.1);
            c.fillStyle=i%2?'#d9e6c4':'#ffffff';
            c.beginPath();
            c.moveTo(cx,cy);
            c.lineTo(cx+Math.cos(a)*reach,cy+Math.sin(a)*reach);
            c.lineTo(cx+Math.cos((a+b)/2)*(reach*.86),cy+Math.sin((a+b)/2)*(reach*.86));
            c.lineTo(cx+Math.cos(b)*reach,cy+Math.sin(b)*reach);
            c.closePath();
            c.fill();
        }
    });
    const frond=canvasTexture(512,128,(c,w,h)=>{
        c.strokeStyle='#ffffff';
        c.lineCap='round';
        c.lineWidth=5;
        c.beginPath();c.moveTo(0,h/2);c.lineTo(w,h/2);c.stroke();
        for(let x=18;x<w-6;x+=7){
            const length=h*.48*Math.sin(Math.PI*Math.min(1,x/w*1.15))+4;
            c.lineWidth=3.2;
            for(const side of [-1,1]){
                c.strokeStyle=random()<.5?'#ffffff':'#dfe9cf';
                c.beginPath();
                c.moveTo(x,h/2);
                c.quadraticCurveTo(x+length*.3,h/2+side*length*.55,x+length*.7,h/2+side*length);
                c.stroke();
            }
        }
    });
    // A spray of almond-shaped leaves with midribs, for broadleaf canopies.
    const leaves=canvasTexture(256,256,(c,w,h)=>{
        for(let i=0;i<90;i++){
            const reach=w*.42*Math.sqrt(random()), angle=random()*Math.PI*2;
            const x=w/2+Math.cos(angle)*reach, y=h/2+Math.sin(angle)*reach;
            const length=18+random()*16, width=length*.42;
            c.save();
            c.translate(x,y);
            c.rotate(random()*Math.PI*2);
            c.fillStyle=['#ffffff','#e6efd8','#d2dfbd','#f1f6e6','#bfcda7'][i%5];
            c.beginPath();
            c.moveTo(-length/2,0);
            c.quadraticCurveTo(0,-width,length/2,0);
            c.quadraticCurveTo(0,width,-length/2,0);
            c.fill();
            c.strokeStyle='rgba(120,140,100,.55)';
            c.lineWidth=1.2;
            c.beginPath();c.moveTo(-length/2,0);c.lineTo(length/2,0);c.stroke();
            c.strokeStyle='rgba(132,155,102,.36)';
            c.lineWidth=.7;
            for(let vein=-2;vein<=2;vein++){
                c.beginPath();
                c.moveTo(0,0);
                c.quadraticCurveTo(length*.18,vein*1.5,length*.42,vein*2.4);
                c.stroke();
            }
            c.restore();
        }
    });
    // Tufts of grass blades fanning up from the ground.
    const blades=canvasTexture(128,96,(c,w,h)=>{
        c.lineCap='round';
        for(let i=0;i<46;i++){
            const root=w/2+(random()-.5)*w*.35, lean=(random()-.5)*w*.9, height=h*(.45+random()*.55);
            c.strokeStyle=['#ffffff','#e1ebcf','#cbd8b4'][i%3];
            c.lineWidth=1.5+random()*1.5;
            c.beginPath();
            c.moveTo(root,h);
            c.quadraticCurveTo(root+lean*.2,h-height*.6,root+lean*.5,h-height);
            c.stroke();
        }
    });
    const barkTexture=canvasTexture(256,256,(c,w,h)=>{
        c.fillStyle='#77614e';
        c.fillRect(0,0,w,h);
        for(let i=0;i<180;i++){
            c.strokeStyle=random()<.5?'rgba(56,42,34,.58)':'rgba(145,126,101,.42)';
            c.lineWidth=1+random()*3;
            const x=random()*w, y=random()*h;
            c.beginPath();
            c.moveTo(x,y);
            c.bezierCurveTo(x+random()*14-7,y+h*.12,x+random()*18-9,y+h*.28,x+random()*12-6,y+h*.42);
            c.stroke();
        }
    });
    const foliage=map=>new T.MeshBasicMaterial({map,vertexColors:true,alphaTest:.5,side:T.DoubleSide});
    const bark=new T.MeshStandardMaterial({map:barkTexture,roughness:.92,metalness:.02});
    const leafy=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.02});
    const leafCards=foliage(leaves), grassCards=foliage(blades);

    /**
     * Colours a leaf card by which way it faces out of the crown: cards on the
     * sunny upper side glow, those underneath and inside fall into shadow.
     */
    function cardShade(geometry,color,outward,{ambient=.38,height=1}={}){
        const base=new T.Color(color).offsetHSL((random()-.5)*.03,0,(random()-.5)*.06), tint=new T.Color();
        const light=Math.max(0,outward.dot(sun));
        const positions=geometry.attributes.position;
        const colors=new Float32Array(positions.count*3);
        for(let i=0;i<positions.count;i++){
            const lift=.72+.28*Math.min(1,Math.max(0,positions.getY(i)/height));
            tint.copy(base).multiplyScalar((ambient+(1-ambient)*light)*lift*1.15);
            tint.toArray(colors,i*3);
        }
        geometry.setAttribute('color',new T.BufferAttribute(colors,3));
        return geometry;
    }
    /** A crown of leaf cards scattered through overlapping clumps, with a dark core. */
    function crown(clumps,{cards=10,size=1.3,colors,height}){
        const outside=[], inside=[];
        const middle=clumps.reduce((sum,clump)=>sum.add(clump.at),new T.Vector3()).divideScalar(clumps.length);
        clumps.forEach((clump,index)=>{
            const core=new T.IcosahedronGeometry(clump.radius*.72,2);
            place(core,{x:clump.at.x,y:clump.at.y,z:clump.at.z,sy:.7});
            inside.push(shade(core,0x24391b,{ambient:.55,height}));
            for(let i=0;i<8;i++){
                const direction=new T.Vector3(random()*2-1,random()*1.3-.35,random()*2-1).normalize();
                const bundle=direction.clone().multiplyScalar(clump.radius*.48).add(clump.at);
                const ball=new T.IcosahedronGeometry(clump.radius*(.28+random()*.16),2);
                place(ball,{x:bundle.x,y:bundle.y,z:bundle.z,sx:.9+random()*.28,sy:.65+random()*.18,sz:.9+random()*.28});
                inside.push(shade(ball,colors[(index+i)%colors.length],{ambient:.48,spread:.08,height}));
            }
            for(let i=0;i<cards;i++){
                const direction=new T.Vector3(random()*2-1,random()*1.4-.5,random()*2-1).normalize();
                const spot=direction.clone().multiplyScalar(clump.radius*(.45+random()*.5)).add(clump.at);
                spot.y-=clump.radius*.15;
                const card=new T.PlaneGeometry(size*(.8+random()*.5),size*(.8+random()*.5));
                place(card,{x:spot.x,y:spot.y,z:spot.z,rx:random()*Math.PI,ry:random()*Math.PI,rz:random()*Math.PI});
                const outward=spot.clone().sub(middle).add(new T.Vector3(0,.3,0)).normalize();
                outside.push(cardShade(card,colors[(index+i)%colors.length],outward,{height}));
            }
        });
        return [merge(inside),merge(outside)];
    }

    /** A tall sugar palm (ដើមត្នោត): straight grey trunk and a ball of fans. */
    function sugarPalm(){
        const height=10;
        const trunk=shade(place(new T.CylinderGeometry(.19,.27,height,18,8),{y:height/2}),0x4a3d35,{height});
        const fans=[], stalks=[trunk];
        const count=26;
        for(let i=0;i<count;i++){
            const up=1-2*(i+.5)/count, around=i*2.399;
            const tilt=Math.acos(Math.max(-.55,up));
            const direction=new T.Vector3(Math.sin(tilt)*Math.cos(around),Math.cos(tilt),Math.sin(tilt)*Math.sin(around));
            const centre=direction.clone().multiplyScalar(1.15).add(new T.Vector3(0,height+.3,0));
            const leaf=new T.CircleGeometry(1.05,16,0,Math.PI*1.55);
            leaf.rotateZ(-Math.PI*.27);
            leaf.lookAt(direction.clone().add(new T.Vector3(0,.4,0)));
            leaf.translate(centre.x,centre.y,centre.z);
            fans.push(shade(leaf,up<-.2?0x8a6a3b:0x5f7f3c,{ambient:.5,spread:.3,height:height+2}));
            const stalk=new T.CylinderGeometry(.025,.035,1.05,4);
            stalk.rotateX(Math.PI/2);
            stalk.lookAt(direction);
            stalk.translate(...direction.clone().multiplyScalar(.52).add(new T.Vector3(0,height+.3,0)).toArray());
            stalks.push(shade(stalk,0x6d5a3a));
        }
        return {parts:[[merge(stalks),bark],[merge(fans),foliage(fan)]],reach:1.4};
    }

    /** A coconut palm with a leaning trunk and drooping feathered fronds. */
    function coconutPalm(){
        const lean=1.6, height=8;
        const curve=new T.QuadraticBezierCurve3(new T.Vector3(0,0,0),new T.Vector3(lean*.15,height*.55,0),new T.Vector3(lean,height,0));
        const trunk=shade(new T.TubeGeometry(curve,18,.17,10),0x6b5b49,{height});
        const fronds=[], nuts=[trunk];
        for(let i=0;i<13;i++){
            const shape=new T.PlaneGeometry(3.3,.95,10,2);
            const p=shape.attributes.position;
            for(let j=0;j<p.count;j++){
                const x=p.getX(j)+1.65, z=p.getY(j);
                p.setXYZ(j,x,-.12*x*x-.35*Math.abs(z)+.25*x,z);
            }
            shape.computeVertexNormals();
            place(shape,{x:lean,y:height,ry:i*2.399+random()*.3,rz:.15-(i%3)*.12});
            fronds.push(shade(shape,0x6d8f3e,{ambient:.5,spread:.25,height:height+1}));
        }
        for(let i=0;i<4;i++){
            nuts.push(shade(place(new T.SphereGeometry(.16,8,6),{x:lean+Math.cos(i*1.6)*.22,y:height-.25,z:Math.sin(i*1.6)*.22}),0x5c5a2c));
        }
        return {parts:[[merge(nuts),bark],[merge(fronds),foliage(frond)]],reach:2.6};
    }

    /** A spreading broadleaf tree (rain tree or mango) with a leafy crown. */
    function broadleaf(){
        const trunkHeight=3.2;
        const wood=[shade(place(new T.CylinderGeometry(.22,.36,trunkHeight,18,5),{y:trunkHeight/2}),0x3e3128,{height:6})];
        for(const angle of [0,Math.PI*.5,Math.PI,Math.PI*1.5]){
            wood.push(shade(place(new T.CylinderGeometry(.055,.18,.95,7),{
                x:Math.cos(angle)*.42,
                y:.33,
                z:Math.sin(angle)*.42,
                rx:-Math.cos(angle)*.62,
                rz:Math.sin(angle)*.62
            }),0x49372b,{height:2}));
            const root=new T.TubeGeometry(
                new T.QuadraticBezierCurve3(
                    new T.Vector3(Math.cos(angle)*.16,.24,Math.sin(angle)*.16),
                    new T.Vector3(Math.cos(angle)*.48,.12,Math.sin(angle)*.48),
                    new T.Vector3(Math.cos(angle)*.86,-.02,Math.sin(angle)*.86)
                ),8,.06,5,false);
            place(root,{y:.04});
            wood.push(shade(root,0x49372b,{height:2}));
        }
        for(const angle of [0,2.2,4.1]){
            wood.push(shade(place(new T.CylinderGeometry(.09,.16,2.1,6),{x:Math.cos(angle)*.5,y:trunkHeight+.7,z:Math.sin(angle)*.5,rz:Math.cos(angle)*.7,rx:-Math.sin(angle)*.7}),0x3e3128));
        }
        const clumps=[];
        for(let i=0;i<12;i++){
            const angle=i*2.399, distance=i?1.2+random()*1.4:0;
            clumps.push({at:new T.Vector3(Math.cos(angle)*distance,trunkHeight+1.7+random()*1.1-distance*.15,Math.sin(angle)*distance),radius:1.25+random()*.7});
        }
        const [core,cards]=crown(clumps,{cards:18,size:1.35,colors:[0x46752f,0x55843a,0x3b6528,0x618c3c],height:7});
        return {parts:[[merge(wood),bark],[core,leafy],[cards,leafCards]],reach:3};
    }

    /** Low leafy scrub along the verge. */
    function bush(){
        const clumps=[];
        for(let i=0;i<4;i++)clumps.push({at:new T.Vector3((random()-.5)*1.3,.4+random()*.2,(random()-.5)*1.3),radius:.5+random()*.3});
        const [core,cards]=crown(clumps,{cards:7,size:.75,colors:[0x4f7a32,0x5f8a39,0x46702c],height:1.4});
        return {parts:[[core,leafy],[cards,leafCards]],reach:1};
    }

    /** Three crossed cards of grass blades. */
    function tuft(){
        const cards=[];
        for(let i=0;i<3;i++){
            const card=place(new T.PlaneGeometry(.9,.6),{y:.3,ry:i*Math.PI/3});
            cards.push(cardShade(card,[0x6f8f3f,0x7f9a45,0x8c9a4a][i],new T.Vector3(0,1,0),{ambient:.6,height:.6}));
        }
        return {parts:[[merge(cards),grassCards]],reach:.5};
    }

    /** White roadside guide post with a black band and an amber reflector. */
    function guidePost(){
        return {parts:[[merge([
            shade(place(new T.BoxGeometry(.1,1,.1),{y:.5}),0xeceae4,{ambient:.6,height:1}),
            shade(place(new T.BoxGeometry(.105,.16,.105),{y:.78}),0x1d1f24,{ambient:.8}),
            shade(place(new T.BoxGeometry(.03,.12,.07),{x:-.055,y:.78}),0xffa23a,{ambient:1}),
        ]),bark]],reach:.2};
    }

    /** A concrete power pole with a cross-arm and insulators. */
    function pole(){
        const parts=[
            shade(place(new T.CylinderGeometry(.11,.16,9,8),{y:4.5}),0x8d8a86,{height:9}),
            shade(place(new T.BoxGeometry(.12,.12,2.2),{y:8.4}),0x6f6c68),
        ];
        for(const z of [-.9,0,.9])parts.push(shade(place(new T.CylinderGeometry(.05,.06,.22,6),{y:8.58,z}),0xd8dee2));
        return {parts:[[merge(parts),bark]],reach:.3};
    }

    /** A small roadside metal guardrail with posts and two weathered rails. */
    function guardrail(){
        const parts=[];
        for(let x=-1.15;x<=1.15;x+=.575){
            parts.push(shade(place(new T.BoxGeometry(.055,.75,.055),{x,y:.375}),0x7d8586,{ambient:.65,height:1}));
        }
        for(const y of [.34,.62]){
            parts.push(shade(place(new T.BoxGeometry(2.5,.09,.06),{y}),0x9ba2a1,{ambient:.75,height:1}));
        }
        return {parts:[[merge(parts),bark]],reach:.35};
    }

    /** A simple Cambodian roadside house/market, used sparsely for scale. */
    function roadsideHouse(){
        const wall=new T.MeshStandardMaterial({color:0xb9a27f,roughness:.78});
        const timber=new T.MeshStandardMaterial({color:0x6d4f39,roughness:.84});
        const roof=new T.MeshStandardMaterial({color:0x3d4b55,roughness:.58,metalness:.18});
        const window=new T.MeshStandardMaterial({color:0x26394b,roughness:.24,metalness:.12});
        const parts=[
            shade(place(new T.BoxGeometry(4.2,2.1,3.1),{y:1.05}),0xb9a27f,{ambient:.7,height:3}),
            shade(place(new T.BoxGeometry(.18,2.2,3.25),{x:-2.02,y:1.1}),0x745840),
            shade(place(new T.BoxGeometry(.18,2.2,3.25),{x:2.02,y:1.1}),0x745840),
        ];
        for(const x of [-1.25,0,1.25]){
            parts.push(shade(place(new T.BoxGeometry(.1,2.2,.1),{x,y:1.1,z:1.58}),0x745840));
        }
        parts.push(shade(place(new T.BoxGeometry(1.05,1.15,.08),{x:-1.15,y:1,z:1.63}),0x26394b));
        parts.push(shade(place(new T.BoxGeometry(.82,1.85,.08),{x:1.05,y:.92,z:1.63}),0x4a3427));
        const roofShape=new T.BufferGeometry();
        const roofPos=[
            -2.5,2.1,-1.7, 0,3.2,0, 2.5,2.1,-1.7,
            -2.5,2.1,1.7, 0,3.2,0, 2.5,2.1,1.7,
        ];
        roofShape.setAttribute('position',new T.Float32BufferAttribute(roofPos,3));
        roofShape.setIndex([0,1,2,3,4,5]);
        roofShape.computeVertexNormals();
        return {parts:[[merge(parts),wall],[roofShape,roof],[shade(place(new T.BoxGeometry(.08,2.9,.08),{y:1.45,z:1.65,rz:-.14}),0x745840),timber],[shade(place(new T.BoxGeometry(.08,2.9,.08),{y:1.45,z:-1.65,rz:.14}),0x745840),timber]],reach:3};
    }

    /** White kilometre stone with a red cap, as on Cambodian national roads. */
    function milestone(){
        return {parts:[[merge([
            shade(place(new T.BoxGeometry(.32,.55,.16),{y:.27}),0xe9e7e0),
            shade(place(new T.CylinderGeometry(.16,.16,.16,10,1,false,0,Math.PI),{y:.55,rz:Math.PI/2,ry:Math.PI/2}),0xc0392b),
        ]),bark]],reach:.3};
    }

    const kinds=new Map();
    function kind(name,build){
        if(!kinds.has(name)){
            const model=build();
            kinds.set(name,{...model,items:[]});
        }
        return kinds.get(name);
    }
    const limit=radius=>Math.sqrt(Math.max(1,horizon*horizon-radius*radius));
    function plant(name,build,{x,z,scale=1,turn=random()*Math.PI*2}){
        kind(name,build).items.push({x,z,scale,turn});
    }

    // Keep the near roadside clear of trees for an unobstructed view.
    for(let i=0;i<46;i++){
        const side=i%2?1:-1, offset=7.3+random()*1.4;
        plant('bush',bush,{x:(random()*2-1)*limit(offset),z:side*offset,scale:.6+random()*.6});
    }
    // Grass grows thick on the verges and thins out among the trees.
    for(let i=0;i<320;i++){
        const side=i%2?1:-1, offset=6.15+(i%5?random()*3.2:random()*16);
        plant('tuft',tuft,{x:(random()*2-1)*limit(offset),z:side*offset,scale:.6+random()*.9});
    }
    for(const side of [-1,1]){
        const span=limit(6.25)*2;
        for(let i=0;i<14;i++)plant('post',guidePost,{x:-span/2+span*i/14,z:side*6.25,turn:side<0?Math.PI:0});
        const railSpan=limit(7.1)*2;
        for(let i=0;i<12;i++)plant('rail',guardrail,{x:-railSpan/2+railSpan*i/12,z:side*7.05,turn:0,scale:.9});
    }
    const poleSpan=limit(8.2)*2;
    for(let i=0;i<3;i++)plant('pole',pole,{x:-poleSpan/2+poleSpan*i/3,z:8.2,turn:0});
    const houseSpan=limit(18)*2;
    for(let i=0;i<5;i++){
        const side=i%2?1:-1;
        plant('house',roadsideHouse,{x:-houseSpan/2+houseSpan*i/5,z:side*(13+random()*8),turn:side<0?Math.PI:0,scale:.75+random()*(.12)});
    }
    const stoneSpan=limit(6.5)*2;
    for(let i=0;i<4;i++)plant('stone',milestone,{x:-stoneSpan/2+stoneSpan*i/4,z:-6.5,turn:Math.PI/2});

    const meshes=[];
    const matrix=new T.Matrix4(), rotation=new T.Quaternion(), size=new T.Vector3(), spot=new T.Vector3();
    const upright=new T.Vector3(0,1,0);
    for(const model of kinds.values()){
        model.meshes=model.parts.map(([geometry,material])=>{
            const mesh=new T.InstancedMesh(geometry,material,model.items.length);
            mesh.frustumCulled=false;
            group.add(mesh);
            meshes.push(mesh);
            return mesh;
        });
    }
    function update(){
        for(const model of kinds.values()){
            model.items.forEach((item,index)=>{
                spot.set(item.x,ground,roadCurve(item.x)+item.z);
                const tangent=Math.atan2(.04375*Math.cos(item.x*.035)+.00462*Math.cos(item.x*.011+.8),1);
                rotation.setFromAxisAngle(upright,item.turn+tangent);
                size.setScalar(item.scale);
                matrix.compose(spot,rotation,size);
                for(const mesh of model.meshes)mesh.setMatrixAt(index,matrix);
            });
            for(const mesh of model.meshes)mesh.instanceMatrix.needsUpdate=true;
        }
    }
    update();

    // Wires follow the road bend instead of crossing it as a straight line.
    const wire=new T.MeshBasicMaterial({color:0x1a1c22});
    for(const z of [-.9,0,.9]){
        const points=[];
        for(let i=0;i<=80;i++){
            const x=-poleSpan/2+poleSpan*i/80;
            points.push(new T.Vector3(x,ground+8.62,roadCurve(x)+8.2+z));
        }
        const line=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),80,.012,4,false),wire);
        group.add(line);
    }

    return {
        group,
        /** Moves everything towards the back of the coach, wrapping at the horizon. */
        scroll(seconds){
            for(const model of kinds.values()){
                for(const item of model.items){
                    const reach=limit(Math.abs(item.z));
                    item.x-=speed*seconds;
                    if(item.x<-reach)item.x+=reach*2;
                }
            }
            update();
        },
    };
}

/** Small deterministic generator so the roadside looks the same each visit. */
function seeded(seed){
    return ()=>{
        seed=(seed*16807)%2147483647;
        return (seed-1)/2147483646;
    };
}
