/**
 * Trip cards lean gently towards the pointer, so the vehicle render on each
 * card seems to float above it. Only for mouse and pen users who have not
 * asked for reduced motion.
 */
const fine=matchMedia('(hover: hover) and (pointer: fine)');
const calm=matchMedia('(prefers-reduced-motion: reduce)');

document.addEventListener('pointermove',event=>{
    if(!fine.matches || calm.matches)return;
    const card=event.target.closest?.('.ride');
    if(!card)return;
    const box=card.getBoundingClientRect();
    const x=(event.clientX-box.left)/box.width-.5, y=(event.clientY-box.top)/box.height-.5;
    card.style.setProperty('--tilt-x',(-y*4).toFixed(2)+'deg');
    card.style.setProperty('--tilt-y',(x*5).toFixed(2)+'deg');
});
document.addEventListener('pointerout',event=>{
    const card=event.target.closest?.('.ride');
    if(card && !card.contains(event.relatedTarget)){
        card.style.removeProperty('--tilt-x');
        card.style.removeProperty('--tilt-y');
    }
});
