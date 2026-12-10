'use strict';
const menu = document.querySelector('#menu');
const nav = document.querySelector('#navigation');
const mobile = window.matchMedia('(max-width: 850px)');
function syncMenu(){menu.hidden=!mobile.matches;nav.hidden=mobile.matches;menu.setAttribute('aria-expanded','false');}
if(menu && nav){syncMenu();mobile.addEventListener('change',syncMenu);menu.addEventListener('click',()=>{nav.hidden=!nav.hidden;menu.setAttribute('aria-expanded',String(!nav.hidden));});nav.addEventListener('click',e=>{if(mobile.matches && e.target.closest('a'))syncMenu();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mobile.matches&&!nav.hidden){syncMenu();menu.focus();}});}
const check=document.querySelector('#checklist');
const suggestions=['Softwarekosten- und Open-Source-Analyse','Persönliche KI-Beratung','Lokale Verarbeitung und Datenschutzkonzept','Prozessautomatisierung','Hardware- und Ressourcenanalyse'];
if(check){check.addEventListener('change',()=>{const selected=[...check.querySelectorAll('input:checked')].map(x=>suggestions[Number(x.value)]);document.querySelector('#recommendation').textContent=selected.length?'Mögliche Ansatzpunkte: '+selected.join(' · '):'Wählen Sie mindestens einen Punkt für eine erste Orientierung.';});}
const form=document.querySelector('#contact');
if(form){const draft=document.querySelector('#draft');const status=document.querySelector('#contact-status');form.addEventListener('submit',e=>{e.preventDefault();draft.value='Guten Tag Mauswerk AI,\n\nich interessiere mich für eine kostenfreie Erstberatung.\nBereich: '+document.querySelector('#topic').value+'\n\nMein Vorhaben:\n'+document.querySelector('#message').value.trim();status.textContent='Anfrage vorbereitet. Es wurde nichts versendet.';});document.querySelector('#copy').addEventListener('click',async()=>{if(!draft.value){status.textContent='Bitte zuerst eine Anfrage vorbereiten.';return;}try{await navigator.clipboard.writeText(draft.value);status.textContent='Text kopiert.';}catch{draft.focus();draft.select();status.textContent='Bitte den markierten Text manuell kopieren.';}});}
