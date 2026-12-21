/**
 * Checkout in three steps: an account (guests sign in or register without
 * losing the places they chose), the traveller's details, then how they pay,
 * with an optional coupon checked by the server.
 * KHQR and the bank apps show a payment QR with a countdown, cards get a
 * live preview with number checks, and cash keeps the seat until boarding.
 *
 * This is the payment interface only: nothing is charged yet. Card details
 * never leave the browser, because their inputs carry no name and so are
 * never posted; a real gateway would take them in its own hosted fields.
 */
import {t} from './i18n.js';

const dialog=document.querySelector('#checkout');
const form=dialog?.querySelector('form');
const part=name=>dialog.querySelector(`[data-part="${name}"]`);
const banks={aba:'ABA Mobile',acleda:'ACLEDA mobile',wing:'Wing Bank'};
const minutesToPay=15;
let total=0, reference='', countdown=null, deadline=0;
let user=window.NhaTrip?.user ?? null, discount=0;
const steps=['account','traveller','payment'];
const due=()=>total-discount;

const riel=amount=>amount.toLocaleString('en-US')+' ៛';
const dollars=amount=>'≈ $'+(amount/(window.NhaTrip?.rielPerDollar ?? 4100)).toFixed(2);
const method=()=>form.querySelector('[name=payment]:checked')?.value ?? 'khqr';

/** Opens the checkout on its first step for a new selection. */
export function openCheckout({amount,code}){
    total=amount;
    reference=code+'-'+amount+'-'+Date.now().toString(36);
    removeCoupon();
    busy(false);
    prefill();
    show(user ? 'traveller' : 'account');
}

/** Every place the amount appears: the summary, the KHQR card and the pay button. */
function paintAmounts(){
    for(const target of dialog.querySelectorAll('[data-amount]'))target.textContent=riel(due());
    for(const target of dialog.querySelectorAll('[data-dollars]'))target.textContent=dollars(due());
    dialog.querySelector('[data-subtotal]').textContent=riel(total);
    dialog.querySelector('[data-grand]').textContent=riel(due());
    dialog.querySelector('[data-discount]').textContent='− '+riel(discount);
    dialog.querySelector('[data-coupon-code]').textContent=couponField.value;
    for(const line of dialog.querySelectorAll('.discount-line'))line.hidden=!discount;
    document.querySelector('#tripTotal').textContent=riel(due());
}

/** A signed-in traveller's own details fill any traveller field still empty. */
function prefill(){
    if(!user)return;
    dialog.querySelector('[data-account-step]').textContent=user.name;
    for(const field of ['name','phone','email']){
        const input=form.querySelector(`[name=${field==='name'?'passenger':field}]`);
        if(input && !input.value && user[field])input.value=user[field];
    }
}

function show(name){
    for(const section of steps)part(section).hidden=section!==name;
    const at=steps.indexOf(name);
    dialog.querySelectorAll('.pay-steps li').forEach((step,i)=>{
        step.classList.toggle('on',i===at);
        step.classList.toggle('done',i<at || (i===0 && !!user));
    });
    if(name==='payment'){
        choose();
        part('payment').querySelector('[name=payment]:checked')?.focus({preventScroll:true});
    }else{
        stopCountdown();
    }
    dialog.querySelector('.form-body').scrollIntoView({block:'nearest'});
}

/** The traveller step must be complete before payment is offered. */
function toPayment(){
    const fields=[...part('traveller').querySelectorAll('input[name]')];
    if(fields.every(field=>field.reportValidity()))show('payment');
}

/** Shows the panel and button wording for the chosen method. */
function choose(){
    const chosen=method();
    const qr=chosen==='khqr' || chosen in banks;
    dialog.querySelector('[data-panel="qr"]').hidden=!qr;
    dialog.querySelector('[data-panel="card"]').hidden=chosen!=='card';
    dialog.querySelector('[data-panel="cash"]').hidden=chosen!=='cash';
    dialog.querySelector('[data-help="khqr"]').hidden=chosen!=='khqr';
    const bankHelp=dialog.querySelector('[data-help="bank"]');
    bankHelp.hidden=!(chosen in banks);
    if(chosen in banks)bankHelp.textContent=t('ចុចប៊ូតុងខាងក្រោម ដើម្បីបើក :bank ហើយបញ្ជាក់ការបង់ប្រាក់ ឬស្កេនកូដនេះពីទូរស័ព្ទផ្សេង។',{bank:banks[chosen]});
    if(qr){
        drawCode();
        startCountdown();
    }else{
        stopCountdown();
    }
    label();
}

