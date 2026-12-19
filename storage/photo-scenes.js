import * as T from 'three';

// Each point is a location in the reference photograph and its estimated
// distance in metres. Reconstruct surfaces in the reference camera's space.
const aspect=1672/936;
function buildScene(image){
    const scene=new T.Scene();
    const positions=[];
    function surface(...points){
        for(let i=1;i<points.length-1;i++){
            for(const [u,v,d] of [points[0],points[i],points[i+1]]){
                positions.push((u-.5)*aspect*d,(.5-v)*d,-d);
            }
        }
    }
    function wall(left,top,right,bottom,depth){
        surface([left,top,depth],[right,top,depth],[right,bottom,depth],[left,bottom,depth]);
    }
    const name=image.dataset.scene;
    const exterior=name==='coach';
    wall(-.2,-.2,1.2,1.2,exterior?90:14);
    if(exterior){
        // Road, long side panel, curved windscreen and front fascia.
        surface([0,.66,40],[1,.66,40],[1,1.2,4],[0,1.2,4]);
        surface([.136,.39,16],[.59,.186,8],[.59,.76,8],[.134,.70,16]);
        surface([.59,.186,8],[.627,.17,7.63],[.627,.78,7.63],[.59,.76,8]);
        surface([.627,.17,7.63],[.788,.207,7.45],[.838,.30,7.5],[.844,.77,7.5],[.627,.78,7.63]);
        for(const [x,y,w,h,z] of [[.519,.706,.046,.091,8.15],[.237,.704,.025,.061,13.2]]){
            for(let i=0;i<24;i++){
                const edge=a=>[x+w*Math.cos(a),y+h*Math.sin(a),z+.12];
                surface([x,y,z],edge(i*Math.PI/12),edge((i+1)*Math.PI/12));
            }
        }
    }else if(name==='aisle'){
        // Parallel bunks with recessed aisle, ceiling and carpet.
        surface([0,0,.95],[1,0,.95],[.535,.48,10],[.465,.48,10]);
        surface([.375,1,.92],[.625,1,.92],[.527,.55,10],[.473,.55,10]);
        for(const mirror of [false,true]){
            const p=(u,v,d)=>[mirror?1-u:u,v,d];
            surface(p(0,0,1.6),p(.378,.14,1.6),p(.378,1,1.6),p(0,1,1.6));
            surface(p(.378,.14,1.55),p(.482,.462,10),p(.482,.56,10),p(.378,1,1.55));
            surface(p(.01,.67,1.55),p(.362,.63,1.55),p(.362,1,.74),p(.01,1,.74));
            surface(p(0,0,.76),p(.068,0,.76),p(.044,.47,.76),p(0,.6,.76));
        }
    }else{
        const single=name==='single';
        // Mattress, headboard, ceiling, window frame and near curtain.
        const split=single?.50:.43;
        wall(0,.04,split,.73,2.25);
        surface([0,0,.86],[1,0,.86],[split,.20,2.18],[0,.24,2.18]);
        surface([0,.63,2.04],[split,.61,2.04],[1,.83,1.02],[1,1,.69],[0,1,.69]);
        surface([split,.62,2.1],[1,.75,1],[1,.86,1],[split,.67,2.1]);
        surface([split,.2,2.1],[1,.05,1],[1,.15,1],[split,.27,2.1]);
        wall(single?.21:.08,.38,split,.635,1.87);
        if(single){
            surface([.074,0,1.2],[.218,0,1.2],[.16,.45,1.2],[.13,.69,1.2],[.07,.5,1.2]);
        }else{
            surface([.81,0,.94],[1,0,.94],[1,1,.94],[.824,1,.94],[.87,.47,.94]);
        }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    const texture=new T.Texture(image);
    texture.colorSpace=T.SRGBColorSpace;
    texture.needsUpdate=true;
    const material=new T.ShaderMaterial({
        uniforms:{picture:{value:texture}},side:T.DoubleSide,
        vertexShader:`
            varying vec3 reference;
            void main(){
                reference=position;
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
            }`,
        fragmentShader:`
            uniform sampler2D picture;
            varying vec3 reference;
            void main(){
                vec2 uv=vec2(.5)+reference.xy/(-reference.z*vec2(1.7863248,1.));
                gl_FragColor=texture2D(picture,uv);
                #include <colorspace_fragment>
            }`
    });
    scene.add(new T.Mesh(geometry,material));
    return scene;
}

export function createPhotoScenes(gallery){
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
    const output=renderer.domElement;
    output.className='scene-photo depth-view';
    output.setAttribute('aria-hidden','true');
    gallery.append(output);
    const camera=new T.PerspectiveCamera();
    const scenes=new Map();
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const pointer=new T.Vector2(), target=new T.Vector2();
    let current,previous,frame,last,start,serial=0;
    const saved=new T.WebGLRenderTarget(1,1);
    const fade=new T.Scene();
    const overlay=new T.MeshBasicMaterial({map:saved.texture,transparent:true,depthTest:false});
    const screen=new T.OrthographicCamera(-1,1,1,-1,0,2);
    screen.position.z=1;
    fade.add(new T.Mesh(new T.PlaneGeometry(2,2),overlay));
    renderer.autoClear=false;

    function draw(name,zoom){
        const exterior=name==='coach';
        const ratio=output.clientWidth/Math.max(1,output.clientHeight);
        const distance=exterior?8:name==='aisle'?2:1.8;
        const horizontal=pointer.x, vertical=pointer.y;
        const crop=Math.min(1,aspect/ratio);
        const widthFraction=Math.min(1,ratio/aspect);
        const aimX=(1-widthFraction)*(horizontal*.41+(name==='double'?-.13:0));
        const aimY=(1-crop)*vertical*.36;
        camera.aspect=ratio;
        camera.fov=T.MathUtils.radToDeg(2*Math.atan(.5*crop*.92/zoom));
        camera.position.set(horizontal*distance*.019,-vertical*distance*.014,0);
        camera.lookAt(0,0,-distance*1.8);
        camera.setViewOffset(ratio,1,ratio*aimX/widthFraction,aimY/crop,ratio,1);
        renderer.clear();
        renderer.render(scenes.get(name),camera);
    }
    function tick(now){
        frame=null;
        const dt=Math.min(80,now-last);
        last=now;
        pointer.lerp(target,reduced.matches?1:1-Math.exp(-dt/95));
        const t=previous && !reduced.matches?T.MathUtils.smoothstep(now-start,0,620):1;
        if(t<1){
            renderer.setRenderTarget(saved);
            draw(previous,1+.06*t);
            renderer.setRenderTarget(null);
        }
        draw(current,1+.045*(1-t));
        if(t<1){
            overlay.opacity=1-t;
            renderer.render(fade,screen);
        }else previous=null;
        if(previous || pointer.distanceToSquared(target)>.00001)frame=requestAnimationFrame(tick);
    }
    function schedule(){
        if(!frame && current){last=performance.now();frame=requestAnimationFrame(tick)}
    }
    function resize(){
        if(!output.clientWidth || !output.clientHeight)return;
        const scale=Math.min(devicePixelRatio,1.5);
        renderer.setSize(Math.round(output.clientWidth*scale),Math.round(output.clientHeight*scale),false);
        saved.setSize(output.width,output.height);
        schedule();
    }
    new ResizeObserver(resize).observe(output);
    async function change(){
        const token=++serial;
        const image=gallery.querySelector('img.visible');
        if(!image)return;
        try{
            await image.decode();
            if(token!==serial)return;
            const name=image.dataset.scene;
            if(!scenes.has(name))scenes.set(name,buildScene(image));
            if(current!==name){
                previous=current;
                current=name;
                start=performance.now();
            }
            resize();
            gallery.classList.add('depth-ready');
        }catch{
            gallery.classList.remove('depth-ready');
        }
    }
    new MutationObserver(change).observe(gallery,{attributes:true,attributeFilter:['data-active']});
    change();
    return (x,y)=>{target.set(x,y);schedule()};
}