/* Totone v12.0.0 - Curated Studio Modes (Homepage Mode Picker + Header Switcher)
   Lets users choose a focused version of Totone so they are never overwhelmed:
   - All: Every tool, AI studio, color grading, layers, design, FX & ASCII
   - Basic: Essential photo editor (Light, Crop, Draw, Layers, Type)
   - Presets & Film: Lightroom-style Presets, Grade, Light, Palette, Film & Masking
   - FX & Creative: 52 Optical & Creative Filters, ASCII Studio, Retro, Overlays & Borders
   - Design & Print: Layers, Design Studio, Mood Boards, Photo Mosaic, Type & Crop
   - ASCII: Dedicated distraction-free ASCII Studio (Image, Video, Webcam & Canvas) */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const notify=(m,ms=1400)=>{if(typeof showToast==='function')showToast(m,ms)};
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

const MODE_KEY='totone_studio_mode_v1';

const STUDIO_MODES=[
 {
  id:'all',
  name:'All',
  short:'All Tools',
  desc:'Full studio with every feature',
  cats:null,tabs:null,docks:null,
  defaultTab:'tone'
 },
 {
  id:'basic',
  name:'Basic',
  short:'Basic',
  desc:'Light, crop, draw, layers & text',
  cats:['color','edit','layers','design'],
  tabs:['adjust','crop','draw','layers','text'],
  docks:['layers','draw','text','crop','sessions','settings'],
  defaultTab:'adjust'
 },
 {
  id:'presets',
  name:'Presets & Film',
  short:'Presets & Film',
  desc:'Visual presets, grade, film & masks',
  cats:['color','edit'],
  tabs:['tone','grade','adjust','colour','film','masking','glints'],
  docks:['grade','layers','hist','sessions','settings'],
  defaultTab:'grade'
 },
 {
  id:'fx',
  name:'FX & Optical',
  short:'FX & Optical',
  desc:'52 filters, optical lens, retro & ASCII',
  cats:['fx','edit'],
  tabs:['filters','ascii','pixel','lab','glints','borders'],
  docks:['filters','warp','layers','sessions','settings'],
  defaultTab:'filters'
 },
 {
  id:'design',
  name:'Design',
  short:'Design',
  desc:'Boards, photo mosaic, shapes & type',
  cats:['layers','design','edit'],
  tabs:['layers','design','boards','mosaic','text','crop','borders'],
  docks:['layers','design','text','crop','elements','sessions','settings'],
  defaultTab:'design'
 },
 {
  id:'ascii',
  name:'ASCII Studio',
  short:'ASCII',
  desc:'Image, video & webcam ASCII art',
  cats:['fx'],
  tabs:['ascii'],
  docks:['filters','sessions','settings'],
  defaultTab:'ascii',
  launchAscii:true
 }
];

let currentMode='all';
try{
 const saved=localStorage.getItem(MODE_KEY);
 if(saved&&STUDIO_MODES.some(m=>m.id===saved))currentMode=saved;
}catch{}

function getModeDef(id){
 return STUDIO_MODES.find(m=>m.id===id)||STUDIO_MODES[0];
}

function applyStudioMode(modeId,opts={}){
 const def=getModeDef(modeId);
 currentMode=def.id;
 try{localStorage.setItem(MODE_KEY,currentMode)}catch{}
 document.body.dataset.studioMode=currentMode;

 // 1. Filter top-level category tabs
 const catBar=$('cat-tabs'),subBar=document.querySelector('.tabs');
 if(catBar){
  let visCats=0;
  catBar.querySelectorAll('button[data-cat]').forEach(b=>{
   const ok=!def.cats||def.cats.includes(b.dataset.cat);
   b.classList.toggle('mode-hide',!ok);
   if(ok)visCats++;
  });
  catBar.classList.toggle('mode-single-cat',visCats<=1);
 }

 // 2. Filter sub-tabs
 if(subBar){
  subBar.querySelectorAll('button[data-t]').forEach(b=>{
   const ok=!def.tabs||def.tabs.includes(b.dataset.t);
   b.classList.toggle('mode-hide',!ok);
  });
  const activeCatBtn=catBar?.querySelector('button.on');
  const activeCat=activeCatBtn?.dataset.cat;
  if(activeCat){
   let visSubs=0;
   subBar.querySelectorAll('button[data-t]').forEach(b=>{
    const show=b.dataset.cat===activeCat&&!b.classList.contains('mode-hide');
    b.hidden=!show;
    if(show)visSubs++;
   });
   subBar.hidden=visSubs<=1;
  }
 }

 // 3. Filter left tool dock icons
 const dock=$('tool-dock');
 if(dock){
  dock.querySelectorAll('button[data-dock]').forEach(b=>{
   const ok=!def.docks||def.docks.includes(b.dataset.dock);
   b.classList.toggle('mode-hide',!ok);
  });
 }

 // 4. Sync header switcher label & homepage cards
 const lbl=$('hdr-mode-lbl');
 if(lbl)lbl.textContent=def.short;
 $('hdr-mode-btn')?.classList.toggle('is-filtered',def.id!=='all');
 document.querySelectorAll('#home-studio-modes [data-smode]').forEach(b=>{
  b.classList.toggle('on',b.dataset.smode===def.id);
 });

 // 5. Ensure an allowed tab is active for this mode
 const activeTab=typeof tab!=='undefined'?tab:'';
 const activeAllowed=!def.tabs||def.tabs.includes(activeTab);
 if(def.launchAscii&&(opts.fromUser||opts.launch)){
  window._totoneOpenAsciiStudio?.(true);
 }else if(!activeAllowed||opts.switchTab){
  const target=def.defaultTab;
  const tBtn=subBar?.querySelector(`button[data-t="${target}"]`);
  if(tBtn){
   const cat=tBtn.dataset.cat;
   if(cat)catBar?.querySelector(`button[data-cat="${cat}"]`)?.click();
   tBtn.click();
  }
 }

 // Hide ASCII full-stage overlay if leaving ASCII mode
 if(def.id!=='ascii'&&!def.tabs?.includes('ascii')){
  const ascOv=$('asc-stage-overlay');
  if(ascOv&&!ascOv.hidden)ascOv.hidden=true;
 }

 // If user clicks a category in a filtered mode, make sure it lands on an ALLOWED tab inside that category
 if(opts.announce){
  notify(`Mode: ${def.name} - ${def.desc}`,1500);
 }
}

