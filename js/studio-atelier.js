/* Totone v14.0.0 - Atelier UX Engine, Universal Undo/Redo & True Original Reset
   - Guarantees EVERY change (sliders, presets, Lightroom grade, B&W/HDR, film, borders,
     overlays, toggles, crops, filters, layers, Reset Look) is 100% Undoable & Redoable!
   - Saves an immutable first-uploaded copy of every opened image for instant 1-click Reset
     back to the exact original photo (and Reset itself is 100% Undoable with Ctrl+Z!). */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const notify=(m,ms=1400)=>{if(typeof showToast==='function')showToast(m,ms)};

/* =====================================================================
   1. UNIVERSAL FULL-UI LOOK SNAPSHOT (ALL SLIDERS, CHECKBOXES, SELECTS, PRESETS)
   ===================================================================== */
const TRACKED_PANELS=['p-raw','p-tone','p-grade','p-adjust','p-film','p-pixel','p-borders','p-glints','p-filters','p-colour','p-lab'];
const SKIP_IDS=new Set(['q','pxq','psfx-search','layer-search','fq','ov-search','psfx-live','psfx-hover','psfx-target','lr-pb-search']);

let isRestoringUndo=false;

function captureUiControls(){
 const vals={};
 for(const pid of TRACKED_PANELS){
  const pn=$(pid);if(!pn)continue;
  pn.querySelectorAll('input[id],select[id]').forEach(el=>{
   if(!el.id||SKIP_IDS.has(el.id)||el.type==='file'||el.type==='search')return;
   if(el.type==='checkbox')vals[el.id]={t:'c',v:el.checked};
   else vals[el.id]={t:'v',v:el.value};
  });
 }
 const bw=$('lr-bw'),hdr=$('lr-hdr');
 const pressed={
  'lr-bw':bw?bw.getAttribute('aria-pressed')==='true':false,
  'lr-hdr':hdr?hdr.getAttribute('aria-pressed')==='true':false
 };
 const tone={
  cur:typeof cur!=='undefined'?cur:-1,
  stops:typeof stops!=='undefined'&&stops?stops.slice():null,
  stopPos:typeof stopPos!=='undefined'&&stopPos?stopPos.slice():null,
  gradOn:!!$('gradient-enabled')?.checked,
  edits:typeof edits!=='undefined'&&Array.isArray(edits)?edits.map(e=>({...e})):[]
 };
 const filmSnap=typeof film!=='undefined'&&film&&typeof film.snapshot==='function'?film.snapshot():null;
 return {vals,pressed,tone,filmSnap};
}

function applyUiControls(snap){
 if(!snap)return;
 isRestoringUndo=true;
 try{
  // Restore Tone & Gradient Map state first without forcing gradient-enabled on
  if(snap.tone){
   if(typeof cur!=='undefined')cur=snap.tone.cur;
   if(typeof setStops==='function'){
    setStops(snap.tone.stops?snap.tone.stops.slice():null,snap.tone.stopPos?snap.tone.stopPos.slice():null,false);
   }
   if($('gradient-enabled'))$('gradient-enabled').checked=!!snap.tone.gradOn;
   if(typeof edits!=='undefined'&&Array.isArray(snap.tone.edits)){
    edits=snap.tone.edits.map(e=>({...e}));
    if(typeof drawEdits==='function')drawEdits();
   }
  }
  // Restore Film / Curves / Wheels / HSL snapshot
  if(snap.filmSnap&&typeof film!=='undefined'&&film&&typeof film.restore==='function'){
   try{film.restore(snap.filmSnap)}catch{}
  }
  // Restore B&W & HDR aria-pressed buttons
  for(const id of ['lr-bw','lr-hdr']){
   const btn=$(id);
   if(btn&&snap.pressed&&id in snap.pressed){
    const want=!!snap.pressed[id];
    const have=btn.getAttribute('aria-pressed')==='true';
    if(have!==want)btn.click();
   }
  }
  // Restore all tracked sliders, checkboxes, color pickers & selects
  for(const [id,entry] of Object.entries(snap.vals||{})){
   const el=$(id);if(!el)continue;
   if(entry.t==='c'){
    if(el.checked!==!!entry.v){
     el.checked=!!entry.v;
     el.dispatchEvent(new Event('change',{bubbles:true}));
    }
   }else{
    if(el.value!==String(entry.v)){
     el.value=String(entry.v);
     el.dispatchEvent(new Event('input',{bubbles:true}));
     el.dispatchEvent(new Event('change',{bubbles:true}));
    }
   }
  }
  if(typeof pxo==='function')pxo();
  if(typeof syncAutoOutputs==='function')syncAutoOutputs();
  if(typeof window._totoneSyncSliderFills==='function')window._totoneSyncSliderFills();
  if(typeof showP==='function')showP($('q')?.value?.toLowerCase()||'');
  if(typeof draw==='function')draw(true);
 }finally{
  isRestoringUndo=false;
  lastStableUiSnap=null;
 }
}