function label(){
    const chosen=method();
    dialog.querySelector('[data-pay-label]').textContent=
        chosen==='khqr' ? t('ខ្ញុំបានបង់រួច') :
        chosen in banks ? t('បើក :bank',{bank:banks[chosen]}) :
        chosen==='card' ? t('បង់ :amount',{amount:riel(due())}) :
        t('កក់ ហើយបង់ពេលឡើងរថយន្ត');
}

/**
 * A QR-style code for the payment, drawn from the booking reference. It is
 * a stand-in for the KHQR string a bank's payment API would return, so it
 * does not scan; the layout matches a real one.
 */
function drawCode(){
    let seed=[...reference].reduce((hash,character)=>Math.imul(hash^character.charCodeAt(0),16777619),2166136261)>>>0;
    const random=()=>{
        seed=(seed+0x6d2b79f5)>>>0;
        let mixed=Math.imul(seed^seed>>>15,1|seed);
        mixed^=mixed+Math.imul(mixed^mixed>>>7,61|mixed);
        return ((mixed^mixed>>>14)>>>0)/4294967296;
    };
    const size=29, cells=[];
    const finder=(row,column)=>(row<8&&column<8)||(row<8&&column>=size-8)||(row>=size-8&&column<8);
    const logo=(row,column)=>Math.abs(row-14)<=3 && Math.abs(column-14)<=3;
    for(let row=0;row<size;row++){
        for(let column=0;column<size;column++){
            if(finder(row,column) || logo(row,column))continue;
            const timing=row===6 || column===6;
            if(timing ? (row+column)%2===0 : random()<.5)cells.push(`M${column} ${row}h1v1h-1z`);
        }
    }
    const eye=(x,y)=>`<path d="M${x} ${y}h7v7h-7zM${x+1} ${y+1}v5h5v-5z" fill-rule="evenodd"/><rect x="${x+2}" y="${y+2}" width="3" height="3" rx=".4"/>`;
    dialog.querySelector('.qr').innerHTML=`<svg viewBox="-1 -1 31 31" aria-hidden="true">
        <g fill="#111">${eye(0,0)}${eye(size-7,0)}${eye(0,size-7)}<path d="${cells.join('')}"/></g>
        <circle cx="14.5" cy="14.5" r="3.1" fill="#fff"/><circle cx="14.5" cy="14.5" r="2.5" fill="#e1232e"/>
        <text x="14.5" y="15.9" text-anchor="middle" font-size="3.6" font-weight="700" fill="#fff">៛</text></svg>`;
}

function startCountdown(){
    if(countdown)return;
    deadline=Date.now()+minutesToPay*60000;
    const tick=()=>{
        const left=Math.max(0,deadline-Date.now());
        const clock=dialog.querySelector('[data-countdown]');
        clock.textContent=`${Math.floor(left/60000)}:${String(Math.floor(left/1000)%60).padStart(2,'0')}`;
        clock.classList.toggle('late',left<120000);
        if(!left){
            // An expired code is replaced with a fresh one rather than left dead.
            reference+='+';
            drawCode();
            deadline=Date.now()+minutesToPay*60000;
        }
    };
    tick();
    countdown=setInterval(tick,1000);
}
function stopCountdown(){
    clearInterval(countdown);
    countdown=null;
}

/* ---------- Card ---------- */
const card={
    number:document.querySelector('#cardNumber'),
    expiry:document.querySelector('#cardExpiry'),
    cvc:document.querySelector('#cardCvc'),
    name:document.querySelector('#cardName'),
};
const art=dialog?.querySelector('.card-art');
const digits=value=>value.replace(/\D/g,'');

/** Visa starts with 4; Mastercard with 51–55 or 2221–2720. */
function brandOf(number){
    if(/^4/.test(number))return 'visa';
    if(/^5[1-5]/.test(number) || /^2(22[1-9]|2[3-9]\d|[3-6]\d\d|7[01]\d|720)/.test(number))return 'mastercard';
    return '';
}
/** The Luhn checksum every real card number passes. */
function luhn(number){
    let sum=0;
    [...number].reverse().forEach((character,i)=>{
        let value=Number(character);
        if(i%2){value*=2;if(value>9)value-=9}
        sum+=value;
    });
    return number.length>=13 && sum%10===0;
}

