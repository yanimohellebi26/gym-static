import {lang,languageSwitch,setLanguage} from './i18n.js';
document.documentElement.lang=lang;
document.title=lang==='en'?'SÉRIE. — Your data':'SÉRIE. — Tes données';
document.querySelectorAll('article[lang]').forEach(el=>{el.hidden=el.lang!==lang;});
const holder=document.querySelector('[data-language-switch]');
holder.innerHTML=languageSwitch();
holder.addEventListener('click',event=>{const button=event.target.closest('[data-language]');if(button)setLanguage(button.dataset.language);});