function makeFullLookUndo(beforeSnap){
 const snap=beforeSnap||captureUiControls();
 return function undoLook(){
  const curSnap=captureUiControls();
  applyUiControls(snap);
  return makeFullLookUndo(curSnap);
 };
}

function makeCompleteDocUndo(beforeUi){
 if(typeof base==='undefined'||!base)return makeFullLookUndo(beforeUi);
 const uiSnap=beforeUi||captureUiControls();
 const w0=W,h0=H;
 const baseCopy=new Uint8ClampedArray(base.data);
 const origCopy=orig?new Uint8ClampedArray(orig.data):new Uint8ClampedArray(base.data);
 const layersCopy=layers.map(l=>({
  ...l,
  cv:cloneCanvas(l.cv),
  d:l.d?new ImageData(new Uint8ClampedArray(l.d.data),l.d.width,l.d.height):null,
  o:l.o?new ImageData(new Uint8ClampedArray(l.o.data),l.o.width,l.o.height):null,
  mask:l.mask?cloneCanvas(l.mask):null
 }));
 const activeIdx=active?layers.indexOf(active):-1;
 const selCopy=sel?sel.slice():null;
 const cropSrcCopy=cropSrc?{...cropSrc}:null;

 return function undoComplete(){
  const redoFn=makeCompleteDocUndo();
  isRestoringUndo=true;
  try{
   window._totoneCancelFxPreview?.(true);
   W=w0;H=h0;c.width=W;c.height=H;
   base=new ImageData(new Uint8ClampedArray(baseCopy),W,H);
   orig=new ImageData(new Uint8ClampedArray(origCopy),W,H);
   layers=layersCopy.map(l=>({
    ...l,
    cv:cloneCanvas(l.cv),
    d:l.d?new ImageData(new Uint8ClampedArray(l.d.data),l.d.width,l.d.height):null,
    o:l.o?new ImageData(new Uint8ClampedArray(l.o.data),l.o.width,l.o.height):null,
    mask:l.mask?cloneCanvas(l.mask):null
   }));
   active=activeIdx>=0&&activeIdx<layers.length?layers[activeIdx]:null;
   sel=selCopy?selCopy.slice():null;
   cropSrc=cropSrcCopy?{...cropSrcCopy}:null;
   outIm=null;fcache=null;cdirty=true;
   if(typeof SCR!=='undefined'&&SCR?.clear)SCR.clear();
   if(typeof updCropRestoreUI==='function')updCropRestoreUI();
   applyUiControls(uiSnap);
   if(typeof refreshLayers==='function')refreshLayers();
   if(typeof extract==='function')extract();
   if(typeof updInfo==='function')updInfo();
   if(typeof draw==='function')draw(true);
  }finally{
   isRestoringUndo=false;
  }
  return redoFn;
 };
}

function cloneCanvas(src){
 if(!src)return null;
 const cv=document.createElement('canvas');
 cv.width=src.width;cv.height=src.height;
 cv.getContext('2d').drawImage(src,0,0);
 return cv;
}