function cardProblem(){
    const number=digits(card.number.value);
    const [month,year]=card.expiry.value.split('/').map(Number);
    const now=new Date(), thisMonth=(now.getFullYear()%100)*12+now.getMonth()+1;
    if(!luhn(number))return [card.number,t('លេខកាតមិនត្រឹមត្រូវ។')];
    if(!brandOf(number))return [card.number,t('យើងទទួលតែកាត Visa និង Mastercard ប៉ុណ្ណោះ។')];
    if(!(month>=1 && month<=12) || !(year>=0) || year*12+month<thisMonth)return [card.expiry,t('កាលបរិច្ឆេទផុតកំណត់មិនត្រឹមត្រូវ។')];
    if(!/^\d{3}$/.test(card.cvc.value))return [card.cvc,t('CVC ត្រូវមាន ៣ ខ្ទង់នៅខាងក្រោយកាត។')];
    if(card.name.value.trim().length<2)return [card.name,t('សូមសរសេរឈ្មោះដូចនៅលើកាត។')];
    return null;
}

function paintCard(){
    const number=digits(card.number.value).slice(0,19);
    art.dataset.brand=brandOf(number);
    const shown=(number+'•'.repeat(Math.max(0,16-number.length))).replace(/(.{4})(?=.)/g,'$1 ');
    art.querySelector('[data-card-number]').textContent=shown;
    art.querySelector('[data-card-name]').textContent=card.name.value.trim().toUpperCase() || t('ឈ្មោះពេញ');
    art.querySelector('[data-card-expiry]').textContent=card.expiry.value || 'MM/YY';
    art.querySelector('[data-card-cvc]').textContent=card.cvc.value.replace(/./g,'•') || '•••';
}

if(form){
    form.querySelector('#toPayment').onclick=toPayment;
    form.querySelector('#backToTraveller').onclick=()=>show('traveller');
    form.querySelectorAll('[name=payment]').forEach(input=>input.addEventListener('change',choose));

    card.number.addEventListener('input',()=>{
        card.number.value=digits(card.number.value).slice(0,19).replace(/(\d{4})(?=\d)/g,'$1 ');
        paintCard();
    });
    card.expiry.addEventListener('input',event=>{
        let value=digits(card.expiry.value).slice(0,4);
        if(value.length===1 && Number(value)>1)value='0'+value;
        card.expiry.value=value.length>2 || (value.length===2 && event.inputType!=='deleteContentBackward') ? value.slice(0,2)+'/'+value.slice(2) : value;
        paintCard();
    });
    card.cvc.addEventListener('input',()=>{
        card.cvc.value=digits(card.cvc.value).slice(0,3);
        paintCard();
    });
    card.name.addEventListener('input',paintCard);
    card.cvc.addEventListener('focus',()=>art.classList.add('flipped'));
    card.cvc.addEventListener('blur',()=>art.classList.remove('flipped'));
    for(const input of Object.values(card))input.addEventListener('input',()=>{
        input.removeAttribute('aria-invalid');
        dialog.querySelector('.card-error').hidden=true;
    });

    form.addEventListener('submit',event=>{
        // Enter on an earlier step moves on instead of booking.
        if(!part('account').hidden){
            event.preventDefault();
            signIn();
            return;
        }
        if(part('payment').hidden){
            event.preventDefault();
            toPayment();
            return;
        }
        const chosen=method();
        if(chosen==='cash')return busy(true,t('កំពុងកក់…'));
        event.preventDefault();
        if(chosen==='card'){
            const problem=cardProblem();
            if(problem){
                const [input,message]=problem;
                const error=dialog.querySelector('.card-error');
                error.textContent=message;
                error.hidden=false;
                input.setAttribute('aria-invalid','true');
                input.focus();
                return;
            }
        }
        // Stand-in for the bank's confirmation before the booking is saved.
        busy(true,chosen==='card' ? t('កំពុងផ្ទៀងផ្ទាត់កាត…') : chosen in banks ? t('កំពុងរង់ចាំការបញ្ជាក់ពី :bank…',{bank:banks[chosen]}) : t('កំពុងពិនិត្យការបង់ប្រាក់…'));
        setTimeout(()=>{
            stopCountdown();
            form.submit();
        },1600);
    });
    dialog.addEventListener('close',()=>{
        stopCountdown();
        busy(false);
    });
}

function busy(on,message=''){
    const button=dialog.querySelector('#payNow');
    button.disabled=on;
    button.classList.toggle('busy',on);
    if(on)dialog.querySelector('[data-pay-label]').textContent=message;
    else label();
}

/* ---------- Account step ---------- */
let accountTab='login';
const accountButton=dialog?.querySelector('#accountGo');
const accountError=dialog?.querySelector('.account-error');

