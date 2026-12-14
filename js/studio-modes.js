/* Totone v12.4.0 - Curated Icon-Guided Workspace Modes
   8 focused workspaces so every user gets the exact toolset they want with zero overwhelm:
   All Studio, Basic Editor, Presets & Film, AI & Cutout, FX & Optical, Design & Print, ASCII Studio, Video Frames */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const notify=(m,ms=1400)=>{if(typeof showToast==='function')showToast(m,ms)};
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

const MODE_KEY='totone_studio_mode_v1';

function openPhotoForTab(targetTab,afterFn){
 const switchNow=()=>{
  document.body.classList.remove('v2-panel-closed');
  const tBtn=document.querySelector(`.tabs button[data-t="${targetTab}"]`);
  if(tBtn){
   const cat=tBtn.dataset.cat;
   if(cat)document.querySelector(`#cat-tabs button[data-cat="${cat}"]`)?.click();
   tBtn.click();
  }
  if(typeof afterFn==='function')setTimeout(afterFn,80);
 };
 const hasImg=!!(typeof base!=='undefined'&&base);
 if(hasImg){
  const emp=$('empty');
  if(emp)emp.style.display='none';
  document.body.classList.remove('is-home');
  switchNow();
  return;
 }
 const f=$('file');
 if(f){
  const onPick=()=>{setTimeout(switchNow,320)};
  f.addEventListener('change',onPick,{once:true});
  f.click();
 }else{
  $('empty-open')?.click();
  setTimeout(switchNow,400);
 }
}

function openBlankForTab(targetTab){
 const jump=()=>{
  document.body.classList.remove('v2-panel-closed','is-home');
  const emp=$('empty');if(emp)emp.style.display='none';
  const tBtn=document.querySelector(`.tabs button[data-t="${targetTab}"]`);
  if(tBtn){
   const cat=tBtn.dataset.cat;
   if(cat){
    document.querySelector(`#cat-tabs button[data-cat="${cat}"]`)?.click();
    const railBtn=document.querySelector(`#v2-rail button[data-v2cat="${cat}"]`);
    if(railBtn&&!railBtn.classList.contains('on'))railBtn.click();
   }
   tBtn.click();
  }
 };
 if(typeof base!=='undefined'&&base){jump();return}
 // Instantly spin up a clean 1080x1080 blank canvas without forcing an extra dialog click!
 const ncCreate=$('nc-create');
 if(ncCreate){
  if($('nc-w'))$('nc-w').value=1080;
  if($('nc-h'))$('nc-h').value=1080;
  ncCreate.click();
  setTimeout(jump,120);
  setTimeout(jump,320);
 }else if(typeof load==='function'){
  const tmp=document.createElement('canvas');tmp.width=1080;tmp.height=1080;
  const g=tmp.getContext('2d');g.fillStyle='#ffffff';g.fillRect(0,0,1080,1080);
  tmp.toBlob(b=>{if(b)load(b,'untitled.png');setTimeout(jump,120);setTimeout(jump,320)},'image/png');
 }else{
  $('empty-new')?.click();
 }
}