/* =====================================================================
   2. AUTO-CAPTURE EVERY UI EDIT INTO UNDO STACK (MOUSE, KEYBOARD, CLICK)
   ===================================================================== */
let pendingSliderBefore=null,pendingSliderEl=null,pendingSliderLen=0,sliderIdleTimer=0;
let lastStableUiSnap=null;

function isInsideTrackedPanel(el){
 if(!el||!el.closest)return false;
 if(el.closest('#lr-presets-browser'))return true;
 for(const pid of TRACKED_PANELS){
  if(el.closest('#'+pid))return true;
 }
 return false;
}

function snapshotDiffers(a,b){
 if(!a||!b)return false;
 if(a.tone?.cur!==b.tone?.cur||a.tone?.gradOn!==b.tone?.gradOn)return true;
 if(a.pressed?.['lr-bw']!==b.pressed?.['lr-bw']||a.pressed?.['lr-hdr']!==b.pressed?.['lr-hdr'])return true;
 const ka=Object.keys(a.vals||{});
 for(const k of ka){
  if(a.vals[k]?.v!==b.vals?.[k]?.v)return true;
 }
 if(a.filmSnap&&b.filmSnap){
  try{if(JSON.stringify(a.filmSnap)!==JSON.stringify(b.filmSnap))return true}catch{}
 }
 return false;
}

function findRangeFromTarget(t){
 if(!t)return null;
 if(t.matches?.('input[type="range"]'))return t;
 const lbl=t.closest?.('label');
 return lbl?lbl.querySelector('input[type="range"]'):null;
}

function beginSliderGesture(inp){
 if(isRestoringUndo||typeof base==='undefined'||!base)return;
 if(!inp||SKIP_IDS.has(inp.id)||!isInsideTrackedPanel(inp))return;
 if(pendingSliderEl===inp&&pendingSliderBefore)return;
 pendingSliderBefore=lastStableUiSnap||captureUiControls();
 pendingSliderEl=inp;
 pendingSliderLen=typeof undoStack!=='undefined'?undoStack.length:0;
}

function commitPendingSlider(){
 clearTimeout(sliderIdleTimer);
 if(!pendingSliderBefore||!pendingSliderEl)return;
 const before=pendingSliderBefore,lenBefore=pendingSliderLen;
 pendingSliderBefore=null;pendingSliderEl=null;
 if(isRestoringUndo||typeof pushU!=='function'||typeof undoStack==='undefined')return;
 const nowSnap=captureUiControls();
 // Only push if the control itself didn't already push an undo entry AND state actually changed
 if(undoStack.length===lenBefore&&snapshotDiffers(before,nowSnap)){
  pushU(makeFullLookUndo(before));
 }
 lastStableUiSnap=nowSnap;
}

// Capture before-state on pointerdown (track OR label), focusin, or keydown
document.addEventListener('pointerdown',e=>{
 const inp=findRangeFromTarget(e.target);
 if(inp){
  if(isRestoringUndo||typeof base==='undefined'||!base)return;
  if(!SKIP_IDS.has(inp.id)&&isInsideTrackedPanel(inp)){
   lastStableUiSnap=captureUiControls();
   beginSliderGesture(inp);
  }
 }
},true);
document.addEventListener('focusin',e=>{
 if(isRestoringUndo||typeof base==='undefined'||!base)return;
 const el=e.target;
 if(el?.matches?.('input[type="range"]')&&!SKIP_IDS.has(el.id)&&isInsideTrackedPanel(el)){
  lastStableUiSnap=captureUiControls();
 }
},true);
document.addEventListener('keydown',e=>{
 if(isRestoringUndo||typeof base==='undefined'||!base)return;
 const el=e.target;
 if(el?.matches?.('input[type="range"]')&&/^(Arrow|Page|Home|End)/.test(e.key)){
  if(!pendingSliderBefore)lastStableUiSnap=captureUiControls();
  beginSliderGesture(el);
 }
},true);
// Fallback for keyboard / programmatic input events without pointerdown
document.addEventListener('input',e=>{
 if(isRestoringUndo||typeof base==='undefined'||!base)return;
 const el=e.target;
 if(!el?.matches?.('input[type="range"]')||SKIP_IDS.has(el.id)||!isInsideTrackedPanel(el))return;
 if(!pendingSliderBefore)beginSliderGesture(el);
 clearTimeout(sliderIdleTimer);
 sliderIdleTimer=setTimeout(commitPendingSlider,450);
},true);
document.addEventListener('change',e=>{
 const el=e.target;
 if(el?.matches?.('input[type="range"]')&&pendingSliderEl===el){
  setTimeout(commitPendingSlider,15);
 }
},false);
window.addEventListener('pointerup',()=>setTimeout(commitPendingSlider,20),true);
window.addEventListener('keyup',e=>{
 if(pendingSliderEl&&/^(Arrow|Page|Home|End)/.test(e.key)){
  clearTimeout(sliderIdleTimer);
  sliderIdleTimer=setTimeout(commitPendingSlider,220);
 }
},true);
window.addEventListener('pointercancel',()=>{clearTimeout(sliderIdleTimer);pendingSliderBefore=null;pendingSliderEl=null},true);

