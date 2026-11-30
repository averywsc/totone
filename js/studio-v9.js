// Totone v9.0.0 Studio Polish Pack:
// 1. DaVinci-Style Side-by-Side Reference Color Grading View (Shift+V)
// 2. 1-Click Layer Style Presets (Floating Card, Die-Cut Sticker, Hard Retro, Neon Rim, Soft Ambient, Clear FX)
// 3. Pro Tone Curve Quick Recipes (Film S-Curve, Matte Blacks, Roll-Off, Punchy Cinema, Cross-Process, High-Key, Negative)
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const notify=(m,ms=1500)=>{if(typeof showToast==='function')showToast(m,ms)};

 // ============================================================
 // 1. SIDE-BY-SIDE REFERENCE COLOR GRADING VIEW (Shift+V)
 // ============================================================
 const stage=$('stage');
 let refPane=null,refImgUrl='';

 function ensureRefPane(){
  if(refPane||!stage)return refPane;
  refPane=document.createElement('div');
  refPane.id='ref-compare-pane';
  refPane.hidden=true;
  refPane.innerHTML=`
   <div class="rcp-head">
    <strong>Reference Still</strong>
    <div class="rcp-acts">
     <button type="button" id="rcp-upload" title="Upload reference photo">Load</button>
     <button type="button" id="rcp-close" title="Hide reference view (Shift+V)">x</button>
    </div>
   </div>
   <div class="rcp-img-wrap"><img id="rcp-img" alt="Color grading reference"><span id="rcp-empty">Click Load to pin a movie still or photo here while grading.</span></div>
   <div class="rcp-foot">
    <label>Size <input type="range" id="rcp-size" min="180" max="460" value="280"></label>
    <label>Opacity <input type="range" id="rcp-op" min="30" max="100" value="100"></label>
   </div>
   <input type="file" id="rcp-file" accept="image/*" hidden>
  `;
  stage.appendChild(refPane);

  $('rcp-close')?.addEventListener('click',()=>{refPane.hidden=true});
  $('rcp-upload')?.addEventListener('click',()=>$('rcp-file')?.click());
  $('rcp-file')?.addEventListener('change',e=>{
   const f=e.target.files?.[0];if(!f)return;
   if(refImgUrl)URL.revokeObjectURL(refImgUrl);
   refImgUrl=URL.createObjectURL(f);
   setRefImage(refImgUrl,f.name);
   e.target.value='';
  });
  $('rcp-size')?.addEventListener('input',e=>{refPane.style.width=e.target.value+'px'});
  $('rcp-op')?.addEventListener('input',e=>{refPane.style.opacity=(+e.target.value/100).toFixed(2)});

  // Draggable header
  const head=refPane.querySelector('.rcp-head');
  let drag=null;
  head?.addEventListener('pointerdown',e=>{
   if(e.target.closest('button'))return;
   drag={sx:e.clientX,sy:e.clientY,l:refPane.offsetLeft,t:refPane.offsetTop};
   head.setPointerCapture(e.pointerId);
  });
  head?.addEventListener('pointermove',e=>{
   if(!drag)return;
   refPane.style.left=Math.max(8,drag.l+(e.clientX-drag.sx))+'px';
   refPane.style.top=Math.max(8,drag.t+(e.clientY-drag.sy))+'px';
  });
  head?.addEventListener('pointerup',()=>{drag=null});
  return refPane;
 }

 function setRefImage(src,label){
  const p=ensureRefPane();if(!p)return;
  const im=$('rcp-img'),em=$('rcp-empty');
  if(im){im.src=src;im.style.display='block'}
  if(em)em.hidden=true;
  p.hidden=false;
  if(label)notify('Pinned reference: '+label,1400);
 }
 window._totonePinRefImage=setRefImage;

 function toggleRefView(){
  const p=ensureRefPane();if(!p)return;
  p.hidden=!p.hidden;
  if(!p.hidden&&!$('rcp-img')?.src)$('rcp-file')?.click();
 }
 window._totoneToggleRefView=toggleRefView;

 $('open-ref-compare')?.addEventListener('click',toggleRefView);
 window.addEventListener('keydown',e=>{
  if(e.shiftKey&&!e.ctrlKey&&!e.metaKey&&e.key.toLowerCase()==='v'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')){
   if(typeof base!=='undefined'&&base){e.preventDefault();toggleRefView()}
  }
 });

 // ============================================================
 // 2. 1-CLICK LAYER STYLE PRESETS (Native core.js controls)
 // ============================================================
 function setCtrl(id,val){
  const el=$(id);if(!el)return;
  if(el.type==='checkbox'){
   if(el.checked!==!!val){el.checked=!!val;el.dispatchEvent(new Event('change',{bubbles:true}))}
  }else{
   el.value=val;
   el.dispatchEvent(new Event('input',{bubbles:true}));
   el.dispatchEvent(new Event('change',{bubbles:true}));
  }
 }

 document.querySelectorAll('#layer-fx-presets [data-lfx]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   if(typeof active==='undefined'||!active){notify('Select a layer first');return}
   const p=btn.dataset.lfx;
   if(p==='clear'){
    setCtrl('fsh',false);setCtrl('fol',false);setCtrl('gon',false);
    notify('Cleared layer effects');
   }else if(p==='float'){
    setCtrl('fol',false);setCtrl('gon',false);
    setCtrl('fsh',true);setCtrl('fsc','#000000');setCtrl('fsx',0);setCtrl('fsy',18);setCtrl('fsb',34);setCtrl('fsa',55);
    notify('Applied Floating Card shadow');
   }else if(p==='sticker'){
    setCtrl('gon',false);
    setCtrl('fol',true);setCtrl('foc','#ffffff');setCtrl('fow',12);
    setCtrl('fsh',true);setCtrl('fsc','#000000');setCtrl('fsx',4);setCtrl('fsy',10);setCtrl('fsb',18);setCtrl('fsa',45);
    notify('Applied Die-Cut Sticker style');
   }else if(p==='retro'){
    setCtrl('gon',false);
    setCtrl('fol',true);setCtrl('foc','#111111');setCtrl('fow',4);
    setCtrl('fsh',true);setCtrl('fsc','#111111');setCtrl('fsx',14);setCtrl('fsy',14);setCtrl('fsb',0);setCtrl('fsa',95);
    notify('Applied Hard Retro shadow');
   }else if(p==='neon'){
    setCtrl('fsh',false);
    setCtrl('fol',true);setCtrl('foc','#ffffff');setCtrl('fow',3);
    setCtrl('gon',true);setCtrl('gc','#38bdf8');setCtrl('gr',55);setCtrl('gi',85);setCtrl('gsp',10);
    notify('Applied Neon Rim glow');
   }else if(p==='ambient'){
    setCtrl('fol',false);setCtrl('gon',false);
    setCtrl('fsh',true);setCtrl('fsc','#000000');setCtrl('fsx',0);setCtrl('fsy',6);setCtrl('fsb',56);setCtrl('fsa',42);
    notify('Applied Soft Ambient shadow');
   }
  });
 });

 // ============================================================
 // 3. PRO TONE CURVE QUICK RECIPES
 // ============================================================
 document.querySelectorAll('#curve-pro-chips [data-crec]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const r=btn.dataset.crec;
   const look=$('curve-look'),en=$('grading-on');
   if(en&&!en.checked){en.checked=true;en.dispatchEvent(new Event('change',{bubbles:true}))}
   if(r==='reset'){
    $('grade-reset')?.click();
    notify('Reset curves and grading');
    return;
   }
   if(['contrast','matte','shoulder','negative'].includes(r)&&look){
    look.value=r;look.dispatchEvent(new Event('change',{bubbles:true}));
    notify('Curve recipe: '+btn.textContent);
   }else if(r==='cinema'){
    if(look){look.value='contrast';look.dispatchEvent(new Event('change',{bubbles:true}))}
    setCtrl('lr-con',16);setCtrl('lr-sh',-12);setCtrl('lr-hi',-10);
    notify('Curve recipe: Punchy Cinema');
   }else if(r==='airy'){
    if(look){look.value='matte';look.dispatchEvent(new Event('change',{bubbles:true}))}
    setCtrl('lr-exp',0.35);setCtrl('lr-sh',26);setCtrl('lr-bl',14);
    notify('Curve recipe: High-Key Airy');
   }else if(r==='cross'){
    if(look){look.value='contrast';look.dispatchEvent(new Event('change',{bubbles:true}))}
    setCtrl('lr-temp',18);setCtrl('lr-tint',-14);setCtrl('lr-sat',20);
    notify('Curve recipe: Cross-Process');
   }
  });
 });

 // ============================================================
 // 4. UNIVERSAL CLICK-OUTSIDE & ESC DISMISS FOR ALL MENUS / DIALOGS
 // ============================================================
 document.addEventListener('pointerdown',e=>{
  // 1) Any open native <dialog>: close if click is outside its bounding box
  const openDialogs=document.querySelectorAll('dialog[open]');
  openDialogs.forEach(d=>{
   if(e.target===d){
    const r=d.getBoundingClientRect();
    const inside=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
    if(!inside)d.close();
   }
  });
  // 2) Header "More" dropdown menu (#hdr-more-menu)
  const moreMenu=$('hdr-more-menu');
  if(moreMenu&&!moreMenu.hidden&&!moreMenu.contains(e.target)&&!e.target.closest('#hdr-more-btn')){
   moreMenu.hidden=true;
  }
  // 3) All Layers floating drawer (#all-layers-drawer)
  const alDrawer=$('all-layers-drawer');
  if(alDrawer&&!alDrawer.hidden&&!alDrawer.contains(e.target)&&!e.target.closest('#all-layers-btn')){
   alDrawer.hidden=true;
   $('all-layers-btn')?.setAttribute('aria-expanded','false');
  }
 },true);

 window.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  const openDialogs=document.querySelectorAll('dialog[open]');
  if(openDialogs.length){
   openDialogs[openDialogs.length-1].close();
   return;
  }
  const moreMenu=$('hdr-more-menu');
  if(moreMenu&&!moreMenu.hidden){moreMenu.hidden=true;return}
  const alDrawer=$('all-layers-drawer');
  if(alDrawer&&!alDrawer.hidden){
   alDrawer.hidden=true;
   $('all-layers-btn')?.setAttribute('aria-expanded','false');
   return;
  }
  const amDrawer=$('all-masks-drawer');
  if(amDrawer&&!amDrawer.hidden){
   amDrawer.hidden=true;
   $('all-masks-btn')?.setAttribute('aria-expanded','false');
   return;
  }
  if(refPane&&!refPane.hidden){refPane.hidden=true}
 });
})();
