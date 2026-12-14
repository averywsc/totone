/* Totone 2.0 (v15.0.0) — Ground-Up Floating-Island UX Orchestrator
   - Full-Screen 2-Column Editorial Homepage (Continue Editing on top, Left Mode & Action Sidebar)
   - Clean "File" Header Popover (Open, New, Sessions, Project, AI Generator, Working Size)
   - Unified Floating Left Workspace Rail (Icon + Label, Click-Again to Collapse Inspector, Mode-Synced)
   - Floating Right Inspector Title Header + Auto Split-Dock Stage Padding */
(function(){
'use strict';
const $=id=>document.getElementById(id);

const RAIL_ITEMS=[
 {cat:'color',label:'Color',title:'Color',ico:'<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16" opacity=".5"/>'},
 {cat:'edit',label:'Edit',title:'Edit',ico:'<path d="M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2"/>'},
 {cat:'layers',label:'Layers',title:'Layers',ico:'<polygon points="12 3 21 8.5 12 14 3 8.5 12 3"/><polyline points="3 13.5 12 19 21 13.5"/>'},
 {cat:'ai',label:'AI',title:'AI Studio',ico:'<path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M19 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'},
 {cat:'design',label:'Design',title:'Design',ico:'<rect x="3" y="3" width="7.5" height="10" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="6.5" rx="1.5"/><rect x="13.5" y="12.5" width="7.5" height="8.5" rx="1.5"/><rect x="3" y="16" width="7.5" height="5" rx="1.5"/>'},
 {cat:'products',label:'Products',title:'Products, Mockups, Recolor & Metallic',ico:'<path d="M6.5 4.5 9.5 3h5l3 1.5 3 2.5-2.2 3.5-2.3-1.2V20.5H8V9.3L5.7 10.5 3.5 7z"/>'},
 {cat:'fx',label:'FX',title:'FX & Filters',ico:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2"/>'},
 {cat:'video',label:'Video',title:'Video Frames',ico:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5l5 2.5-5 2.5z" fill="currentColor" stroke="none"/>'},
 {cat:'astro',label:'Astro',title:'Astrophotography',ico:'<path d="M12 2.5l1.8 5.2 5.2 1.8-5.2 1.8L12 16.5l-1.8-5.2L5 9.5l5.2-1.8z"/><circle cx="19" cy="18" r="1.4" fill="currentColor" stroke="none"/><circle cx="5.5" cy="18.5" r="1.1" fill="currentColor" stroke="none"/>'}
];

let homeWrapped=false;
let homeOrigChildren=[];
let forceHomeOverlay=false;

function isV2(){return document.body.classList.contains('ui-v2')}

function openV2Home(){
 forceHomeOverlay=true;
 const emp=$('empty');
 if(emp){emp.hidden=false;emp.style.display=''}
 const backBtn=$('v2-home-back-btn');
 const hasDoc=!!(typeof base!=='undefined'&&base);
 if(backBtn)backBtn.hidden=!hasDoc;
 syncHomeState();
}
window._totoneOpenHome=openV2Home;

function closeV2Home(){
 forceHomeOverlay=false;
 const emp=$('empty');
 if(emp&&typeof base!=='undefined'&&base)emp.style.display='none';
 const backBtn=$('v2-home-back-btn');
 if(backBtn)backBtn.hidden=true;
 syncHomeState();
}

/* ---------- 1. Full-Screen 2-Column Home Layout ---------- */
function applyV2HomeLayout(enable){
 const emp=$('empty');if(!emp)return;
 if(enable&&!homeWrapped){
  homeOrigChildren=[...emp.children];
  const topbar=emp.querySelector('.home-topbar');
  const brandCopy=emp.querySelector('.home-brand-copy');
  const searchWrap=emp.querySelector('.home-search-wrap');
  const btnOpen=$('empty-open');
  const btnNew=$('empty-new');
  const btnAi=$('home-act-aigen');
  const recover=$('recover-empty');
  const recentSec=$('home-recent-sec');
  const modesSec=emp.querySelector('.home-modes-sec');
  const quickSec=emp.querySelector('.home-quick-sec');
  const customDim=$('empty-custom-dim');
  const sizesSec=$('home-sizes-sec');
  const footRow=emp.querySelector('.home-foot-row');

  const side=document.createElement('div');
  side.className='v2-home-side';
  const brand=document.createElement('div');
  brand.className='v2-home-brand';
  if(brandCopy){
   while(brandCopy.firstChild)brand.appendChild(brandCopy.firstChild);
  }
  const primary=document.createElement('div');
  primary.className='v2-home-primary-stack';
  const btnBack=document.createElement('button');
  btnBack.type='button';
  btnBack.id='v2-home-back-btn';
  btnBack.className='pri';
  btnBack.textContent='Back to current project';
  btnBack.hidden=true;
  btnBack.addEventListener('click',closeV2Home);
  primary.appendChild(btnBack);
  const btnFresh=document.createElement('button');
  btnFresh.type='button';
  btnFresh.id='v2-home-fresh-btn';
  btnFresh.textContent='Close current & start new';
  btnFresh.hidden=true;
  btnFresh.addEventListener('click',()=>{
   forceHomeOverlay=false;
   window._totoneStartNewProject?.();
  });
  primary.appendChild(btnFresh);
  if(btnOpen)primary.appendChild(btnOpen);
  const btnPhotoRaw=document.createElement('button');
  btnPhotoRaw.type='button';
  btnPhotoRaw.id='v2-home-photoraw-btn';
  btnPhotoRaw.textContent='Photo & RAW';
  btnPhotoRaw.addEventListener('click',()=>{
   forceHomeOverlay=false;
   window._totoneSetStudioMode?.('photo');
   if(typeof base==='undefined'||!base)$('file')?.click();
  });
  primary.appendChild(btnPhotoRaw);
  if(btnNew)primary.appendChild(btnNew);
  if(btnAi)primary.appendChild(btnAi);
  // Add a clean direct ASCII Studio shortcut right in the Home sidebar!
  const btnAscii=document.createElement('button');
  btnAscii.type='button';
  btnAscii.id='v2-home-ascii-btn';
  btnAscii.textContent='ASCII Studio';
  btnAscii.addEventListener('click',()=>{
   forceHomeOverlay=false;
   window._totoneSetStudioMode?.('ascii');
  });
  primary.appendChild(btnAscii);

  side.appendChild(brand);
  side.appendChild(primary);
  if(modesSec)side.appendChild(modesSec);
  const isRunningAsApp=!!window.totoneDesktop?.isDesktop||window.matchMedia('(display-mode: standalone)').matches||window.matchMedia('(display-mode: window-controls-overlay)').matches||navigator.standalone===true;
  const foot=document.createElement('div');
  foot.className='v2-home-side-foot';
  foot.innerHTML=`
   ${isRunningAsApp?'':'<button type="button" id="v2-home-install-btn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg><span>Install Totone App</span></button>'}
   <a id="v2-home-donate-btn" href="https://buymeacoffee.com/averyuwubaka" target="_blank" rel="noopener noreferrer" title="Support Totone on Buy Me a Coffee"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-6.8-4.4-9-8.1C1.3 9.4 2.8 5.5 6.5 4.8c2.1-.4 4.1.6 5.5 2.2 1.4-1.6 3.4-2.6 5.5-2.2 3.7.7 5.2 4.6 3.5 7.6-2.2 3.7-9 8.1-9 8.1z" fill="currentColor" stroke="none"/></svg><span>Support Totone</span></a>
   <button type="button" id="v2-home-settings-btn"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg><span>Themes &amp; Settings</span></button>
  `;
  foot.querySelector('#v2-home-install-btn')?.addEventListener('click',()=>{
   window._totoneTriggerInstall?.();
  });
  foot.querySelector('#v2-home-settings-btn').addEventListener('click',()=>{
   window.openTotoneSettings?.('theme');
  });
  side.appendChild(foot);

  const mainCol=document.createElement('div');
  mainCol.className='v2-home-main';
  const sbar=document.createElement('div');
  sbar.className='v2-home-searchbar';
  if(searchWrap)sbar.appendChild(searchWrap);
  const modeTabs=$('home-mode-tabs');
  if(modeTabs)sbar.appendChild(modeTabs);
  mainCol.appendChild(sbar);
  if(recover)mainCol.appendChild(recover);
  if(recentSec)mainCol.appendChild(recentSec);
  if(quickSec)mainCol.appendChild(quickSec);
  if(customDim)mainCol.appendChild(customDim);
  if(sizesSec)mainCol.appendChild(sizesSec);
  if(footRow)mainCol.appendChild(footRow);

  if(topbar)topbar.hidden=true;
  emp.appendChild(side);
  emp.appendChild(mainCol);
  homeWrapped=true;
 }else if(!enable&&homeWrapped){
  const topbar=emp.querySelector('.home-topbar');
  const brandCopy=topbar?.querySelector('.home-brand-copy');
  const topRight=topbar?.querySelector('.home-top-right');
  const side=emp.querySelector('.v2-home-side');
  const mainCol=emp.querySelector('.v2-home-main');
  const brand=side?.querySelector('.v2-home-brand');
  if(brand&&brandCopy){while(brand.firstChild)brandCopy.appendChild(brand.firstChild)}
  const searchWrap=mainCol?.querySelector('.home-search-wrap');
  if(topRight){
   if(searchWrap)topRight.appendChild(searchWrap);
   if($('empty-open'))topRight.appendChild($('empty-open'));
   if($('empty-new'))topRight.appendChild($('empty-new'));
   if($('home-act-aigen'))topRight.appendChild($('home-act-aigen'));
  }
  const recentHead=$('home-recent-sec')?.querySelector('.home-shelf-acts');
  if(recentHead&&$('home-mode-tabs'))recentHead.prepend($('home-mode-tabs'));
  if(topbar)topbar.hidden=false;
  const order=[topbar,$('recover-empty'),$('home-recent-sec'),side?.querySelector('.home-modes-sec'),mainCol?.querySelector('.home-quick-sec'),$('empty-custom-dim'),$('home-sizes-sec'),mainCol?.querySelector('.home-foot-row')];
  order.forEach(n=>{if(n)emp.appendChild(n)});
  side?.remove();
  mainCol?.remove();
  homeWrapped=false;
 }
}

function syncHomeState(){
 const emp=$('empty'),cv=$('c'),asc=$('asc-stage-overlay'),mos=$('mos-stage-overlay');
 const stageOverlayOpen=!!((asc&&!asc.hidden)||(mos&&!mos.hidden));
 const empInlineHidden=!!(emp&&(emp.hidden||emp.style.display==='none'));
 if(empInlineHidden)forceHomeOverlay=false;
 const cvShown=!!(cv&&getComputedStyle(cv).display!=='none');
 const hasDoc=!!((typeof base!=='undefined'&&base)||cvShown);
 const backBtn=$('v2-home-back-btn');
 const freshBtn=$('v2-home-fresh-btn');
 const showReturn=!!(forceHomeOverlay&&hasDoc);
 if(backBtn)backBtn.hidden=!showReturn;
 if(freshBtn)freshBtn.hidden=!showReturn;
 const onHome=isV2()&&!!emp&&!stageOverlayOpen&&(forceHomeOverlay||(!empInlineHidden&&!hasDoc));
 document.body.classList.toggle('is-home',onHome);
}

/* ---------- 2. Clean Header "File" Dropdown ---------- */
function setupFileMenu(){
 const brand=document.querySelector('.hdr-brand');
 if(!brand||$('v2-file-btn'))return;
 const wrap=document.createElement('div');
 wrap.className='v2-file-wrap';
 wrap.innerHTML=`
  <button type="button" id="v2-new-proj-btn" title="Save current work to Sessions and start a brand-new project (Ctrl+Shift+N)">+ New</button>
  <button type="button" id="v2-file-btn" title="Open, New, Sessions, Project &amp; Working Size">File <svg class="hdr-mode-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
  <div id="v2-file-menu" hidden>
   <button type="button" data-v2f="newproj"><span>+ Start New Project</span><kbd>Ctrl+Shift+N</kbd></button>
   <button type="button" data-v2f="home"><span>Home &amp; Projects</span></button>
   <button type="button" data-v2f="open"><span>Open Photo / RAW…</span><kbd>O</kbd></button>
   <button type="button" data-v2f="sampleraw"><span>Open Sample 16-bit RAW</span></button>
   <button type="button" data-v2f="new"><span>New blank canvas</span></button>
   <button type="button" data-v2f="sessions"><span>Previous sessions</span></button>
   <button type="button" data-v2f="project"><span>Save / open .totone</span></button>
   <div class="v2-fm-sep"></div>
   <button type="button" data-v2f="aigen"><span>Local AI Image Generator</span></button>
   <button type="button" data-v2f="ascii"><span>ASCII Studio</span></button>
   <button type="button" data-v2f="install"><span>Install Totone App</span></button>
   <div class="v2-fm-sep"></div>
   <div class="v2-fm-row">
    <span>Working size</span>
    <select id="v2-mx-mirror" aria-label="Working size">
     <option value="1000">1000 px</option>
     <option value="1400" selected>1400 px</option>
     <option value="2000">2000 px</option>
     <option value="4096">4096 px</option>
     <option value="8192">Original (8K)</option>
    </select>
   </div>
  </div>
 `;
 brand.appendChild(wrap);
 $('v2-new-proj-btn')?.addEventListener('click',()=>{
  window._totoneStartNewProject?.();
 });
 const logo=brand.querySelector('h1');
 const logoMark=brand.querySelector('.hdr-totone-mark');
 if(logo){
  logo.title='Go to Home & Projects';
  logo.addEventListener('click',openV2Home);
 }
 if(logoMark){
  logoMark.title='Go to Home & Projects';
  logoMark.addEventListener('click',openV2Home);
 }
 const btn=$('v2-file-btn'),menu=$('v2-file-menu'),mxMirror=$('v2-mx-mirror');
 if(mxMirror&&$('mx')){
  mxMirror.value=$('mx').value;
  mxMirror.addEventListener('change',()=>{
   $('mx').value=mxMirror.value;
   $('mx').dispatchEvent(new Event('change',{bubbles:true}));
  });
 }
 btn.addEventListener('click',e=>{
  e.stopPropagation();
  if(mxMirror&&$('mx'))mxMirror.value=$('mx').value;
  menu.hidden=!menu.hidden;
 });
 menu.addEventListener('click',e=>{
  const b=e.target.closest('[data-v2f]');if(!b)return;
  menu.hidden=true;
  const k=b.dataset.v2f;
  if(k==='newproj')window._totoneStartNewProject?.();
  else if(k==='home')openV2Home();
  else if(k==='open')$('open')?.click();
  else if(k==='sampleraw'){window._totoneSetStudioMode?.('photo');window._totoneLoadSampleRaw?.()}
  else if(k==='new')$('new-canvas-open')?.click();
  else if(k==='sessions')$('sessions-open')?.click();
  else if(k==='project')$('project-menu')?.click();
  else if(k==='aigen')window.openTotoneLocalGen?.();
  else if(k==='ascii')window._totoneOpenAsciiStudio?.(true);
  else if(k==='install')window._totoneTriggerInstall?.();
 });
 document.addEventListener('click',e=>{
  if(!menu.hidden&&!e.target.closest('.v2-file-wrap'))menu.hidden=true;
 });
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!menu.hidden)menu.hidden=true;
 });
}

/* ---------- 3. Unified Floating Left Workspace Rail (#v2-rail) & Inspector Header ---------- */
function setupWorkspaceRail(){
 if($('v2-rail'))return;
 const rail=document.createElement('nav');
 rail.id='v2-rail';
 rail.setAttribute('aria-label','Workspaces');
 rail.innerHTML=RAIL_ITEMS.map(it=>`
  <button type="button" data-v2cat="${it.cat}" title="${it.title}">
   <svg viewBox="0 0 24 24" aria-hidden="true">${it.ico}</svg>
   <span>${it.label}</span>
  </button>
 `).join('');
 document.body.appendChild(rail);

 // Add clean Inspector Title Header at top of <aside>
 const asideEl=document.querySelector('aside');
 if(asideEl&&!$('v2-aside-head')){
  const head=document.createElement('div');
  head.id='v2-aside-head';
  head.innerHTML=`<h2 id="v2-aside-title">Color</h2><div class="v2-aside-head-r"><button type="button" id="v2-aside-close" title="Collapse panel">✕</button></div>`;
  const banner=$('aside-mode-banner');
  if(banner)asideEl.insertBefore(head,banner);
  else asideEl.prepend(head);
  $('v2-aside-close')?.addEventListener('click',()=>{
   document.body.classList.add('v2-panel-closed');
   syncRailFromCatTabs();
   setTimeout(()=>window.dispatchEvent(new Event('resize')),230);
  });
 }

 rail.addEventListener('click',e=>{
  const b=e.target.closest('[data-v2cat]');if(!b)return;
  const cat=b.dataset.v2cat;
  const catBtn=document.querySelector(`#cat-tabs button[data-cat="${cat}"]`);
  const alreadyOn=b.classList.contains('on')&&!document.body.classList.contains('v2-panel-closed');
  if(alreadyOn){
   document.body.classList.add('v2-panel-closed');
   b.classList.remove('on');
   setTimeout(()=>window.dispatchEvent(new Event('resize')),230);
   return;
  }
  document.body.classList.remove('v2-panel-closed');
  catBtn?.click();
  // Ensure the category's first visible sub-tab actually activates (even for newly added categories!)
  const curOn=document.querySelector('.tabs button.on');
  if(!curOn||curOn.dataset.cat!==cat){
   const firstSub=[...document.querySelectorAll(`.tabs button[data-cat="${cat}"]`)].find(t=>!t.classList.contains('mode-hide'));
   if(firstSub)firstSub.click();
  }
  syncRailFromCatTabs();
  const asideEl=document.querySelector('aside');
  if(asideEl)asideEl.scrollTop=0;
  document.querySelectorAll('aside .pn').forEach(p=>{p.scrollTop=0});
  setTimeout(()=>{
   window._totoneSyncSliderFills?.();
   window.dispatchEvent(new Event('resize'));
  },40);
 });
}

function syncRailFromCatTabs(){
 const rail=$('v2-rail');if(!rail)return;
 const closed=document.body.classList.contains('v2-panel-closed');
 let activeCat='';
 const activeTabBtn=document.querySelector('.tabs button.on');
 if(activeTabBtn?.dataset?.cat)activeCat=activeTabBtn.dataset.cat;
 if(!activeCat){
  document.querySelectorAll('#cat-tabs button[data-cat]').forEach(cb=>{
   if(cb.classList.contains('on'))activeCat=cb.dataset.cat;
  });
 }
 if(!activeCat)activeCat='color';
 document.querySelectorAll('#cat-tabs button[data-cat]').forEach(cb=>{
  const rb=rail.querySelector(`[data-v2cat="${cb.dataset.cat}"]`);
  if(!rb)return;
  const isHid=cb.classList.contains('mode-hide');
  rb.classList.toggle('mode-hide',isHid);
  rb.classList.toggle('on',cb.dataset.cat===activeCat&&!closed);
 });
 const title=$('v2-aside-title');
 const meta=RAIL_ITEMS.find(x=>x.cat===activeCat);
 if(title&&meta)title.textContent=meta.title;
}

function syncSplitDockState(){
 const md=$('multi-dock');
 const hasSplit=!!(md&&md.children.length>0);
 document.body.classList.toggle('v2-has-split',hasSplit);
}

/* ---------- 4. Init & Reactive Observers ---------- */
function syncAllV2(){
 const v2=isV2();
 applyV2HomeLayout(v2);
 syncHomeState();
 syncRailFromCatTabs();
 syncSplitDockState();
}

function initV2(){
 setupFileMenu();
 setupWorkspaceRail();
 syncAllV2();
 // Reveal page cleanly on the next paint after all defer scripts + CSS + layout are 100% ready
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  syncAllV2();
  if(window._totoneReveal)window._totoneReveal();
  else document.documentElement.removeAttribute('data-boot');
 }));

 // Watch class changes on body (UI mode switching), #empty / #c / #asc-stage-overlay / #cat-tabs / #multi-dock
 const bodyObs=new MutationObserver(()=>{
  const v2=isV2();
  if(v2!==homeWrapped)applyV2HomeLayout(v2);
  syncHomeState();
 });
 bodyObs.observe(document.body,{attributes:true,attributeFilter:['class','data-studio-mode']});

 const stageObs=new MutationObserver(()=>syncHomeState());
 ['empty','c','asc-stage-overlay','mos-stage-overlay'].forEach(id=>{
  const el=$(id);
  if(el)stageObs.observe(el,{attributes:true,attributeFilter:['style','hidden','class','width','height']});
 });

 const catEl=$('cat-tabs');
 if(catEl){
  new MutationObserver(()=>syncRailFromCatTabs()).observe(catEl,{subtree:true,attributes:true,attributeFilter:['class']});
 }
 const tabsEl=document.querySelector('aside .tabs');
 if(tabsEl){
  new MutationObserver(()=>syncRailFromCatTabs()).observe(tabsEl,{subtree:true,attributes:true,attributeFilter:['class']});
 }
 const md=$('multi-dock');
 if(md){
  new MutationObserver(()=>syncSplitDockState()).observe(md,{childList:true});
 }
 // Keep New Design 2nd colour picker synced with Background type (only shown for Gradient)
 const ncBg=$('nc-bg'),ncC1=$('nc-c1'),ncC2=$('nc-c2');
 const syncNcColors=()=>{
  if(!ncBg)return;
  const v=ncBg.value;
  if(ncC1)ncC1.style.display=v==='transparent'?'none':'';
  if(ncC2)ncC2.style.display=v==='gradient'?'':'none';
 };
 if(ncBg){ncBg.addEventListener('change',syncNcColors);syncNcColors()}
 document.querySelectorAll('.tabs button').forEach(b=>{
  b.addEventListener('click',()=>{
   document.body.classList.remove('v2-panel-closed');
   const asideEl=document.querySelector('aside');
   if(asideEl)asideEl.scrollTop=0;
   document.querySelectorAll('aside .pn').forEach(p=>{p.scrollTop=0});
   if(window.innerWidth<=760){
    try{b.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'})}catch{}
   }
   setTimeout(()=>{syncRailFromCatTabs();window._totoneSyncSliderFills?.()},30);
  });
 });
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initV2);
else initV2();
})();