// Capture before-state for checkboxes, selects, color pickers & preset/action clicks inside tracked panels
let pendingClickBefore=null,pendingClickLen=0;
document.addEventListener('pointerdown',e=>{
 if(isRestoringUndo||typeof base==='undefined'||!base)return;
 const t=e.target;
 const btn=t?.closest?.('button');
 if(btn&&isInsideTrackedPanel(btn)){
  // Skip navigation/search/non-destructive toggle buttons
  if(btn.closest('#pcat,#gp-cats,#psfx-cats,#pxcat,#sov-cats,.lr-pb-tabs,.lr-pb-ghead')||btn.id==='popout-presets-btn')return;
  pendingClickBefore=captureUiControls();
  pendingClickLen=typeof undoStack!=='undefined'?undoStack.length:0;
 }
},true);
document.addEventListener('click',e=>{
 if(!pendingClickBefore)return;
 const before=pendingClickBefore,lenBefore=pendingClickLen;
 pendingClickBefore=null;
 if(isRestoringUndo||typeof pushU!=='function'||typeof undoStack==='undefined')return;
 setTimeout(()=>{
  if(isRestoringUndo)return;
  if(undoStack.length===lenBefore&&snapshotDiffers(before,captureUiControls())){
   pushU(makeFullLookUndo(before));
  }
 },45);
},false);

// Select & Checkbox & Color changes
let lastControlState=null;
document.addEventListener('focusin',e=>{
 if(isRestoringUndo||typeof base==='undefined'||!base)return;
 const el=e.target;
 if(el&&(el.tagName==='SELECT'||el.type==='checkbox'||el.type==='color')&&!SKIP_IDS.has(el.id)&&isInsideTrackedPanel(el)){
  lastControlState={snap:captureUiControls(),len:typeof undoStack!=='undefined'?undoStack.length:0};
 }
},true);
document.addEventListener('change',e=>{
 if(isRestoringUndo||typeof base==='undefined'||!base||typeof pushU!=='function')return;
 const el=e.target;
 if(!el||SKIP_IDS.has(el.id)||!isInsideTrackedPanel(el))return;
 if(el.tagName==='SELECT'||el.type==='checkbox'||el.type==='color'){
  const prev=lastControlState;
  lastControlState=null;
  if(prev&&undoStack.length===prev.len&&snapshotDiffers(prev.snap,captureUiControls())){
   pushU(makeFullLookUndo(prev.snap));
  }
 }
},false);

/* =====================================================================
   3. TRUE FIRST-UPLOAD ORIGINAL RESET (100% COMPLETE & 100% UNDOABLE!)
   ===================================================================== */