const MODE_QUICK_START={
 photo:[
  {lbl:'Open RAW Photo',run:()=>openPhotoForTab('raw')},
  {lbl:'Sample 16-bit RAW',run:()=>window._totoneLoadSampleRaw?.()},
  {lbl:'Scopes & .cube LUT',run:()=>openPhotoForTab('scopes')},
  {lbl:'Object Eraser',run:()=>openPhotoForTab('retouch')},
  {lbl:'Batch Export ZIP',run:()=>openBlankForTab('batch')},
  {lbl:'3D Depth Relight',run:()=>openPhotoForTab('relight')},
  {lbl:'Polaroid & Film Lab',run:()=>openPhotoForTab('film',()=>window.openPolaroidMode?.())}
 ],
 basic:[
  {lbl:'Light & Exposure',run:()=>openPhotoForTab('adjust')},
  {lbl:'Crop & Straighten',run:()=>openPhotoForTab('crop')},
  {lbl:'Draw & Brush',run:()=>openPhotoForTab('draw')},
  {lbl:'Add Text',run:()=>openBlankForTab('text')},
  {lbl:'Layers',run:()=>openPhotoForTab('layers')},
  {lbl:'Custom size',run:()=>$('home-act-custom')?.click()}
 ],
 presets:[
  {lbl:'Polaroid 600 & Film',run:()=>openPhotoForTab('film',()=>window.openPolaroidMode?.())},
  {lbl:'Visual Presets',run:()=>openPhotoForTab('tone')},
  {lbl:'Color Wheels & LUTs',run:()=>openPhotoForTab('grade')},
  {lbl:'Light Leaks & Grain',run:()=>openPhotoForTab('glints')},
  {lbl:'Sample 16-bit RAW',run:()=>window._totoneLoadSampleRaw?.()},
  {lbl:'Local Masking',run:()=>openPhotoForTab('masking')}
 ],
 ai:[
  {lbl:'Remove BG',run:()=>$('home-act-rmbg')?.click()},
  {lbl:'Local AI Generator',run:()=>window.openTotoneLocalGen?.()},
  {lbl:'4x AI Upscale',run:()=>openPhotoForTab('ai')},
  {lbl:'Depth Bokeh Blur',run:()=>openPhotoForTab('ai')},
  {lbl:'Smart Selection',run:()=>openPhotoForTab('select')},
  {lbl:'Masking & Cutout',run:()=>openPhotoForTab('masking')}
 ],
 fx:[
  {lbl:'8mm Optical Fisheye',run:()=>openPhotoForTab('filters',()=>{const d=$('psfx-fisheye-det')||document.querySelector('#p-filters details');if(d){d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'})}})},
  {lbl:'52 Live Filters',run:()=>openPhotoForTab('filters')},
  {lbl:'Retro & CRT Lab',run:()=>openPhotoForTab('pixel')},
  {lbl:'Old Paper & Leaks',run:()=>openPhotoForTab('glints')},
  {lbl:'Borders & Frames',run:()=>openPhotoForTab('borders')},
  {lbl:'ASCII Studio',run:()=>window._totoneOpenAsciiStudio?.(true)}
 ],
  design:[
  {lbl:'Vector Logo Studio',run:()=>openBlankForTab('vector')},
  {lbl:'3D Type Lab',run:()=>openBlankForTab('typelab')},
  {lbl:'Brand Kit & Palette',run:()=>openBlankForTab('brandkit')},
  {lbl:'Product Mockups',run:()=>openBlankForTab('products')},
  {lbl:'Mood boards',run:()=>$('home-act-moodboard')?.click()},
  {lbl:'Photo Mosaic',run:()=>openPhotoForTab('mosaic')}
 ],
 products:[
  {lbl:'T-Shirt Mockup',run:()=>{openBlankForTab('products');setTimeout(()=>window._totoneProducts?.open('mockups','tshirt'),120)}},
  {lbl:'Hoodie Mockup',run:()=>{openBlankForTab('products');setTimeout(()=>window._totoneProducts?.open('mockups','hoodie'),120)}},
  {lbl:'Coffee Mug Wrap',run:()=>{openBlankForTab('products');setTimeout(()=>window._totoneProducts?.open('mockups','mug'),120)}},
  {lbl:'Framed Poster',run:()=>{openBlankForTab('products');setTimeout(()=>window._totoneProducts?.open('mockups','poster'),120)}},
  {lbl:'Recolor & Brush',run:()=>openPhotoForTab('products',()=>window._totoneProducts?.open('recolor'))},
  {lbl:'Metallic & Foil',run:()=>openPhotoForTab('products',()=>window._totoneProducts?.open('metallic'))}
 ],
 ascii:[
  {lbl:'Launch ASCII Studio',run:()=>window._totoneOpenAsciiStudio?.(true)},
  {lbl:'Photo to ASCII',run:()=>{window._totoneOpenAsciiStudio?.(true);setTimeout(()=>$('asc-img-file')?.click()||$('file')?.click(),160)}},
  {lbl:'Video to ASCII',run:()=>{window._totoneOpenAsciiStudio?.(true);setTimeout(()=>$('asc-vid-file')?.click(),160)}},
  {lbl:'All projects',run:()=>$('empty-sessions')?.click()}
 ],
 video:[
  {lbl:'Upload Video Clip',run:()=>{
   const emp=$('empty');if(emp)emp.style.display='none';
   document.body.classList.remove('is-home');
   const tBtn=document.querySelector('.tabs button[data-t="video"]');
   if(tBtn){document.querySelector('#cat-tabs button[data-cat="video"]')?.click();tBtn.click()}
   setTimeout(()=>$('vp-file')?.click(),120);
  }},
  {lbl:'Frame Contact Sheet',run:()=>{
   const emp=$('empty');if(emp)emp.style.display='none';
   document.body.classList.remove('is-home');
   const tBtn=document.querySelector('.tabs button[data-t="video"]');
   if(tBtn){document.querySelector('#cat-tabs button[data-cat="video"]')?.click();tBtn.click()}
  }},
  {lbl:'Grade Still Frame',run:()=>openPhotoForTab('grade')},
  {lbl:'Crop Frame',run:()=>openPhotoForTab('crop')},
  {lbl:'All projects',run:()=>$('empty-sessions')?.click()}
 ],
 astro:[
  {lbl:'Stack Light Frames',run:()=>{
   const emp=$('empty');if(emp)emp.style.display='none';
   document.body.classList.remove('is-home');
   const tBtn=document.querySelector('.tabs button[data-t="astro"]');
   if(tBtn){document.querySelector('#cat-tabs button[data-cat="astro"]')?.click();tBtn.click()}
   setTimeout(()=>$('astro-lights-file')?.click(),120);
  }},
  {lbl:'Sample Deep-Sky Stack',run:()=>{
   const emp=$('empty');if(emp)emp.style.display='none';
   document.body.classList.remove('is-home');
   const tBtn=document.querySelector('.tabs button[data-t="astro"]');
   if(tBtn){document.querySelector('#cat-tabs button[data-cat="astro"]')?.click();tBtn.click()}
   setTimeout(()=>window._totoneAstro?.loadSampleStack?.(),120);
  }},
  {lbl:'Star Trails Stack',run:()=>{
   const emp=$('empty');if(emp)emp.style.display='none';
   document.body.classList.remove('is-home');
   const tBtn=document.querySelector('.tabs button[data-t="astro"]');
   if(tBtn){document.querySelector('#cat-tabs button[data-cat="astro"]')?.click();tBtn.click()}
   if($('astro-stack-method'))$('astro-stack-method').value='trails';
   if($('astro-align'))$('astro-align').checked=false;
   setTimeout(()=>$('astro-lights-file')?.click(),120);
  }},
  {lbl:'Remove Light Pollution',run:()=>openPhotoForTab('astro')},
  {lbl:'Open Camera RAW',run:()=>openPhotoForTab('raw')}
 ]
};

function renderHomeQuickStart(def){
 const defWrap=$('home-default-quick-actions');
 const modWrap=$('home-mode-quick-actions');
 const badge=$('home-quick-mode-badge');
 if(!defWrap||!modWrap)return;
 const list=MODE_QUICK_START[def.id];
 if(!list||def.id==='all'){
  defWrap.hidden=false;
  defWrap.style.display='';
  modWrap.hidden=true;
  modWrap.style.display='none';
  if(badge)badge.hidden=true;
  return;
 }
 defWrap.hidden=true;
 defWrap.style.display='none';
 modWrap.hidden=false;
 modWrap.style.display='';
 if(badge){
  badge.textContent=def.name;
  badge.hidden=false;
 }
 modWrap.innerHTML=list.map((it,i)=>`<button type="button" class="home-act" data-mq="${i}"><span class="ha-lbl">${esc(it.lbl)}</span></button>`).join('');
 modWrap.querySelectorAll('[data-mq]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const item=list[Number(btn.dataset.mq)];
   if(item&&typeof item.run==='function')item.run();
  });
 });
}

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
  tools:'RAW Develop, Presets, Film, Crop, Masks',
  ico:'<path d="M4 7h3l2-2h6l2 2h3a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 4 7z"/><circle cx="12" cy="13.5" r="3.5"/>',
  cats:['color','edit'],
  tabs:['raw','tone','grade','adjust','relight','scopes','film','retouch','batch','crop','masking','glints'],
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
  tabs:['tone','grade','scopes','adjust','colour','film','batch','masking','glints'],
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
  tabs:['ai','retouch','layers','select','masking','crop'],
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
  desc:'Vector logos, 3D Type Lab, Brand Kit, boards & print',
  tools:'Vector, Type Lab, Brand Kit, Boards',
  ico:'<rect x="3" y="3" width="7.5" height="10" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="6.5" rx="1.5"/><rect x="13.5" y="12.5" width="7.5" height="8.5" rx="1.5"/><rect x="3" y="16" width="7.5" height="5" rx="1.5"/>',
  cats:['layers','design','products','edit'],
  tabs:['layers','design','vector','typelab','brandkit','products','boards','mosaic','text','crop','borders','glints'],
  docks:['layers','design','text','crop','elements','sessions','settings'],
  defaultTab:'design'
 },
 {
  id:'products',
  name:'Products & Merch',
  short:'Products',
  desc:'T-Shirts, hoodies, mugs, posters, recolor brush & metallic foil textures',
  tools:'T-Shirts, Hoodies, Mugs, Posters, Recolor, Foil',
  ico:'<path d="M6.5 4.5 9.5 3h5l3 1.5 3 2.5-2.2 3.5-2.3-1.2V20.5H8V9.3L5.7 10.5 3.5 7z"/>',
  cats:['products','design','edit','layers','color'],
  tabs:['products','vector','typelab','brandkit','relight','glints','design','text','layers','colour','draw','crop'],
  docks:['layers','design','text','crop','draw','sessions','settings'],
  defaultTab:'products'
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
 },
 {
  id:'astro',
  name:'Astrophotography',
  short:'Astro',
  desc:'Image stacking, star alignment, light pollution removal, Arcsinh & star reduction',
  tools:'Stack, Dark/Flat, DBE, SCNR, Arcsinh',
  ico:'<path d="M12 2.5l1.8 5.2 5.2 1.8-5.2 1.8L12 16.5l-1.8-5.2L5 9.5l5.2-1.8z"/><circle cx="19" cy="18" r="1.4" fill="currentColor" stroke="none"/><circle cx="5.5" cy="18.5" r="1.1" fill="currentColor" stroke="none"/>',
  cats:['astro','color','edit'],
  tabs:['astro','raw','grade','adjust','masking','crop'],
  docks:['grade','crop','hist','sessions','settings'],
  defaultTab:'astro'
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
 renderHomeQuickStart(def);

 // 5. Ensure an allowed tab is active for this mode
 const activeTab=typeof tab!=='undefined'?tab:'';
 const activeAllowed=!def.tabs||def.tabs.includes(activeTab);
 const onHomeNow=document.body.classList.contains('is-home');
 if(def.launchAscii&&(opts.fromUser||opts.launch)&&!(onHomeNow&&opts.fromHome)){
  window._totoneOpenAsciiStudio?.(true);
 }else if(!(def.launchAscii&&onHomeNow&&opts.fromHome)&&(!activeAllowed||opts.switchTab)){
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
   <div><strong>Workspace Modes</strong><small>Switch anytime with Alt+1 to Alt+0</small></div>
   ${currentMode!=='all'?'<button type="button" class="smm-all-btn" data-smode="all">Reset to All</button>':''}
  </div>
  <div class="smm-grid">
   ${STUDIO_MODES.map((m,idx)=>`
    <button type="button" data-smode="${m.id}" class="${m.id===currentMode?'on':''}">
     <span class="smm-top">
      <span class="smm-ic"><svg viewBox="0 0 24 24" aria-hidden="true">${m.ico}</svg></span>
      <strong>${esc(m.name)}</strong>
      ${idx<10?`<kbd>Alt+${idx===9?0:idx+1}</kbd>`:''}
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
   applyStudioMode(btn.dataset.smode,{fromUser:true,fromHome:true,switchTab:true,announce:true});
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
 // Alt+1 .. Alt+9, Alt+0 quick mode switching!
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'){const menu=$('hdr-mode-menu');if(menu&&!menu.hidden)menu.hidden=true;return}
  if(e.altKey&&!e.ctrlKey&&!e.metaKey&&/^[0-9]$/.test(e.key)&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')){
   const idx=e.key==='0'?9:Number(e.key)-1;
   const target=STUDIO_MODES[idx];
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
