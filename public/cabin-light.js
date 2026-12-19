import * as T from 'three';

// Contact shading follows the depth of the actual seats, curtains and trim.
// Run only inside the vehicle, leaving the transparent exterior canvas intact.
export function cabinLight(renderer,camera){
    const target=new T.WebGLRenderTarget(1,1,{
        depthTexture:new T.DepthTexture(1,1),
        colorSpace:T.SRGBColorSpace,
        samples:Math.min(renderer.capabilities.maxSamples,2)
    });
    const pass=new T.Scene();
    const screen=new T.OrthographicCamera(-1,1,1,-1,0,1);
    const material=new T.ShaderMaterial({
        depthTest:false,depthWrite:false,
        uniforms:{
            frame:{value:target.texture},
            depths:{value:target.depthTexture},
            clip:{value:new T.Vector2(camera.near,camera.far)},
            aspect:{value:1}
        },
        vertexShader:`
            varying vec2 coord;
            void main(){
                coord=uv;
                gl_Position=vec4(position.xy,0.,1.);
            }`,
        fragmentShader:`
            varying vec2 coord;
            uniform sampler2D frame,depths;
            uniform vec2 clip;
            uniform float aspect;
            float distanceAt(vec2 uv){
                float z=texture2D(depths,uv).r;
                return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
            }
            void main(){
                vec4 base=texture2D(frame,coord);
                float d=distanceAt(coord);
                float shade=0.;
                vec3 halo=vec3(0.);
                for(int i=0;i<8;i++){
                    float angle=float(i)*2.4;
                    vec2 axis=vec2(cos(angle)/aspect,sin(angle));
                    vec2 offset=axis*(.004+.005*float(i))/max(.85,d);
                    // Opposed samples cancel the slope of a flat panel.
                    vec2 delta=d-vec2(distanceAt(coord+offset),distanceAt(coord-offset));
                    vec2 horizon=clamp(delta/(.018+.009*float(i)),-1.,1.);
                    horizon*=1.-smoothstep(vec2(.095),vec2(.35),abs(delta));
                    shade+=max(0.,horizon.x+horizon.y-.05);
                    vec3 nearby=texture2D(frame,coord+axis*(.002+.0025*float(i))).rgb;
                    halo+=nearby*smoothstep(.64,.95,nearby.r)*smoothstep(.38,.78,nearby.g);
                }
                vec3 color=base.rgb*exp(-.105*shade)+halo*.022;
                gl_FragColor=vec4(color,base.a);
                #include <colorspace_fragment>
            }`
    });
    pass.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
    return scene=>{
        target.setSize(renderer.domElement.width,renderer.domElement.height);
        material.uniforms.aspect.value=camera.aspect;
        renderer.setRenderTarget(target);
        renderer.render(scene,camera);
        renderer.setRenderTarget(null);
        renderer.render(pass,screen);
    };
}
