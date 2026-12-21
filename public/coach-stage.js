import * as T from 'three';
import {exteriorDetails} from './exterior.js';
import {RoundedBoxGeometry} from './three/examples/jsm/geometries/RoundedBoxGeometry.js';

export function createCoachStage(canvas, start, brand) {
    const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true});
    const scene = new T.Scene();
    scene.fog=new T.Fog(0x7b8498,28,112);
    const camera = new T.PerspectiveCamera(36,1,.025,150);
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

    const details=exteriorDetails({mesh,box,disk,merge,pattern,text,ink,chrome});
    // Sleeper body in clear-coated metallic midnight blue, with the raised
    // front roof over its upper deck.
    details.coachBody(shell,{brand});
    return {renderer,scene,camera,shell,sky,sun,rim,shadow,mesh,box,disk,text,ink,glass,chrome,decal,pattern,drape,merge,details};
}