// Intercept category clicks when a filtered mode is active so we always land on an allowed sub-tab!
$('cat-tabs')?.addEventListener('click',e=>{
 const b=e.target.closest('button[data-cat]');if(!b)return;
 const def=getModeDef(currentMode);
 if(!def.tabs)return;
 const cat=b.dataset.cat;
 setTimeout(()=>{
  const curTab=typeof tab!=='undefined'?tab:'';
  if(!def.tabs.includes(curTab)){
   const firstOk=[...document.querySelectorAll(`.tabs button[data-cat="${cat}"]`)].find(x=>def.tabs.includes(x.dataset.t));
   if(firstOk)firstOk.click();
  }
 },15);
});

function renderHeaderModeMenu(){
 const menu=$('hdr-mode-menu');if(!menu)return;
 menu.innerHTML=`
  <div class="smm-head"><strong>Workspace Mode</strong><small>Show only the tools you need</small></div>
  <div class="smm-list">
   ${STUDIO_MODES.map(m=>`
    <button type="button" data-smode="${m.id}" class="${m.id===currentMode?'on':''}">
     <span class="smm-row"><strong>${esc(m.name)}</strong>${m.id===currentMode?'<span class="smm-dot">Active</span>':''}</span>
     <small>${esc(m.desc)}</small>
    </button>
   `).join('')}
  </div>
 `;
 menu.querySelectorAll('[data-smode]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   menu.hidden=true;
   applyStudioMode(btn.dataset.smode,{fromUser:true,switchTab:true,announce:true});
  });
 });
}

function renderHomepageModes(){
 const grid=$('home-studio-modes');if(!grid)return;
 grid.innerHTML=STUDIO_MODES.map(m=>`
  <button type="button" class="hsm-card${m.id===currentMode?' on':''}" data-smode="${m.id}">
   <strong>${esc(m.name)}</strong>
   <small>${esc(m.desc)}</small>
  </button>
 `).join('');
 grid.querySelectorAll('[data-smode]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const id=btn.dataset.smode;
   applyStudioMode(id,{fromUser:true,switchTab:true,announce:true});
  });
 });
}

function initStudioModes(){
 renderHomepageModes();
 $('hdr-mode-btn')?.addEventListener('click',e=>{
  e.stopPropagation();
  const menu=$('hdr-mode-menu');if(!menu)return;
  const willOpen=menu.hidden;
  if(willOpen)renderHeaderModeMenu();
  menu.hidden=!willOpen;
 });
 document.addEventListener('click',e=>{
  const menu=$('hdr-mode-menu');
  if(menu&&!menu.hidden&&!e.target.closest('#hdr-mode-menu')&&!e.target.closest('#hdr-mode-btn'))menu.hidden=true;
 });
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'){const menu=$('hdr-mode-menu');if(menu&&!menu.hidden)menu.hidden=true}
 });
 // Apply saved mode silently on startup (don't hijack homepage into ASCII stage on reload)
 applyStudioMode(currentMode,{fromUser:false,switchTab:false,announce:false});
}

window._totoneSetStudioMode=(id)=>applyStudioMode(id,{fromUser:true,switchTab:true,announce:true});
window._totoneStudioModes=STUDIO_MODES;

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initStudioModes);
else initStudioModes();
})();
