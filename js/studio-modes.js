/* Totone v12.4.0 - Curated Icon-Guided Workspace Modes
   8 focused workspaces so every user gets the exact toolset they want with zero overwhelm:
   All Studio, Basic Editor, Presets & Film, AI & Cutout, FX & Optical, Design & Print, ASCII Studio, Video Frames */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const notify=(m,ms=1400)=>{if(typeof showToast==='function')showToast(m,ms)};
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

const MODE_KEY='totone_studio_mode_v1';

const STUDIO_MODES=[
 {
  id:'all',
  name:'All Studio',
  short:'All Studio',
  desc:'Full photo, RAW, AI, grading, design & ASCII suite',
  tools:'Every tool enabled',
  ico:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  cats:null,tabs:null,docks:null,
  defaultTab:'tone'
 },
 {
  id:'photo',
  name:'Photo & RAW',
  short:'Photo & RAW',
  desc:'Dedicated darkroom for Camera RAW, Lightroom grading & Polaroid film',
  tools:'RAW Develop, Presets, Grade, Film & Polaroid, Crop, Masks',
  ico:'<path d="M4 7h3l2-2h6l2 2h3a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 4 7z"/><circle cx="12" cy="13.5" r="3.5"/>',
  cats:['color','edit'],
  tabs:['raw','tone','grade','adjust','film','crop','masking','glints'],
  docks:['grade','crop','hist','sessions','settings'],
  defaultTab:'raw'
 },
 {
  id:'basic',
  name:'Basic Editor',
  short:'Basic',
  desc:'Clean everyday editing without the clutter',
  tools:'Light, Crop, Draw, Layers, Type',
  ico:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  cats:['color','edit','layers','design'],
  tabs:['adjust','crop','draw','layers','text'],
  docks:['layers','draw','text','crop','sessions','settings'],
  defaultTab:'adjust'
 },
 {
  id:'presets',
  name:'Presets & Film',
  short:'Presets & Film',
  desc:'Lightroom-style looks, film stocks & masks',
  tools:'Presets, Grade, Film, Masks',
  ico:'<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16" opacity=".55"/>',
  cats:['color','edit'],
  tabs:['tone','grade','adjust','colour','film','masking','glints'],
  docks:['grade','layers','hist','sessions','settings'],
  defaultTab:'grade'
 },
 {
  id:'ai',
  name:'AI & Cutout',
  short:'AI & Cutout',
  desc:'Remove backgrounds, upscale & smart retouch',
  tools:'Remove BG, Upscale, Bokeh, Layers',
  ico:'<path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M19 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  cats:['ai','layers','edit'],
  tabs:['ai','layers','select','masking','crop'],
  docks:['rmbg','layers','select','eraser','upscale','sessions','settings'],
  defaultTab:'ai'
 },
 {
  id:'fx',
  name:'FX & Optical',
  short:'FX & Optical',
  desc:'52 lens, glow, retro & creative effects',
  tools:'52 Filters, Fisheye, Retro, Overlays',
  ico:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2"/>',
  cats:['fx','edit'],
  tabs:['filters','ascii','pixel','lab','glints','borders'],
  docks:['filters','warp','layers','sessions','settings'],
  defaultTab:'filters'
 },
 {
  id:'design',
  name:'Design & Print',
  short:'Design',
  desc:'Boards, photo mosaic, shapes & exact print',
  tools:'Boards, Mosaic, Shapes, Type, Layers',
  ico:'<rect x="3" y="3" width="7.5" height="10" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="6.5" rx="1.5"/><rect x="13.5" y="12.5" width="7.5" height="8.5" rx="1.5"/><rect x="3" y="16" width="7.5" height="5" rx="1.5"/>',
  cats:['layers','design','edit'],
  tabs:['layers','design','boards','mosaic','text','crop','borders'],
  docks:['layers','design','text','crop','elements','sessions','settings'],
  defaultTab:'design'
 },
 {
  id:'ascii',
  name:'ASCII Studio',
  short:'ASCII',
  desc:'Live image, video & webcam ASCII art',
  tools:'14 Sets, Braille, SVG, TXT, Video',
  ico:'<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 10l2.5 2L7 14M12 14h5"/>',
  cats:['fx'],
  tabs:['ascii'],
  docks:['filters','sessions','settings'],
  defaultTab:'ascii',
  launchAscii:true
 },
 {
  id:'video',
  name:'Video Frames',
  short:'Video',
  desc:'Scrub clips frame-by-frame & contact sheets',
  tools:'MP4/WebM, Step Frame, Contact Sheet',
  ico:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5l5 2.5-5 2.5z" fill="currentColor" stroke="none"/>',
  cats:['video','color','edit'],
  tabs:['video','grade','adjust','crop'],
  docks:['grade','crop','sessions','settings'],
  defaultTab:'video'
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

 // 2. Filter sub-tabs & auto-hide redundant 1-tab bar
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

 // 4. Sync header switcher, homepage cards & sidebar mode banner
 const lbl=$('hdr-mode-lbl');
 if(lbl)lbl.textContent=def.short;
 $('hdr-mode-btn')?.classList.toggle('is-filtered',def.id!=='all');
 document.querySelectorAll('#home-studio-modes [data-smode]').forEach(b=>{
  b.classList.toggle('on',b.dataset.smode===def.id);
  b.setAttribute('aria-pressed',String(b.dataset.smode===def.id));
 });
 const hint=$('home-modes-active');
 if(hint){
  hint.textContent=def.id==='all'?'Pick a focused mode or use every tool':'Active: '+def.name+' ('+def.tools+')';
 }
 const resetBtn=$('home-modes-reset');
 if(resetBtn)resetBtn.hidden=def.id==='all';

 const banner=$('aside-mode-banner'),bLbl=$('aside-mode-name');
 if(banner&&bLbl){
  banner.hidden=def.id==='all';
  bLbl.textContent=def.name;
 }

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

 if(opts.announce){
  notify(`Mode: ${def.name}`,1400);
 }
}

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
  <div class="smm-head">
   <div><strong>Workspace Modes</strong><small>Switch anytime with Alt+1 to Alt+9</small></div>
   ${currentMode!=='all'?'<button type="button" class="smm-all-btn" data-smode="all">Reset to All</button>':''}
  </div>
  <div class="smm-grid">
   ${STUDIO_MODES.map((m,idx)=>`
    <button type="button" data-smode="${m.id}" class="${m.id===currentMode?'on':''}">
     <span class="smm-top">
      <span class="smm-ic"><svg viewBox="0 0 24 24" aria-hidden="true">${m.ico}</svg></span>
      <strong>${esc(m.name)}</strong>
      <kbd>Alt+${idx+1}</kbd>
     </span>
     <small>${esc(m.tools)}</small>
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
  <button type="button" class="hsm-pill${m.id===currentMode?' on':''}" data-smode="${m.id}" aria-pressed="${m.id===currentMode}" title="${esc(m.desc)} (${esc(m.tools)})">
   <svg viewBox="0 0 24 24" aria-hidden="true">${m.ico}</svg>
   <span>${esc(m.short)}</span>
  </button>
 `).join('');
 grid.querySelectorAll('[data-smode]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   applyStudioMode(btn.dataset.smode,{fromUser:true,switchTab:true,announce:true});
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
 $('home-modes-reset')?.addEventListener('click',()=>{
  applyStudioMode('all',{fromUser:true,switchTab:true,announce:true});
 });
 $('aside-mode-all')?.addEventListener('click',()=>{
  applyStudioMode('all',{fromUser:true,switchTab:true,announce:true});
 });
 $('aside-mode-switch')?.addEventListener('click',e=>{
  e.stopPropagation();
  const menu=$('hdr-mode-menu');if(!menu)return;
  renderHeaderModeMenu();
  menu.hidden=false;
 });
 document.addEventListener('click',e=>{
  const menu=$('hdr-mode-menu');
  if(menu&&!menu.hidden&&!e.target.closest('#hdr-mode-menu')&&!e.target.closest('#hdr-mode-btn')&&!e.target.closest('#aside-mode-switch'))menu.hidden=true;
 });
 // Alt+1 .. Alt+9 quick mode switching!
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'){const menu=$('hdr-mode-menu');if(menu&&!menu.hidden)menu.hidden=true;return}
  if(e.altKey&&!e.ctrlKey&&!e.metaKey&&/^[1-9]$/.test(e.key)&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')){
   const target=STUDIO_MODES[Number(e.key)-1];
   if(target){e.preventDefault();applyStudioMode(target.id,{fromUser:true,switchTab:true,announce:true})}
  }
 });
 // Apply saved mode silently on startup
 applyStudioMode(currentMode,{fromUser:false,switchTab:false,announce:false});
}

window._totoneSetStudioMode=(id)=>applyStudioMode(id,{fromUser:true,switchTab:true,announce:true});
window._totoneStudioModes=STUDIO_MODES;

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initStudioModes);
else initStudioModes();
})();