function trueResetToOriginal(){
 if(typeof base==='undefined'||!base)return;
 // 1. Push a COMPLETE undoable snapshot (pixels + layers + every look control) BEFORE resetting!
 if(typeof pushU==='function')pushU(makeCompleteDocUndo());

 isRestoringUndo=true;
 try{
  // 2. Cancel all live FX / Fisheye / Adaptive Blur / Polaroid / Borders / Overlays / Masks / LUTs
  window._totoneCancelFxPreview?.(true);
  if(typeof window.resetPolaroidStudio==='function')window.resetPolaroidStudio(true);
  if(typeof window.resetAllMasks==='function'){try{window.resetAllMasks(false)}catch{}}

  // 3. Restore byte-for-byte first uploaded image!
  const st=window._totoneFirstUpload||window._totoneInitialStart;
  if(st&&st.data){
   W=st.W;H=st.H;c.width=W;c.height=H;
   base=new ImageData(new Uint8ClampedArray(st.data),W,H);
   orig=new ImageData(new Uint8ClampedArray(st.data),W,H);
   layers=[];active=null;sel=null;cropSrc=null;
   if(typeof updCropRestoreUI==='function')updCropRestoreUI();
   outIm=null;fcache=null;cdirty=true;
   if(typeof SCR!=='undefined'&&SCR?.clear)SCR.clear();
   if(typeof jit!=='undefined')jit=null;
   if(typeof zoomV!=='undefined'&&zoomV&&$('zoom')?.value!=='0')c.style.width=W*zoomV+'px';
   if(typeof tab!=='undefined'&&tab==='crop'&&typeof cropInit==='function'){CR=cropInit();if(typeof cropInfo==='function')cropInfo()}
  }

  // 4. Reset ALL look engines cleanly (Lightroom, Film, Curves, Wheels, HSL, Tone, Light, Pixel, Borders, LUT)
  if(typeof film!=='undefined'&&film?.reset)film.reset(true,false);
  if(typeof edits!=='undefined')edits=[];
  if(typeof maskIdx!=='undefined')maskIdx=-1;
  if(typeof drawEdits==='function')drawEdits();
  if(typeof cur!=='undefined')cur=-1;
  if($('str'))$('str').value='100';
  if($('reduce'))$('reduce').checked=false;
  if($('spl'))$('spl').checked=false;
  if($('gradient-enabled'))$('gradient-enabled').checked=false;

  // Reset B&W and HDR toggles cleanly
  for(const id of ['lr-bw','lr-hdr']){
   const btn=$(id);
   if(btn&&btn.getAttribute('aria-pressed')==='true'){
    btn.setAttribute('aria-pressed','false');
    btn.classList.remove('on');
   }
  }

  // Reset all Light & Lightroom sliders
  const zeroIds=['ab','ac','as','ah','at','av','ag','ap','sn','dt','gl','lr-exp','lr-con','lr-hi','lr-sh','lr-wh','lr-bl','lr-temp','lr-tint','lr-tex','lr-cla','lr-deh','lr-vib','lr-sat','film-angle','ps-skewx','ps-skewy','ps-persp'];
  zeroIds.forEach(id=>{
   const el=$(id);
   if(el){el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}))}
  });
  if($('lb'))$('lb').value='0';
  if($('lw'))$('lw').value='255';
  if($('lg'))$('lg').value='100';
  if($('ai'))$('ai').checked=false;
  if($('apx'))$('apx').value='1';
  if($('lr-wb'))$('lr-wb').value='custom';
  if(typeof pxo==='function')pxo();
  if(typeof setMapSettings==='function')setMapSettings();
  if(typeof setStops==='function')setStops(null,null,false);

  // Trigger secondary module resets without letting them push extra undo steps
  const savedLen=typeof undoStack!=='undefined'?undoStack.length:0;
  ['gp-reset','grade-reset','pc-reset','glint-reset','ov-reset','brd-clear','lut-clear'].forEach(id=>{
   const b=$(id);
   if(b&&!b.disabled)b.click();
  });
  if(typeof undoStack!=='undefined'&&undoStack.length>savedLen)undoStack.length=savedLen;

  // Clear active preset visual highlights across all browsers
  document.querySelectorAll('#psfx-grid button.on,#lr-recipes button.on,.lr-pb-card.on,.lr-pb-row.on').forEach(el=>el.classList.remove('on'));

  if(typeof syncAutoOutputs==='function')syncAutoOutputs();
  if(typeof window._totoneSyncSliderFills==='function')window._totoneSyncSliderFills();
  if(typeof refreshLayers==='function')refreshLayers();
  if(typeof extract==='function')extract();
  if(typeof updInfo==='function')updInfo();
  if(typeof showP==='function')showP($('q')?.value?.toLowerCase()||'');
  if(typeof syncActionStates==='function')syncActionStates();
  if(typeof draw==='function')draw(true);
 }finally{
  isRestoringUndo=false;
 }
 notify('Reset to original uploaded image (Ctrl+Z to undo)',1800);
}

