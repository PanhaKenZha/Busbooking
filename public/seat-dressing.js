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
    // Fabric catches a soft sheen at grazing angles; skin stays satin.
    const cloth=color=>new T.MeshPhysicalMaterial({color,roughness:.86,sheen:1,sheenRoughness:.7,sheenColor:new T.Color(color).lerp(new T.Color(0xffffff),.45)});
    const skins=[0x7a4b2c,0x9c6440,0xb9805a,0xd19a72,0x5e3a22].map(color=>new T.MeshPhysicalMaterial({color,roughness:.52,sheen:.35,sheenColor:0xffc9a8}));
    // Men and women are told apart at a glance by hair and clothing.
    const wardrobe={
        male:[0x2f6d6a,0x41528f,0x3b3e47,0x6f8f3e,0xb2463b,0xe6dfcf].map(cloth),
        female:[0xc2577a,0xe3a6b8,0x8e5aa8,0xe0c27a,0x4f8f9a,0xf3e7dc].map(cloth),
    };
    const uniform=cloth(0xf1f2ee), epaulette=material(0x1f2b52,.6);
    const hairs=[0x15100d,0x2a1c14,0x0d0d10,0x4a3426].map(color=>new T.MeshPhysicalMaterial({color,roughness:.42,sheen:.6,sheenColor:0x6b5a4a}));
    const legwear=[0x262a35,0x34496e,0x7d6f55,0x1b1c20].map(cloth);
    const shoes=material(0x16171b,.5), sneaker=material(0xeeeeea,.6), sole=material(0xd9d6cf,.7);
    const eye=material(0x120d0b,.2), phone=material(0x111318,.3);
    const screen=new T.MeshBasicMaterial({color:0xa9cbff}), glassFace=new T.PlaneGeometry(.13,.06).rotateX(-Math.PI/2);
    const ball=new T.SphereGeometry(1,20,14);
    // A torso turned on a lathe: waist, chest, broad shoulders, then the neck.
    const torso=new T.LatheGeometry([[0,0],[.13,0],[.145,.08],[.16,.2],[.172,.32],[.168,.4],[.13,.465],[.065,.5],[0,.505]]
        .map(([r,h])=>new T.Vector2(r,h)),22);
    const collar=new T.TorusGeometry(.062,.016,8,20);
    /**
     * A head sculpted from a sphere, facing -x: tapered jaw, lower face set
     * back under the nose, fuller back of the skull. Hair is the same form
     * slightly inflated, sinking smoothly into the scalp below its hairline.
     */
    function sculpt(inflate=1,hairline=null){
        const form=new T.SphereGeometry(1,32,24), p=form.attributes.position;
        for(let i=0;i<p.count;i++){
            const x=p.getX(i), y=p.getY(i), z=p.getZ(i), low=Math.max(0,-y);
            let depth=x*.098*(1-.2*low*low)*(x<0?1-.14*low:1);
            if(x>0 && y>-.2)depth*=1.05;
            let grow=inflate;
            if(hairline){
                const edge=hairline(x), t=Math.min(1,Math.max(0,(y-edge+.12)/.16));
                grow=.95+(inflate-.95)*t*t*(3-2*t);
            }
            p.setXYZ(i,depth*grow,y*.115*grow,z*.088*(1-.3*low*low)*grow);
        }
        form.computeVertexNormals();
        return form;
    }
    const face=sculpt();
    const crop=sculpt(1.07,x=>.05-.45*x), long=sculpt(1.09,x=>-.05-.55*x);
    const shapes=new Map();
    function capsule(radius,length){
        const key='c'+radius+'/'+length.toFixed(3);
        if(!shapes.has(key))shapes.set(key,new T.CapsuleGeometry(radius,length,6,14));
        return shapes.get(key);
    }
    const along=new T.Vector3(), upward=new T.Vector3(0,1,0), turn=new T.Quaternion(), angles=new T.Euler();
    /** A limb as a capsule running from one joint to the next. */
    function limb(parts,radius,from,to,surface){
        along.set(to[0]-from[0],to[1]-from[1],to[2]-from[2]);
        const length=along.length();
        turn.setFromUnitVectors(upward,along.normalize());
        angles.setFromQuaternion(turn);
        add(parts,capsule(radius,Math.max(.01,length)),surface,
            [(from[0]+to[0])/2,(from[1]+to[1])/2,(from[2]+to[2])/2],[angles.x,angles.y,angles.z]);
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

    function look(seed,gender){
        const female=gender ? gender==='female' : seed%2===1;
        const shirts=wardrobe[female?'female':'male'];
        return {female,skin:skins[seed%skins.length],shirt:shirts[seed*3%shirts.length],hair:hairs[seed*5%hairs.length],
            legs:legwear[seed*7%legwear.length],sneakers:seed%3===0,shortSleeves:seed%4<2,
            onPhone:seed%3===1,bun:female && seed%4===3};
    }

    /** Face, ears and hair, for a head centred at (x,y,z) looking towards -x. */
    function head(parts,x,y,z,{skin,hair,female,bun}){
        add(parts,face,skin,[x,y,z]);
        add(parts,ball,skin,[x-.096,y-.012,z],[0,0,-.25],[.02,.028,.016]);
        for(const side of [-1,1]){
            add(parts,ball,skin,[x+.008,y-.008,z+side*.088],[0,0,0],[.02,.03,.012]);
            add(parts,ball,eye,[x-.086,y+.018,z+side*.034],[0,0,0],[.008,.011,.013]);
            add(parts,rounded(.012,.008,.036,.004),hair,[x-.088,y+.045,z+side*.036]);
        }
        add(parts,female?long:crop,hair,[x,y,z]);
        if(female){
            // Long hair falls behind the neck onto the shoulders, or is tied up.
            if(bun)add(parts,ball,hair,[x+.1,y+.05,z],[0,0,0],[.055,.055,.055]);
            else add(parts,capsule(.075,.2),hair,[x+.072,y-.13,z],[0,0,-.12],[.78,1,1.32]);
        }
    }

    /**
     * A traveller sitting back in a coach seat, facing the front (-x): some
     * rest their hands on their knees, some look down at a phone. The driver
     * sits a little lower in a uniform with both hands on the wheel.
     */
    function sitter(parts,x,z,seed,{gender=null,drop=0,driver=false}={}){
        const style=look(seed,gender);
        const {skin,legs,female}=style;
        const shirt=driver?uniform:style.shirt;
        const phoning=style.onPhone && !driver;
        const y=height=>height+drop;
        add(parts,rounded(.32,.18,.36,.07),legs,[x+.04,y(.77),z]);
        for(const side of [-1,1]){
            const knee=[x-.33,y(.75),z+side*.1], ankle=[x-.39,y(.16),z+side*.1];
            limb(parts,.078,[x+.02,y(.77),z+side*.095],knee,legs);
            limb(parts,.06,knee,ankle,legs);
            if(style.sneakers && !driver){
                add(parts,rounded(.25,.085,.112,.04),sneaker,[x-.44,y(.12),z+side*.1]);
                add(parts,rounded(.265,.028,.12,.012),sole,[x-.44,y(.075),z+side*.1]);
            }else add(parts,rounded(.25,.09,.11,.04),shoes,[x-.44,y(.115),z+side*.1]);
            const shoulder=[x+.08,y(1.24),z+side*(female?.155:.172)];
            const elbow=driver?[x-.04,y(1.04),z+side*.2]:[x+.01,y(.96),z+side*.2];
            const hand=driver?[x-.3,y(.97),z+side*.15]:phoning?[x-.17,y(.94),z+side*.055]:[x-.2,y(.86),z+side*.165];
            add(parts,ball,shirt,shoulder,[0,0,0],[.062,.062,.062]);
            limb(parts,.05,shoulder,elbow,shirt);
            limb(parts,.042,elbow,hand,style.shortSleeves && !driver?skin:shirt);
            add(parts,ball,skin,hand,[0,0,0],[.05,.032,.042]);
            if(driver)add(parts,rounded(.03,.012,.07,.004),epaulette,[shoulder[0],shoulder[1]+.055,shoulder[2]]);
        }
        add(parts,torso,shirt,[x+.035,y(.8),z],[0,0,-.1],[.74,1,female?1.02:1.15]);
        add(parts,collar,driver?uniform:shirt,[x+.08,y(1.3),z],[Math.PI/2,0,0],[1,1.15,1]);
        add(parts,capsule(.045,.06),skin,[x+.085,y(1.36),z]);
        // Travellers on their phone tip their heads down towards the screen.
        const nod=phoning?.035:0;
        head(parts,x+.075-nod,y(1.48)-nod*.6,z,style);
        if(phoning){
            add(parts,rounded(.15,.012,.074,.008),phone,[x-.175,y(.97),z],[0,0,-.75]);
            add(parts,glassFace,screen,[x-.17,y(.976),z],[0,0,-.75]);
        }
    }

    /**
     * A traveller asleep on a berth under its blanket, head on the pillow (+x).
     */
    function sleeper(parts,x,z,seed,gender){
        const {skin,shirt,hair,female}=look(seed,gender);
        add(parts,rounded(1.24,.16,.52,.07),blanket,[x-.12,.53,z]);
        add(parts,capsule(.085,.3),blanket,[x+.36,.56,z],[Math.PI/2,0,0]);
        for(const side of [-1,1])add(parts,ball,blanket,[x-.7,.575,z+side*.085],[0,0,0],[.075,.08,.075]);
        // Face up on the pillow: nose and ears, hair spread behind the head.
        add(parts,ball,skin,[x+.58,.57,z],[0,0,0],[.115,.095,.088]);
        add(parts,ball,skin,[x+.5,.555,z],[0,0,0],[.06,.07,.068]);
        add(parts,ball,skin,[x+.56,.67,z],[0,0,0],[.03,.02,.017]);
        for(const side of [-1,1])add(parts,ball,skin,[x+.6,.575,z+side*.086],[0,0,0],[.032,.024,.013]);
        add(parts,ball,hair,[x+.63,.55,z],[0,0,0],[.12,.085,.1]);
        limb(parts,.045,[x+.3,.63,z+.15],[x-.04,.63,z+.15],shirt);
        add(parts,ball,skin,[x-.1,.625,z+.15],[0,0,0],[.05,.035,.045]);
        // Long hair spreads across the pillow.
        if(female)add(parts,ball,hair,[x+.72,.6,z],[0,0,0],[.13,.05,.15]);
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
    const seatHit=new T.BoxGeometry(.74,1.5,.52), bedHit=new T.BoxGeometry(1.9,.8,.68), roomHit=new T.BoxGeometry(.8,2,.95);
    const hidden=new T.MeshBasicMaterial();

    let crowd=[], hits=[], glows=new Map(), anchor=()=>null;
    const isBerth=place=>place.level!==undefined;

    return {
        /**
         * Seats travellers in every sold place, the driver at the wheel, and
         * rebuilds the hit boxes (including the restroom's, when there is one).
         * Call it whenever the vehicle or its sold places change.
         */
        dress(places,anchorOf,{driver=null,restroom=null}={}){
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
                if(isBerth(place))sleeper(groups.get(group),place.x,place.z,place.id,place.gender);
                else sitter(groups.get(group),place.x,place.z,place.id,{gender:place.gender});
            }
            if(driver){
                if(!groups.has(driver.group))groups.set(driver.group,[]);
                sitter(groups.get(driver.group),driver.x,driver.z,4,{gender:'male',drop:driver.drop,driver:true});
            }
            if(restroom){
                const hit=new T.Mesh(roomHit,hidden);
                hit.position.set(7.17,1,.36);
                hit.visible=false;
                hit.userData.place=restroom.place;
                restroom.group.add(hit);
                hits.push(hit);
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
