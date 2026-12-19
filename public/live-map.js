/**
 * Live map: every NhaTrip vehicle on the road right now, placed along the
 * real road between its two cities by how far through its timetabled
 * journey it is. Positions are estimates from the timetable, not GPS: they
 * refresh every minute and each pin glides along its road in between. The
 * map only loads once it scrolls into view.
 */
import {t} from './i18n.js';

const section=document.querySelector('#live');
const list=document.querySelector('#liveList');
const kinds={sleeper:'#213d84',bus:'#3b5bdb',van:'#ff8a3d'};
const busIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 3h12a3 3 0 0 1 3 3v10a2 2 0 0 1-1 1.7V20a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-1H8v1a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-2.3A2 2 0 0 1 3 16V6a3 3 0 0 1 3-3zm-1 4v5h14V7zm2 7.5a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm10 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z"/></svg>';
let map, roads, cityLayer=null;
const markers=new Map();
/** @type {Map<string,{path:number[][],progress:number,perMs:number,since:number}>} */
const journeys=new Map();
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let onScreen=false, zooming=false;

const escape=text=>String(text).replace(/[&<>"']/g,character=>`&#${character.charCodeAt(0)};`);
const duration=minutes=>[Math.floor(minutes/60)&&t(':hoursម៉ោង',{hours:Math.floor(minutes/60)}),minutes%60&&t(':minutesនាទី',{minutes:minutes%60})].filter(Boolean).join(' ')||t('ជិតដល់');

if(section && window.L){
    const observer=new IntersectionObserver(entries=>{
        onScreen=entries.some(entry=>entry.isIntersecting);
        if(!onScreen || map)return;
        start();
    },{rootMargin:'300px'});
    observer.observe(section);
}

async function start(){
    map=L.map('liveMap',{scrollWheelZoom:false,zoomSnap:.25}).setView([12.35,104.75],7);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
        maxZoom:18,
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    // Scroll the page past the map until someone clicks into it.
    map.on('focus click',()=>map.scrollWheelZoom.enable());
    map.on('blur mouseout',()=>map.scrollWheelZoom.disable());
    // Pins shrink and stop rippling at country scale, where many crowd together.
    const crowded=()=>map.getContainer().classList.toggle('far',map.getZoom()<8.5);
    map.on('zoomend',crowded);
    crowded();
    map.on('zoomstart',()=>zooming=true);
    map.on('zoomend',()=>zooming=false);
    roads=await (await fetch('/assets/nhatrip/roads.json')).json();
    const searched=[section.dataset.from,section.dataset.to];
    for(const [key,points] of Object.entries(roads)){
        const ends=key.split('|');
        const chosen=ends.includes(searched[0]) && ends.includes(searched[1]);
        L.polyline(points,{color:chosen?'#3b5bdb':'#7c87ad',weight:chosen?5:3,opacity:chosen?.9:.45,lineCap:'round'}).addTo(map);
    }
    await refresh();
    setInterval(refresh,60000);
    if(!still)setInterval(glide,250);
}

/** Where a vehicle should be now, running on from its last reported progress. */
function whereNow(code){
    const journey=journeys.get(code);
    return along(journey.path,journey.progress+journey.perMs*(performance.now()-journey.since));
}

/** Move every pin a little further along its road while the map is in view. */
function glide(){
    if(!onScreen || zooming || document.hidden)return;
    for(const [code,marker] of markers){
        const {at,heading}=whereNow(code);
        marker.setLatLng(at);
        marker.getElement()?.firstElementChild?.style.setProperty('--heading',heading+'deg');
    }
}

/** The road from one city to the other, in travelling order. */
function road(from,to){
    if(roads[from+'|'+to])return roads[from+'|'+to];
    return roads[to+'|'+from] ? [...roads[to+'|'+from]].reverse() : null;
}

/**
 * The point a fraction of the way along a road, measuring each stretch on
 * the ground, and the compass heading of travel there.
 */
const stretches=new WeakMap();
function along(points,fraction){
    const flat=([lat,lng])=>[lng*Math.cos(lat*Math.PI/180),lat];
    if(!stretches.has(points))stretches.set(points,points.slice(1).map((point,i)=>Math.hypot(...flat(point).map((value,axis)=>value-flat(points[i])[axis]))));
    const lengths=stretches.get(points);
    let remaining=lengths.reduce((sum,length)=>sum+length,0)*Math.min(1,Math.max(0,fraction));
    for(let i=0;i<lengths.length;i++){
        if(remaining<=lengths[i] || i===lengths.length-1){
            const t=lengths[i]?Math.min(1,remaining/lengths[i]):0, [a,b]=[points[i],points[i+1]];
            const [ax,ay]=flat(a), [bx,by]=flat(b);
            return {at:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],heading:Math.atan2(bx-ax,by-ay)*180/Math.PI};
        }
        remaining-=lengths[i];
    }
    return {at:points[0],heading:0};
}

function pin(vehicle,heading){
    return L.divIcon({className:'vehicle-pin',iconSize:[36,36],iconAnchor:[18,18],
        html:`<span style="--tone:${kinds[vehicle.vehicle]};--heading:${heading}deg"><b></b>${busIcon}</span>`});
}

function card(vehicle){
    return `<div class="live-pop"><b>${escape(vehicle.label)}</b> <code>${escape(vehicle.code)}</code>
        <p>${escape(vehicle.route)}</p>
        <i class="track"><i style="width:${Math.round(vehicle.progress*100)}%"></i></i>
        <small>${escape(t('ចេញ :departs · មកដល់ប្រហែល :arrives · នៅសល់ :left',{departs:vehicle.departs,arrives:vehicle.arrives,left:duration(vehicle.minutesLeft)}))}</small></div>`;
}

async function refresh(){
    let data;
    try{
        data=await (await fetch('/live',{headers:{Accept:'application/json'}})).json();
    }catch{
        return;
    }
    document.querySelector('#liveUpdated').textContent='· '+data.updated;
    if(!cityLayer){
        cityLayer=L.layerGroup(data.cities.map(city=>L.circleMarker(city.at,{radius:5,color:'#fff',weight:2,fillColor:'#0f1a2e',fillOpacity:1})
            .bindTooltip(`${escape(city.name)} <small>${escape(city.other)}</small>`,{permanent:true,direction:'right',className:'city-label',offset:[6,0]}))).addTo(map);
    }
    const seen=new Set();
    const rows=[];
    for(const vehicle of data.vehicles){
        const path=road(vehicle.from,vehicle.to);
        if(!path)continue;
        journeys.set(vehicle.code,{path,progress:vehicle.progress,since:performance.now(),
            perMs:vehicle.minutesLeft>0?(1-vehicle.progress)/(vehicle.minutesLeft*60000):0});
        const {at,heading}=whereNow(vehicle.code);
        seen.add(vehicle.code);
        let marker=markers.get(vehicle.code);
        if(marker){
            marker.setLatLng(at).setPopupContent(card(vehicle));
            marker.getElement()?.firstElementChild?.style.setProperty('--heading',heading+'deg');
        }else{
            marker=L.marker(at,{icon:pin(vehicle,heading),title:vehicle.code,riseOnHover:true}).bindPopup(card(vehicle)).addTo(map);
            markers.set(vehicle.code,marker);
        }
        rows.push({vehicle,marker});
    }
    for(const [code,marker] of markers){
        if(!seen.has(code)){marker.remove();markers.delete(code);journeys.delete(code)}
    }
    rows.sort((a,b)=>a.vehicle.minutesLeft-b.vehicle.minutesLeft);
    list.replaceChildren(...rows.map(({vehicle,marker})=>{
        const item=document.createElement('li');
        const button=document.createElement('button');
        button.type='button';
        button.style.setProperty('--tone',kinds[vehicle.vehicle]);
        button.innerHTML=`<span class="badge">${busIcon}</span>
            <span class="route"><b>${escape(vehicle.route)}</b>
            <small>${escape(vehicle.label)} · ${escape(vehicle.code)} · ${escape(t('មកដល់ :time',{time:vehicle.arrives}))}</small>
            <i class="track"><i style="width:${Math.round(vehicle.progress*100)}%"></i></i></span>
            <em>${duration(vehicle.minutesLeft)}</em>`;
        button.onclick=()=>{
            map.flyTo(marker.getLatLng(),10,{duration:.8});
            marker.openPopup();
            section.querySelector('.live-map').scrollIntoView({behavior:'smooth',block:'nearest'});
        };
        item.append(button);
        return item;
    }));
    if(!rows.length){
        const empty=document.createElement('li');
        empty.className='live-empty';
        empty.textContent=t('មិនមានរថយន្តកំពុងធ្វើដំណើរនៅពេលនេះទេ');
        list.append(empty);
    }
}