window._totoneTrueReset=trueResetToOriginal;
window._totoneMakeCompleteUndo=makeCompleteDocUndo;

/* =====================================================================
   4. CLEAN-SLATE "START NEW PROJECT" (Auto-saves previous, wipes all state!)
   ===================================================================== */
async function startNewProject(opts={}){
 const hadDoc=typeof base!=='undefined'&&!!base;
 // 1. Silently preserve current project in Recent Sessions before wiping
 if(hadDoc&&!opts.skipSave&&typeof window._totoneSaveSessionNow==='function'){
  try{await window._totoneSaveSessionNow()}catch{}
 }
 isRestoringUndo=true;
 try{
  // 2. Cancel all live previews, overlays, RAW linear buffer, Polaroid, Masks, Pages
  window._totoneCancelFxPreview?.(true);
  if(typeof window.resetPolaroidStudio==='function')window.resetPolaroidStudio(true);
  if(typeof window.resetAllMasks==='function'){try{window.resetAllMasks(false)}catch{}}
  window._totoneClearRawState?.();
  window._totoneAstro?.resetMaster?.();
  window._totoneResetPages?.();
  ['asc-stage-overlay','mos-stage-overlay','layer-float-bar','brush-exit-bar','split-handle'].forEach(id=>{
   const el=$(id);if(el)el.hidden=true;
  });
  document.body.classList.remove('zen-view');

  // 3. Reset all look controls & secondary modules cleanly
  if(typeof film!=='undefined'&&film?.reset)film.reset(true,false);
  if(typeof edits!=='undefined')edits=[];
  if(typeof maskIdx!=='undefined')maskIdx=-1;
  if(typeof drawEdits==='function')drawEdits();
  if(typeof cur!=='undefined')cur=-1;
  if($('str'))$('str').value='100';
  if($('reduce'))$('reduce').checked=false;
  if($('spl'))$('spl').checked=false;
  if($('gradient-enabled'))$('gradient-enabled').checked=false;
  for(const id of ['lr-bw','lr-hdr']){
   const btn=$(id);
   if(btn){btn.setAttribute('aria-pressed','false');btn.classList.remove('on')}
  }
  const zeroIds=['ab','ac','as','ah','at','av','ag','ap','sn','dt','gl','lr-exp','lr-con','lr-hi','lr-sh','lr-wh','lr-bl','lr-temp','lr-tint','lr-tex','lr-cla','lr-deh','lr-vib','lr-sat','film-angle','ps-skewx','ps-skewy','ps-persp'];
  zeroIds.forEach(id=>{
   const el=$(id);
   if(el){el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}))}
  });
  if($('lb'))$('lb').value='0';
  if($('lw'))$('lw').value='255';
  if($('lg'))$('lg').value='100';
  if($('ai'))$('ai').checked=false;
  if($('apx'))$('apx').value='1';
  if($('lr-wb'))$('lr-wb').value='custom';
  if(typeof pxo==='function')pxo();
  if(typeof setMapSettings==='function')setMapSettings();
  if(typeof setStops==='function')setStops(null,null,false);
  ['gp-reset','grade-reset','pc-reset','glint-reset','ov-reset','brd-clear','lut-clear'].forEach(id=>{
   const b=$(id);if(b&&!b.disabled)b.click();
  });
  document.querySelectorAll('#psfx-grid button.on,#lr-recipes button.on,.lr-pb-card.on,.lr-pb-row.on').forEach(el=>el.classList.remove('on'));

  // 4. Wipe active document & canvas completely
  if(typeof base!=='undefined')base=null;
  if(typeof orig!=='undefined')orig=null;
  if(typeof outIm!=='undefined')outIm=null;
  if(typeof fcache!=='undefined')fcache=null;
  if(typeof W!=='undefined')W=0;
  if(typeof H!=='undefined')H=0;
  window._totoneFirstUpload=null;
  window._totoneInitialStart=null;
  if(typeof layers!=='undefined')layers=[];
  if(typeof active!=='undefined')active=null;
  if(typeof sel!=='undefined')sel=null;
  if(typeof cropSrc!=='undefined')cropSrc=null;
  if(typeof undoStack!=='undefined')undoStack=[];
  if(typeof redoS!=='undefined')redoS=[];
  if(typeof versions!=='undefined')versions=[];
  if(typeof projectTitle!=='undefined')projectTitle='Untitled';
  if($('top-proj-name'))$('top-proj-name').value='Untitled';
  if($('project-name'))$('project-name').value='Untitled';
  if($('file'))$('file').value='';
  if(typeof updCropRestoreUI==='function')updCropRestoreUI();
  if(typeof SCR!=='undefined'&&SCR?.clear)SCR.clear();
  if(typeof c!=='undefined'&&c){
   c.width=0;c.height=0;c.style.display='none';c.style.width='';
  }
  if(typeof refreshLayers==='function')refreshLayers();
  if(typeof updInfo==='function')updInfo();
  if(typeof syncActionStates==='function')syncActionStates();
  if(typeof syncAutoOutputs==='function')syncAutoOutputs();
  if(typeof window._totoneSyncSliderFills==='function')window._totoneSyncSliderFills();
 }finally{
  isRestoringUndo=false;
 }

 // 5. Detach session ID & refresh Home Continue Editing gallery
 window._totoneResetSession?.();

 // 6. Return cleanly to Homepage (or open New Blank Canvas dialog if requested)
 const emp=$('empty');
 if(emp){emp.hidden=false;emp.style.display=''}
 window._totoneOpenHome?.();
 if(opts.openNewCanvas){
  setTimeout(()=>$('new-canvas-open')?.click(),60);
 }else if(!opts.silent){
  notify(hadDoc?'Started new project (previous saved to Continue editing)':'Ready for a new project',2200);
 }
}
window._totoneStartNewProject=startNewProject;

