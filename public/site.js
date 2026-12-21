/**
 * Shared by every page: the light and dark mode switch, remembered on this
 * device, and the account drop-down, which closes on a click elsewhere or Escape.
 */
const themeSwitch=document.querySelector('#theme');
if(themeSwitch)themeSwitch.onclick=()=>{
    const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';
    document.documentElement.dataset.theme=theme;
    localStorage.setItem('nhatrip-theme',theme);
};

const closeMenus=except=>{
    for(const menu of document.querySelectorAll('details.account-menu[open]'))if(menu!==except)menu.open=false;
};
document.addEventListener('click',event=>closeMenus(event.target.closest('details.account-menu')));
document.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const open=document.querySelector('details.account-menu[open]');
    if(!open)return;
    open.open=false;
    open.querySelector('summary').focus();
});

/*
 * Sign-in and sign-up forms: show or hide a password, rate a new password's
 * strength, tick the confirmation once it matches, and show the button as busy
 * while the form is sent.
 */
for(const button of document.querySelectorAll('[data-reveal]')){
    button.addEventListener('click',()=>{
        const input=button.parentElement.querySelector('input');
        const showing=input.type==='password';
        input.type=showing?'text':'password';
        button.setAttribute('aria-pressed',String(showing));
        input.focus({preventScroll:true});
    });
}

const passwordScore=value=>{
    if(!value)return 0;
    let score=value.length>=8?1:0;
    if(value.length>=12)score++;
    if(/[a-z]/i.test(value)&&/\d/.test(value))score++;
    if(/[^a-z0-9]/i.test(value)||(/[a-z]/.test(value)&&/[A-Z]/.test(value)))score++;
    return Math.max(score,1);
};
for(const meter of document.querySelectorAll('[data-strength]')){
    const input=meter.closest('form').querySelector('input[name=password]');
    const labels=JSON.parse(meter.dataset.labels);
    const note=meter.querySelector('small');
    const hint=note.textContent;
    input.addEventListener('input',()=>{
        const score=passwordScore(input.value);
        meter.dataset.score=score;
        note.textContent=score?labels[score-1]:hint;
    });
}

for(const confirmation of document.querySelectorAll('input[name=password_confirmation]')){
    const password=confirmation.form.querySelector('input[name=password]');
    const check=()=>confirmation.closest('.field').classList.toggle('match',confirmation.value!==''&&confirmation.value===password.value);
    confirmation.addEventListener('input',check);
    password.addEventListener('input',check);
}

for(const form of document.querySelectorAll('form[data-busy]')){
    form.addEventListener('submit',()=>{
        const button=form.querySelector('[type=submit]');
        button.classList.add('busy');
        button.setAttribute('aria-busy','true');
    });
}
addEventListener('pageshow',()=>{
    for(const button of document.querySelectorAll('.auth-submit.busy')){
        button.classList.remove('busy');
        button.removeAttribute('aria-busy');
    }
});