function switchTab(name){
    accountTab=name;
    for(const tab of dialog.querySelectorAll('[data-tab]'))tab.setAttribute('aria-selected',String(tab.dataset.tab===name));
    for(const fields of dialog.querySelectorAll('[data-form]'))fields.hidden=fields.dataset.form!==name;
    accountButton.textContent=(name==='login' ? t('ចូលគណនី') : t('បង្កើតគណនី'))+' →';
    accountError.hidden=true;
    dialog.querySelector(`[data-form="${name}"] input`)?.focus();
}

/** Signs in or registers in the background so the chosen places are kept. */
async function signIn(){
    const fields=dialog.querySelector(`[data-form="${accountTab}"]`);
    const payload=Object.fromEntries([...fields.querySelectorAll('[data-field]')].map(input=>[input.dataset.field,input.value]));
    if(accountTab==='login')payload.remember=true;
    accountButton.disabled=true;
    accountError.hidden=true;
    try{
        const response=await fetch(fields.dataset.action,{
            method:'POST',
            headers:{'Accept':'application/json','Content-Type':'application/json','X-CSRF-TOKEN':form.querySelector('[name=_token]').value},
            body:JSON.stringify(payload),
        });
        const body=await response.json().catch(()=>({}));
        if(!response.ok){
            accountError.textContent=response.status===419 ? t('ទំព័រនេះចាស់ពេក។ សូមផ្ទុកទំព័រឡើងវិញ។')
                : Object.values(body.errors ?? {})[0]?.[0] ?? body.message ?? t('មិនអាចចូលគណនីបានទេ។ សូមព្យាយាមម្ដងទៀត។');
            accountError.hidden=false;
            return;
        }
        user=body.user;
        for(const token of document.querySelectorAll('input[name=_token]'))token.value=body.token;
        prefill();
        show('traveller');
    }catch{
        accountError.textContent=t('មិនអាចភ្ជាប់បានទេ។ សូមពិនិត្យអ៊ីនធឺណិត។');
        accountError.hidden=false;
    }finally{
        accountButton.disabled=false;
    }
}

/* ---------- Coupon ---------- */
const couponInput=dialog?.querySelector('#couponCode');
const couponField=dialog?.querySelector('#couponField');
const couponButton=dialog?.querySelector('#applyCoupon');
const couponResult=dialog?.querySelector('.coupon-result');

function couponMessage(text,good){
    couponResult.textContent=text;
    couponResult.classList.toggle('good',good);
    couponResult.hidden=!text;
}

function removeCoupon(){
    discount=0;
    couponField.value='';
    couponInput.value='';
    couponInput.readOnly=false;
    couponButton.textContent=t('ប្រើ');
    couponMessage('',false);
    paintAmounts();
}

/** Asks the server what the coupon takes off; the booking checks it again. */
async function applyCoupon(){
    if(couponField.value)return removeCoupon();
    const code=couponInput.value.trim();
    if(!code)return couponInput.focus();
    couponButton.disabled=true;
    try{
        const url=new URL(window.NhaTrip.couponUrl,location.href);
        url.search=new URLSearchParams({code,amount:total});
        const response=await fetch(url,{headers:{Accept:'application/json'}});
        const body=await response.json().catch(()=>({}));
        if(!response.ok){
            couponMessage(Object.values(body.errors ?? {})[0]?.[0] ?? body.message ?? t('រកមិនឃើញគូប៉ុងនេះទេ។'),false);
            return;
        }
        discount=body.discount;
        couponField.value=body.code;
        couponInput.value=body.code;
        couponInput.readOnly=true;
        couponButton.textContent=t('ដកចេញ');
        couponMessage(t('គូប៉ុង :code · បញ្ចុះ :offer',{code:body.code,offer:body.offer}),true);
        // A new amount needs a new payment code.
        reference+='~'+discount;
        paintAmounts();
        if(!dialog.querySelector('[data-panel="qr"]').hidden)drawCode();
        label();
    }catch{
        couponMessage(t('មិនអាចភ្ជាប់បានទេ។ សូមពិនិត្យអ៊ីនធឺណិត។'),false);
    }finally{
        couponButton.disabled=false;
    }
}

if(form){
    for(const tab of dialog.querySelectorAll('[data-tab]'))tab.onclick=()=>switchTab(tab.dataset.tab);
    accountButton.onclick=signIn;
    couponButton.onclick=applyCoupon;
    couponInput.addEventListener('keydown',event=>{
        if(event.key!=='Enter')return;
        event.preventDefault();
        applyCoupon();
    });
}
