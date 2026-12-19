import * as T from 'three';

// The same row and column indices drive the seat picker and eye positions.
export function seatedVehicle(type, tools){
    const {details,box,disk,mesh,text,ink,glass,chrome,timber,glow,merge,shadeBelow,leather,grain,weave}=tools;
    const van=type==='van';
    const length=van?7.3:14, half=length/2, side=van?1.16:1.5;
    const base=van?.55:1.03, height=van?2.72:3.56;
    const paint=van?0x354679:0x193974, brass=0xeab568;
    const lacquer=new T.MeshPhysicalMaterial({color:paint,metalness:.48,roughness:.24,clearcoat:1,clearcoatRoughness:.09});
    const glazing=new T.MeshPhysicalMaterial({color:0x192842,metalness:.68,roughness:.08,clearcoat:1,envMapIntensity:2.2});
    const exterior=new T.Group(), room=new T.Group();
    const front=van?-.44:0;
    const bodyLength=length+(van?-.88:0);
    const cabinCenter=-front;
    const nose=-half;
    const line=van?1.27:1.76;
    const arch=van?.48:.7;
    box(exterior,lacquer,cabinCenter,(line+.26)/2,0,bodyLength,line-.26,side*2,.17);
    box(exterior,glazing,cabinCenter,(height+line)/2,0,bodyLength-.02,height-line,side*2-.035,.21);
    box(exterior,lacquer,cabinCenter,height-.08,0,bodyLength-.09,.21,side*2-.06,.1);
    box(exterior,lacquer,cabinCenter,line,0,bodyLength,.12,side*2,.06);
    details.windshield(exterior,van?nose+.605:nose-.135,van?1.933:2.16,van?2.08:2.88,van?1.272:2.23,van?.48:.095);
    if(van){
        box(exterior,lacquer,nose+.64,.84,0,1.3,1.05,2.27,.22);
        box(exterior,lacquer,nose+.63,1.28,0,1.18,.15,2.21,.07).rotation.z=.15;
        box(exterior,glazing,nose+.83,1.93,0,.22,1.41,2.12,.1).rotation.z=-.32;
        box(exterior,ink,nose+.08,.52,0,.19,.23,2.14,.09);
        box(exterior,ink,nose+.01,.91,0,.08,.55,1.22,.04);
        for(let j=0;j<5;j++) box(exterior,chrome,nose-.04,.71+j*.095,0,.02,.023,1.09);
        disk(exterior,chrome,nose-.07,.93,0,.14,.04).rotation.z=Math.PI/2;
        disk(exterior,ink,nose-.1,.93,0,.11,.04).rotation.z=Math.PI/2;
        text(exterior,'NhaTrip',nose+.749,2.33,0,1.85,.25,-Math.PI/2);
    }else{
        box(exterior,glazing,nose,2,0,.05,2.21,2.83,.02);
        text(exterior,'NhaTrip',nose-.102,2.91,0,2.4,.36,-Math.PI/2);
        box(exterior,ink,nose,.63,0,.1,.27,2,.04);
    }
    for(const sign of [-1,1]){
        function panel(c,x,y,z,w,h,d,r=0){return box(exterior,c,x,y,z*sign,w,h,d,r)}
        panel(brass,cabinCenter,line+.07,side,bodyLength-.3,.035,.024);
        panel(ink,cabinCenter,.36,side,bodyLength-.35,.09,.03);
        panel(brass,cabinCenter,height-.22,side-.015,bodyLength-.42,.035,.035);
        const count=van?4:8;
        for(let i=0;i<count;i++){
            const x=half-.32-(bodyLength-.64)/count*i;
            panel(ink,x,(line+height)/2,side,.085,height-line-.38,.04);
            panel(0x295061,x-(bodyLength-.64)/count/2,height-.35,side-.012,(bodyLength-.64)/count-.12,.11,.014);
        }
        if(van){
            panel(0x222c4d,-1.35,.87,side,.022,.8,.022);
            panel(chrome,-1.61,1.14,side,.23,.055,.044);
            panel(ink,nose+.85,1.93,1.095,.09,1.42,.07).rotation.z=-.32;
            panel(lacquer,nose+.65,1.59,1.06,.42,.54,.075,.035).rotation.z=-.31;
        }
        const mirrorX=nose+(van?.91:.18);
        panel(ink,mirrorX,line+.29,side+.1,.12,.09,.36);
        panel(ink,mirrorX,line+.42,side+.24,.2,.35,.16,.065);
        details.lamps(exterior,nose-.034,van?.986:1.025,side-.315,sign);
        if(!van){
            for(const x of [-3.44,-1.17,1.1,3.37])panel(ink,x,.75,side+.015,.015,.76,.014);
            for(const x of [-2.3,0,2.3])panel(details.alloy,x,.72,side+.024,.24,.024,.014);
            for(let j=0;j<7;j++)panel(ink,5.98,.544+j*.084,side+.021,1.32,.035,.015);
            for(const x of [nose+.29,nose+1.56])panel(ink,x,1.79,side+.028,.038,2.88,.04);
        }else{
            panel(ink,.37,.835,side+.012,.022,.92,.018);
            panel(details.alloy,.62,1.16,side+.026,.226,.042,.03,.013);
            panel(ink,.96,.439,side+.012,2.42,.045,.015);
        }
        panel(0xdd4024,half-.08,1.12,side-.12,.17,.68,.19,.05);
        text(exterior,'NhaTrip',.28,van?.89:1.1,(side+.022)*sign,van?2.68:4.4,van?.46:.76,sign>0?0:Math.PI);
        for(const x of [nose+(van?1.22:2.5),half-(van?1.3:2.92)]){
            details.wheel(exterior,x,arch,side,sign);
        }
    }

    box(exterior,glazing,half,van?1.95:2.63,0,.055,van?.88:1.07,2*side-.32,.027);
    text(exterior,'NhaTrip',half+.04,van?1.887:2.61,0,1.77,.3,Math.PI/2);
    box(exterior,ink,half,.388,0,.12,.145,2*side-.14,.06);
    box(exterior,brass,half+.032,van?1.39:1.89,0,.026,.027,2*side-.39);
    for(let j=0;j<5;j++)box(exterior,ink,half+.026,.77+.077*j,0,.039,.032,1.55);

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
