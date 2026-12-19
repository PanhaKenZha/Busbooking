import * as T from 'three';
import {RoundedBoxGeometry} from './three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * What the seat-picking view adds to a cabin: travellers sitting or lying
 * in the places already sold, a glow on the floor under chosen and hovered
 * places, and invisible boxes the pointer is tested against.
 *
 * Every place is dressed inside the group it belongs to (the seated room or
 * one sleeper deck), so it follows that group through every transition.
 */
export function seatDressing({merge, pattern, blanket}){
    const material=(color,roughness)=>new T.MeshStandardMaterial({color,roughness});
    const skins=[0x7a4b2c,0x9c6440,0xb9805a,0xd19a72,0x5e3a22].map(color=>material(color,.62));
    const shirts=[0x2f6d6a,0xb2463b,0xe6dfcf,0x41528f,0x7a5a91,0xd49a3a,0x3b3e47,0x6f8f3e].map(color=>material(color,.88));
    const hairs=[0x15100d,0x2a1c14,0x0d0d10,0x4a3426].map(color=>material(color,.55));
    const trousers=material(0x262a35,.9), shoes=material(0x16171b,.5);
    const ball=new T.SphereGeometry(1,20,14);
    const shapes=new Map();
    function capsule(radius,length){
        const key='c'+radius+'/'+length;
        if(!shapes.has(key))shapes.set(key,new T.CapsuleGeometry(radius,length,6,14));
        return shapes.get(key);
    }
    function rounded(width,height,depth,radius){
        const key=['r',width,height,depth,radius].join('/');
        if(!shapes.has(key))shapes.set(key,new RoundedBoxGeometry(width,height,depth,3,radius));
        return shapes.get(key);
    }
    function add(parts,geometry,surface,[x,y,z],[rx,ry,rz]=[0,0,0],scale=[1,1,1]){
        const part=new T.Mesh(geometry,surface);
        part.position.set(x,y,z);
        part.rotation.set(rx,ry,rz);
        part.scale.set(...scale);
        parts.push(part);
    }

    /**
     * A traveller sitting back in a coach seat, facing the front (-x).
     */
    function sitter(parts,x,z,seed){
        const skin=skins[seed%skins.length], shirt=shirts[seed*3%shirts.length], hair=hairs[seed*5%hairs.length];
        add(parts,rounded(.32,.18,.36,.07),trousers,[x+.04,.77,z]);
        for(const side of [-1,1]){
            add(parts,capsule(.075,.23),trousers,[x-.14,.765,z+side*.095],[0,0,Math.PI/2]);
            add(parts,capsule(.06,.46),trousers,[x-.375,.45,z+side*.1],[0,0,-.086]);
            add(parts,rounded(.24,.09,.11,.035),shoes,[x-.44,.115,z+side*.1]);
            add(parts,capsule(.05,.22),shirt,[x+.055,1.09,z+side*.2],[0,0,-.155]);
            add(parts,capsule(.045,.15),shirt,[x-.085,.875,z+side*.19],[0,0,Math.PI/2+.2]);
            add(parts,ball,skin,[x-.22,.85,z+side*.165],[0,0,0],[.05,.04,.045]);
        }
        add(parts,capsule(.15,.3),shirt,[x+.06,1.05,z],[0,0,-.1],[.78,1,1.25]);
        add(parts,capsule(.045,.05),skin,[x+.085,1.37,z]);
        add(parts,ball,skin,[x+.075,1.48,z],[0,0,0],[.1,.115,.092]);
        add(parts,ball,hair,[x+.1,1.51,z],[0,0,0],[.1,.1,.097]);
    }

    /**
     * A traveller asleep on a berth under its blanket, head on the pillow (+x).
     */
    function sleeper(parts,x,z,seed){
        const skin=skins[seed%skins.length], shirt=shirts[seed*3%shirts.length], hair=hairs[seed*5%hairs.length];
        add(parts,rounded(1.24,.16,.52,.07),blanket,[x-.12,.53,z]);
        add(parts,capsule(.085,.3),blanket,[x+.36,.56,z],[Math.PI/2,0,0]);
        for(const side of [-1,1])add(parts,ball,blanket,[x-.7,.575,z+side*.085],[0,0,0],[.075,.08,.075]);
        add(parts,ball,skin,[x+.58,.57,z],[0,0,0],[.115,.095,.092]);
        add(parts,ball,hair,[x+.62,.545,z],[0,0,0],[.12,.08,.098]);
        add(parts,capsule(.045,.32),shirt,[x+.12,.63,z+.15],[0,0,Math.PI/2]);
        add(parts,ball,skin,[x-.1,.625,z+.15],[0,0,0],[.05,.035,.045]);
    }

    const glowMap=pattern(128,128,(c,w,h)=>{
        const fade=c.createRadialGradient(w/2,h/2,6,w/2,h/2,w/2);
        fade.addColorStop(0,'rgba(255,255,255,1)');
        fade.addColorStop(.55,'rgba(255,255,255,.6)');
        fade.addColorStop(1,'rgba(255,255,255,0)');
        c.fillStyle=fade;
        c.fillRect(0,0,w,h);
    });
    glowMap.wrapS=glowMap.wrapT=T.ClampToEdgeWrapping;
    const glow=color=>new T.MeshBasicMaterial({color,map:glowMap,transparent:true,depthWrite:false});
    const chosenGlow=glow(0xff8a2a), hoverGlow=glow(0x6f9bff);
    const seatGlow=new T.PlaneGeometry(1.05,.85), bedGlow=new T.PlaneGeometry(2.05,.95);
    const seatHit=new T.BoxGeometry(.74,1.5,.52), bedHit=new T.BoxGeometry(1.9,.8,.68);
    const hidden=new T.MeshBasicMaterial();

    let crowd=[], hits=[], glows=new Map(), anchor=()=>null;
    const isBerth=place=>place.level!==undefined;

    return {
        /**
         * Seats travellers in every sold place and rebuilds the hit boxes.
         * Call it whenever the vehicle or its sold places change.
         */
        dress(places,anchorOf){
            for(const part of [...crowd,...hits,...glows.values()])part.removeFromParent();
            crowd.forEach(part=>part.geometry.dispose());
            crowd=[];hits=[];glows=new Map();
            anchor=anchorOf;
            const groups=new Map();
            for(const place of places){
                const group=anchor(place);
                const hit=new T.Mesh(isBerth(place)?bedHit:seatHit,hidden);
                hit.position.set(isBerth(place)?place.x:place.x+.04,isBerth(place)?.6:.8,place.z);
                hit.visible=false;
                hit.userData.place=place;
                group.add(hit);
                hits.push(hit);
                if(!place.button.disabled)continue;
                if(!groups.has(group))groups.set(group,[]);
                (isBerth(place)?sleeper:sitter)(groups.get(group),place.x,place.z,place.id);
            }
            // One draw call per material and group keeps a full coach cheap.
            for(const [group,parts] of groups){
                const bySurface=Map.groupBy(parts,part=>part.material);
                for(const [surface,list] of bySurface){
                    const merged=new T.Mesh(merge(list),surface);
                    group.add(merged);
                    crowd.push(merged);
                }
            }
        },
        /**
         * Lights the floor under chosen places (amber) and the hovered one (blue).
         */
        mark(places,hovered,strength){
            chosenGlow.opacity=hoverGlow.opacity=strength;
            for(const place of places){
                const chosen=place.button.getAttribute('aria-pressed')==='true';
                const hot=place===hovered && !place.button.disabled;
                let light=glows.get(place);
                if(!chosen && !hot){
                    if(light)light.visible=false;
                    continue;
                }
                if(!light){
                    light=new T.Mesh(isBerth(place)?bedGlow:seatGlow,chosenGlow);
                    light.rotation.x=-Math.PI/2;
                    light.position.set(place.x,isBerth(place)?.135:.078,place.z);
                    anchor(place).add(light);
                    glows.set(place,light);
                }
                light.material=chosen?chosenGlow:hoverGlow;
                light.visible=strength>0;
            }
        },
        /**
         * The place under a ray, or null.
         */
        hit(raycaster){
            return raycaster.intersectObjects(hits,false)[0]?.object.userData.place ?? null;
        },
    };
}