// Global Ctrl+Shift+N shortcut to start a fresh project anytime
window.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.shiftKey&&(e.key==='N'||e.key==='n')&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')){
  e.preventDefault();
  startNewProject();
 }
});

function wireTrueResetAndUndo(){
 // Override #rlook and #hdr-reset-look cleanly in capture phase so there's ONE complete, undoable reset!
 for(const id of ['rlook','hdr-reset-look']){
  const el=$(id);if(!el)continue;
  el.addEventListener('click',e=>{
   e.preventDefault();
   e.stopImmediatePropagation();
   trueResetToOriginal();
  },true);
 }
 // Also sync slider fills right after Undo / Redo clicks!
 for(const id of ['undo','redo']){
  $(id)?.addEventListener('click',()=>{
   setTimeout(()=>{
    if(typeof syncAutoOutputs==='function')syncAutoOutputs();
    if(typeof window._totoneSyncSliderFills==='function')window._totoneSyncSliderFills();
   },20);
  });
 }
 // Keep #hdr-reset-look enabled/disabled synced with whether an image is loaded
 const syncHdrReset=()=>{
  const btn=$('hdr-reset-look');
  if(btn)btn.disabled=!(typeof base!=='undefined'&&!!base);
 };
 setInterval(syncHdrReset,600);
 syncHdrReset();
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wireTrueResetAndUndo);
else wireTrueResetAndUndo();
})();
