// Totone v9.3.0 Document, Physical Print Size (NZ/ISO + US), Layer Crop, Presentation Slides & .DOCX/.PDF Suite
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const notify=(m,ms=1600)=>{if(typeof showToast==='function')showToast(m,ms)};

 // Exact real-world paper, print, NZ/ISO metric, US, and presentation dimensions (in cm)
 const PAPERS={
  a4:{name:'A4 (21.0 x 29.7 cm)',wCm:21.0,hCm:29.7,twW:11906,twH:16838,pdf:'a4'},
  a5:{name:'A5 (14.8 x 21.0 cm)',wCm:14.8,hCm:21.0,twW:8391,twH:11906,pdf:'a5'},
  a3:{name:'A3 (29.7 x 42.0 cm)',wCm:29.7,hCm:42.0,twW:16838,twH:23811,pdf:'a3'},
  a6:{name:'A6 Postcard (10.5 x 14.8 cm)',wCm:10.5,hCm:14.8,twW:5953,twH:8391,pdf:[105,148]},
  b5:{name:'B5 Book (17.6 x 25.0 cm)',wCm:17.6,hCm:25.0,twW:9978,twH:14173,pdf:[176,250]},
  dl:{name:'DL Flyer (9.9 x 21.0 cm)',wCm:9.9,hCm:21.0,twW:5613,twH:11906,pdf:[99,210]},
  nzcard:{name:'NZ/AU Card (9.0 x 5.5 cm)',wCm:9.0,hCm:5.5,twW:5102,twH:3118,pdf:[90,55]},
  letter:{name:'US Letter (8.5 x 11 in)',wCm:21.59,hCm:27.94,twW:12240,twH:15840,pdf:'letter'},
  legal:{name:'US Legal (8.5 x 14 in)',wCm:21.59,hCm:35.56,twW:12240,twH:20160,pdf:'legal'},
  tabloid:{name:'US Tabloid (11 x 17 in)',wCm:27.94,hCm:43.18,twW:15840,twH:24480,pdf:[279.4,431.8]},
  uscard:{name:'US Card (3.5 x 2 in)',wCm:8.89,hCm:5.08,twW:5040,twH:2880,pdf:[88.9,50.8]},
  slide16x9:{name:'16:9 Slide (33.9 x 19.1 cm)',wCm:33.87,hCm:19.05,twW:19200,twH:10800,pdf:[338.7,190.5]},
  slide4x3:{name:'4:3 Slide (25.4 x 19.1 cm)',wCm:25.4,hCm:19.05,twW:14400,twH:10800,pdf:[254,190.5]},
  p10x15:{name:'6 x 4 in Photo (6 H x 4 W)',wCm:10.16,hCm:15.24,twW:5760,twH:8640,pdf:[101.6,152.4]},
  p13x18:{name:'13 x 18 cm (5 x 7 in)',wCm:12.7,hCm:17.78,twW:7200,twH:10080,pdf:[127,177.8]},
  p20x25:{name:'20 x 25 cm (8 x 10 in)',wCm:20.32,hCm:25.4,twW:11520,twH:14400,pdf:[203.2,254]},
  cd:{name:'12 x 12 cm CD / Album',wCm:12.0,hCm:12.0,twW:6803,twH:6803,pdf:[120,120]},
  vinyl:{name:'30.5 x 30.5 cm Vinyl (12 in)',wCm:30.48,hCm:30.48,twW:17280,twH:17280,pdf:[304.8,304.8]}
 };

 // Active physical document metadata — ALWAYS authoritative regardless of core.js 1400px workingScale!
 window._totoneDocMeta=null;
 let showPrintMargins=false;
 let printMarginCm=1.5;
 let physGridMode='off'; // 'off' | 'cm' | 'in'

 function getActiveDocMeta(){
  if(typeof W==='undefined'||typeof H==='undefined'||!W||!H){
   return {id:'a4',name:'A4',wCm:21.0,hCm:29.7};
  }
  const ratio=W/H;
  // If we have stored docMeta whose aspect ratio still matches the current canvas, trust it 100%!
  if(window._totoneDocMeta){
   const mr=window._totoneDocMeta.wCm/Math.max(0.01,window._totoneDocMeta.hCm);
   if(Math.abs(mr-ratio)<0.03)return window._totoneDocMeta;
  }
  // Smart aspect-ratio auto-detection (works at ANY pixel working size: 990px, 1240px, 1400px, 2480px!)
  if(Math.abs(ratio-4/6)<0.015)return {id:'p10x15',name:'6 x 4 in Photo (6H x 4W)',wCm:10.16,hCm:15.24};
  if(Math.abs(ratio-6/4)<0.015)return {id:'p10x15',name:'4 x 6 in Landscape',wCm:15.24,hCm:10.16};
  if(Math.abs(ratio-21/29.7)<0.015)return {id:'a4',name:'A4 Portrait',wCm:21.0,hCm:29.7};
  if(Math.abs(ratio-29.7/21)<0.015)return {id:'a4',name:'A4 Landscape',wCm:29.7,hCm:21.0};
  if(Math.abs(ratio-8.5/11)<0.015)return {id:'letter',name:'US Letter',wCm:21.59,hCm:27.94};
  if(Math.abs(ratio-11/8.5)<0.015)return {id:'letter',name:'US Letter Landscape',wCm:27.94,hCm:21.59};
  if(Math.abs(ratio-16/9)<0.02)return {id:'slide16x9',name:'16:9 Presentation',wCm:33.87,hCm:19.05};
  if(Math.abs(ratio-1)<0.01)return {id:'cd',name:'Square (12 x 12 cm)',wCm:12.0,hCm:12.0};
  // Fallback: assume 21 cm width for portrait or 29.7 cm width for landscape
  const wCm=ratio>=1?29.7:21.0;
  return {id:'custom',name:`Custom (${(wCm/ratio).toFixed(1)} H x ${wCm.toFixed(1)} W cm)`,wCm,hCm:+(wCm/ratio).toFixed(2)};
 }
 window._totoneGetDocMeta=getActiveDocMeta;

 function toCm(val,unit){
  const v=parseFloat(val)||0;
  if(unit==='in')return v*2.54;
  if(unit==='mm')return v/10;
  return v;
 }
 function fromCm(cm,unit){
  if(unit==='in')return cm/2.54;
  if(unit==='mm')return cm*10;
  return cm;
 }

 // Live physical size badge formatter called by core.js drawHandles()! (H x W format)
 window._totoneFormatLayerSize=function(l){
  if(!l||!l.cv||typeof W==='undefined'||!W)return '';
  const dm=getActiveDocMeta();
  const pxPerCm=W/Math.max(0.1,dm.wCm);
  const wCm=(l.cv.width*(1-(l.cl||0)-(l.cr||0))*l.s)/pxPerCm;
  const hCm=(l.cv.height*(1-(l.ct||0)-(l.cb||0))*l.s)/pxPerCm;
  return `${hCm.toFixed(1)} (H) x ${wCm.toFixed(1)} (W) cm (${(hCm/2.54).toFixed(2)} x ${(wCm/2.54).toFixed(2)} in)`;
 };

 // Live Physical cm/in Measuring Ruler Grid + Print Margin Guides renderer called by core.js!
 window._totoneDrawDocGuides=function(ctx,k){
  if(typeof W==='undefined'||!W||!H)return;
  const dm=getActiveDocMeta();
  const pxPerCm=W/Math.max(0.1,dm.wCm);

  if(physGridMode==='cm'||physGridMode==='in'){
   const isIn=physGridMode==='in';
   const unitLabel=isIn?'in':'cm';
   const majorStepPx=isIn?pxPerCm*2.54:pxPerCm;
   const minorDiv=isIn?4:2; // 0.25 in or 0.5 cm subdivisions
   const minorStepPx=majorStepPx/minorDiv;
   const totalU_W=isIn?dm.wCm/2.54:dm.wCm;
   const totalU_H=isIn?dm.hCm/2.54:dm.hCm;
   const rulerStrip=Math.max(18*k,16*k);
   // Skip every other number if ruler ticks get crowded
   const labelEvery=majorStepPx<22*k?2:1;

   ctx.save();
   ctx.globalCompositeOperation='source-over';
   ctx.globalAlpha=1;
   ctx.setLineDash([]);
   // 1. Minor grid lines (0.5 cm / 0.25 in) - high-contrast dual stroke so visible on dark & light photos!
   if(minorStepPx>=8*k){
    ctx.strokeStyle='rgba(0,0,0,0.22)';
    ctx.lineWidth=1.3*k;
    ctx.beginPath();
    for(let x=minorStepPx;x<W;x+=minorStepPx){ctx.moveTo(x,0);ctx.lineTo(x,H)}
    for(let y=minorStepPx;y<H;y+=minorStepPx){ctx.moveTo(0,y);ctx.lineTo(W,y)}
    ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,0.22)';
    ctx.lineWidth=0.75*k;
    ctx.stroke();
   }
   // 2. Major 1 cm / 1 in grid lines - crisp dual-contrast stroke visible on pitch-black & pure-white!
   ctx.strokeStyle='rgba(0,0,0,0.45)';
   ctx.lineWidth=2.0*k;
   ctx.beginPath();
   for(let x=majorStepPx;x<W;x+=majorStepPx){ctx.moveTo(x,0);ctx.lineTo(x,H)}
   for(let y=majorStepPx;y<H;y+=majorStepPx){ctx.moveTo(0,y);ctx.lineTo(W,y)}
   ctx.stroke();
   ctx.strokeStyle='rgba(255,255,255,0.58)';
   ctx.lineWidth=1.0*k;
   ctx.stroke();

   // 3. Crisp translucent ruler bars along top & left canvas edges
   ctx.fillStyle='rgba(15,23,42,0.82)';
   ctx.fillRect(0,0,W,rulerStrip);
   ctx.fillRect(0,rulerStrip,rulerStrip,Math.max(0,H-rulerStrip));

   ctx.strokeStyle='rgba(255,255,255,0.45)';
   ctx.fillStyle='#f1f5f9';
   ctx.font=`600 ${Math.round(10*k)}px ui-monospace,Consolas,monospace`;
   ctx.textBaseline='top';
   ctx.textAlign='left';
   ctx.fillText(unitLabel,3*k,3*k);

   // Top ruler ticks + numbers (Width)
   const maxCols=Math.ceil(totalU_W);
   for(let u=0;u<=maxCols;u++){
    const x=u*majorStepPx;
    if(x>W+1)break;
    ctx.beginPath();ctx.moveTo(x,rulerStrip*0.42);ctx.lineTo(x,rulerStrip);ctx.stroke();
    if(u>0&&u%labelEvery===0&&x>rulerStrip+4*k&&x<W-12*k){
     ctx.fillText(String(u),x+3*k,3*k);
    }
    // Half tick
    const hx=x+majorStepPx*0.5;
    if(hx<W&&majorStepPx>=18*k){ctx.beginPath();ctx.moveTo(hx,rulerStrip*0.68);ctx.lineTo(hx,rulerStrip);ctx.stroke()}
   }

   // Left ruler ticks + numbers (Height)
   const maxRows=Math.ceil(totalU_H);
   for(let u=0;u<=maxRows;u++){
    const y=u*majorStepPx;
    if(y>H+1)break;
    ctx.beginPath();ctx.moveTo(rulerStrip*0.42,y);ctx.lineTo(rulerStrip,y);ctx.stroke();
    if(u>0&&u%labelEvery===0&&y>rulerStrip+4*k&&y<H-10*k){
     ctx.save();
     ctx.translate(2*k,y+3*k);
     ctx.fillText(String(u),0,0);
     ctx.restore();
    }
    const hy=y+majorStepPx*0.5;
    if(hy<H&&majorStepPx>=18*k){ctx.beginPath();ctx.moveTo(rulerStrip*0.68,hy);ctx.lineTo(rulerStrip,hy);ctx.stroke()}
   }

   // Bottom-right physical canvas size badge
   const badge=`${totalU_H.toFixed(1)} (H) x ${totalU_W.toFixed(1)} (W) ${unitLabel}  [1 ${unitLabel} grid]`;
   ctx.font=`600 ${Math.round(11*k)}px system-ui,sans-serif`;
   const bw=ctx.measureText(badge).width+14*k,bh=20*k;
   ctx.fillStyle='rgba(15,23,42,0.86)';
   ctx.fillRect(Math.max(rulerStrip+4*k,W-bw-8*k),Math.max(rulerStrip+4*k,H-bh-8*k),bw,bh);
   ctx.fillStyle='#e2e8f0';ctx.textBaseline='middle';
   ctx.fillText(badge,Math.max(rulerStrip+4*k,W-bw-8*k)+7*k,Math.max(rulerStrip+4*k,H-bh-8*k)+bh/2);
   ctx.restore();
  }

  if(!showPrintMargins)return;
  const mPx=printMarginCm*pxPerCm;
  ctx.save();
  ctx.strokeStyle='rgba(37,99,235,0.55)';
  ctx.lineWidth=1.2*k;
  ctx.setLineDash([6*k,4*k]);
  ctx.strokeRect(mPx,mPx,Math.max(10,W-mPx*2),Math.max(10,H-mPx*2));
  ctx.setLineDash([]);
  const txt=`${dm.name} (${dm.hCm.toFixed(1)} H x ${dm.wCm.toFixed(1)} W cm) - ${printMarginCm} cm margin`;
  ctx.font=`600 ${Math.round(11*k)}px system-ui,sans-serif`;
  const tw=ctx.measureText(txt).width+12*k,th=18*k;
  ctx.fillStyle='rgba(15,23,42,0.82)';ctx.fillRect(mPx,Math.max(2,mPx-th-4*k),tw,th);
  ctx.fillStyle='#e2e8f0';ctx.textBaseline='middle';ctx.fillText(txt,mPx+6*k,Math.max(2,mPx-th-4*k)+th/2);
  ctx.restore();
 };

 // ============================================================
 // 1. SCREEN CALIBRATION & TRUE 1:1 REAL-WORLD SCALE + ZOOM LOCK
 // ============================================================
 const CAL_KEY='totone_px_per_cm';
 let pxPerCm=parseFloat(localStorage.getItem(CAL_KEY))||(96/2.54);
 let zoomLocked=false;

 function saveCalibration(val){
  pxPerCm=Math.max(15,Math.min(140,val));
  try{localStorage.setItem(CAL_KEY,String(pxPerCm.toFixed(3)))}catch{}
  updateCalUI();
 }
 function updateCalUI(){
  const card=$('ps-cal-card');if(card)card.style.width=Math.round(8.56*pxPerCm)+'px';
  const slider=$('ps-cal-slider');if(slider)slider.value=Math.round(pxPerCm*10)/10;
  const out=$('ps-cal-val');if(out)out.textContent=`${(pxPerCm*2.54).toFixed(0)} PPI (${pxPerCm.toFixed(1)} px/cm)`;
 }

 function applyRealWorldScale(){
  if(typeof base==='undefined'||!base||!W||!H){notify('Open or create a document first');return}
  const dm=getActiveDocMeta();
  const targetCssW=dm.wCm*pxPerCm;
  const z=Math.max(0.08,Math.min(6,targetCssW/W));
  const zoomSel=$('zoom'),zc=$('zc');
  if(zoomSel&&zc){
   zc.value=String(z);zc.textContent=`1:1 (${Math.round(z*100)}%)`;zc.hidden=false;
   zoomSel.value=String(z);zoomSel.dispatchEvent(new Event('change',{bubbles:true}));
  }
  const hudVal=$('hud-zoom-val');
  if(hudVal)hudVal.textContent=`1:1 (${Math.round(z*100)}%)`;
  notify(`1:1 Actual Size: ${dm.wCm.toFixed(1)} x ${dm.hCm.toFixed(1)} cm on screen`);
 }
 window._totoneRealScale=applyRealWorldScale;

 function setZoomLock(on){
  zoomLocked=!!on;
  const b1=$('hud-zlock'),b2=$('ps-zlock-btn');
  if(b1){b1.classList.toggle('on',zoomLocked);b1.setAttribute('aria-pressed',String(zoomLocked));b1.textContent=zoomLocked?'Zoom Locked':'Lock Zoom'}
  if(b2){b2.classList.toggle('on',zoomLocked);b2.textContent=zoomLocked?'Zoom Lock: ON':'Zoom Lock: OFF'}
  notify(zoomLocked?'Zoom locked - scroll wheel zoom disabled':'Zoom unlocked',1300);
 }
 window._totoneToggleZoomLock=()=>setZoomLock(!zoomLocked);

 $('stage')?.addEventListener('wheel',e=>{
  if(zoomLocked){e.preventDefault();e.stopImmediatePropagation()}
 },{capture:true,passive:false});
 $('hud-zlock')?.addEventListener('click',()=>setZoomLock(!zoomLocked));
 $('hud-actual')?.addEventListener('click',applyRealWorldScale);

 function setPhysGridMode(mode){
  physGridMode=mode||'off';
  const hudBtn=$('hud-cmgrid'),sel=$('ps-grid-mode');
  if(sel)sel.value=physGridMode;
  if(hudBtn){
   const on=physGridMode!=='off';
   hudBtn.classList.toggle('on',on);
   hudBtn.setAttribute('aria-pressed',String(on));
   hudBtn.textContent=physGridMode==='cm'?'cm Grid':physGridMode==='in'?'in Grid':'cm Grid';
  }
  if(typeof base!=='undefined'&&base){
   if(typeof draw==='function')draw(true);
   if(typeof render==='function')render(true);
  }
  if(physGridMode==='cm')notify('1 cm measuring grid & ruler ON (click again for inches)',1400);
  else if(physGridMode==='in')notify('1 inch measuring grid & ruler ON (click again for off)',1400);
  else notify('Measuring grid OFF',1100);
 }
 window._totoneSetPhysGrid=setPhysGridMode;
 $('hud-cmgrid')?.addEventListener('click',()=>{
  const next=physGridMode==='off'?'cm':physGridMode==='cm'?'in':'off';
  setPhysGridMode(next);
 });
 $('ps-grid-mode')?.addEventListener('change',e=>setPhysGridMode(e.target.value));

 // ============================================================
 // 2. EXACT PHYSICAL LAYER RESIZE + 1-CLICK RATIO CROP + PLACEMENT
 // ============================================================
 let lastEditedAxis='h';
 function setPsStatus(msg){
  const el=$('ps-status');if(el)el.textContent=msg||'';
 }
 function ensureTargetLayer(){
  if(typeof active!=='undefined'&&active&&active.cv)return active;
  if(typeof layers!=='undefined'&&layers.length){
   active=layers[layers.length-1];
   return active;
  }
  if(typeof base!=='undefined'&&base&&W&&H){
   if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('all'));
   const cv=document.createElement('canvas');cv.width=W;cv.height=H;
   const d=new ImageData(new Uint8ClampedArray(base.data),W,H);
   cv.getContext('2d').putImageData(d,0,0);
   const l={name:'Photo Layer',cv,d,o:null,lk:false,sh:null,ol:null,x:W/2,y:H/2,s:1,r:0,op:1,bm:'source-over',fl:false,vis:true,cl:0,ct:0,cr:0,cb:0};
   layers.push(l);active=l;
   // Fill background crisp white when lifting base photo for resizing
   const bgCv=document.createElement('canvas');bgCv.width=W;bgCv.height=H;
   const bgG=bgCv.getContext('2d');bgG.fillStyle='#ffffff';bgG.fillRect(0,0,W,H);
   base=bgG.getImageData(0,0,W,H);
   return active;
  }
  return null;
 }

 function updateLayerPhysicalReadout(fillInputs=false){
  const dm=getActiveDocMeta();
  const dInfo=$('ps-doc-active');
  if(dInfo)dInfo.textContent=`Active Document: ${dm.name} (${dm.hCm.toFixed(1)} H x ${dm.wCm.toFixed(1)} W cm / ${(dm.hCm/2.54).toFixed(2)} H x ${(dm.wCm/2.54).toFixed(2)} W in)`;
  const el=$('ps-l-cur');
  const tgt=(typeof active!=='undefined'&&active&&active.cv)?active:(typeof layers!=='undefined'&&layers.length?layers[layers.length-1]:null);
  if(!tgt||!W){
   if(el)el.textContent='Open a photo or add an image layer to resize it in cm or inches.';
   return;
  }
  const pxPerDocCm=W/Math.max(0.1,dm.wCm);
  const cw=(tgt.cv.width*(1-(tgt.cl||0)-(tgt.cr||0))*tgt.s)/pxPerDocCm;
  const ch=(tgt.cv.height*(1-(tgt.ct||0)-(tgt.cb||0))*tgt.s)/pxPerDocCm;
  if(el)el.textContent=`Selected layer: ${ch.toFixed(2)} (H) x ${cw.toFixed(2)} (W) cm (${(ch/2.54).toFixed(2)} H x ${(cw/2.54).toFixed(2)} W in)`;
  if(fillInputs){
   const u=$('ps-l-unit')?.value||'cm';
   if($('ps-l-h'))$('ps-l-h').value=fromCm(ch,u).toFixed(2);
   if($('ps-l-w'))$('ps-l-w').value=fromCm(cw,u).toFixed(2);
  }
  // Keep inline Layers -> Transform exact size bar synced too
  const iu=$('lsz-unit')?.value||'cm';
  if($('lsz-h')&&document.activeElement!==$('lsz-h'))$('lsz-h').value=fromCm(ch,iu).toFixed(1);
  if($('lsz-w')&&document.activeElement!==$('lsz-w'))$('lsz-w').value=fromCm(cw,iu).toFixed(1);
 }

 function resizeLayerToExact(rawH,rawW,unit,lock,closeDialog=false){
  const tgt=ensureTargetLayer();
  if(!tgt||!tgt.cv||!W){setPsStatus('Open or create a document first.');notify('Open or create a document first');return}
  const dm=getActiveDocMeta();
  let thCm=toCm(rawH,unit),twCm=toCm(rawW,unit);
  if(thCm<=0&&twCm<=0){setPsStatus('Enter a valid height or width.');return}
  const pxPerDocCm=W/Math.max(0.1,dm.wCm);
  const visW=Math.max(1,tgt.cv.width*(1-(tgt.cl||0)-(tgt.cr||0)));
  const visH=Math.max(1,tgt.cv.height*(1-(tgt.ct||0)-(tgt.cb||0)));
  if(lock){
   if(lastEditedAxis==='h'&&thCm>0){twCm=thCm*(visW/visH)}
   else if(twCm>0){thCm=twCm*(visH/visW)}
   else if(thCm>0){twCm=thCm*(visW/visH)}
  }
  const targetPxW=Math.max(4,twCm*pxPerDocCm);
  const targetPxH=Math.max(4,thCm*pxPerDocCm);
  if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
  if(lock){
   const scH=targetPxH/visH,scW=targetPxW/visW;
   tgt.s=Math.max(0.01,lastEditedAxis==='h'?scH:scW);
  }else{
   const nw=Math.max(4,Math.round(targetPxW)),nh=Math.max(4,Math.round(targetPxH));
   const sx=Math.round((tgt.cl||0)*tgt.cv.width),sy=Math.round((tgt.ct||0)*tgt.cv.height);
   const ncv=document.createElement('canvas');ncv.width=nw;ncv.height=nh;
   ncv.getContext('2d').drawImage(tgt.cv,sx,sy,Math.round(visW),Math.round(visH),0,0,nw,nh);
   tgt.cv=ncv;tgt.d=ncv.getContext('2d').getImageData(0,0,nw,nh);
   tgt.cl=0;tgt.cr=0;tgt.ct=0;tgt.cb=0;
   tgt.o=null;tgt.sil=null;tgt.gc=null;tgt.tnc=null;tgt.s=1;
  }
  if($('bs'))$('bs').value=Math.max(3,Math.min(400,Math.round(tgt.s*100)));
  if(typeof refreshLayers==='function')refreshLayers();
  if(typeof draw==='function')draw();
  updateLayerPhysicalReadout(true);
  const msg=`Resized layer to ${thCm.toFixed(1)} (H) x ${twCm.toFixed(1)} (W) cm (${(thCm/2.54).toFixed(2)} x ${(twCm/2.54).toFixed(2)} in)`;
  setPsStatus(msg);
  if(closeDialog&&dlg?.open)dlg.close();
  notify(msg,1800);
 }

 function resizeActiveLayerPhysical(){
  const unit=$('ps-l-unit')?.value||'cm';
  const lock=$('ps-l-lock')?.checked!==false;
  resizeLayerToExact($('ps-l-h')?.value,$('ps-l-w')?.value,unit,lock,true);
 }

 // 1-Click Layer Aspect-Ratio Crop (1:1, 4:5, 3:2, 16:9, A4, Reset)
 function cropActiveLayerRatio(targetRatio){
  if(typeof active==='undefined'||!active||!active.cv){notify('Select a layer first');return}
  if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
  if(!targetRatio){
   if(typeof window._totoneResetLayerCrop==='function')window._totoneResetLayerCrop(active);
   else{active.cl=0;active.cr=0;active.ct=0;active.cb=0}
  }else{
   // If previously baked-cropped, restore original before applying new ratio so repeated ratio clicks don't shrink cumulatively!
   if(active.cropOrig&&typeof window._totoneResetLayerCrop==='function')window._totoneResetLayerCrop(active);
   const iw=active.cv.width,ih=active.cv.height,curR=iw/Math.max(1,ih);
   if(curR>targetRatio){
    const keepW=(ih*targetRatio)/iw,trim=(1-keepW)/2;
    active.cl=trim;active.cr=trim;active.ct=0;active.cb=0;
   }else{
    const keepH=(iw/targetRatio)/ih,trim=(1-keepH)/2;
    active.cl=0;active.cr=0;active.ct=trim;active.cb=trim;
   }
   if(typeof window._totoneCommitLayerCrop==='function')window._totoneCommitLayerCrop(active,true);
  }
  if(typeof refreshLayers==='function')refreshLayers();
  if(typeof draw==='function')draw(true);
  updateLayerPhysicalReadout();
 }
 document.querySelectorAll('#lcrop-ratios [data-lcr]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const v=btn.dataset.lcr;
   if(v==='reset')cropActiveLayerRatio(0);
   else if(v==='1:1')cropActiveLayerRatio(1);
   else if(v==='4:5')cropActiveLayerRatio(4/5);
   else if(v==='3:2')cropActiveLayerRatio(3/2);
   else if(v==='16:9')cropActiveLayerRatio(16/9);
   else if(v==='a4')cropActiveLayerRatio(21/29.7);
  });
 });

 // Quick Layer Document Placement (Center, Fit to Margins, Top-Left Margin, Fill Page)
 function placeLayerOnDoc(mode){
  if(typeof active==='undefined'||!active||!active.cv||!W||!H){notify('Select a layer first');return}
  const dm=getActiveDocMeta();
  const pxPerDocCm=W/Math.max(0.1,dm.wCm);
  const mPx=printMarginCm*pxPerDocCm;
  if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
  const visW=active.cv.width*(1-(active.cl||0)-(active.cr||0));
  const visH=active.cv.height*(1-(active.ct||0)-(active.cb||0));
  if(mode==='center'){active.x=W/2;active.y=H/2}
  else if(mode==='margin-tl'){active.x=mPx+(visW*active.s)/2;active.y=mPx+(visH*active.s)/2}
  else if(mode==='fit-margin'){
   active.s=Math.min((W-mPx*2)/Math.max(1,visW),(H-mPx*2)/Math.max(1,visH));
   active.x=W/2;active.y=H/2;
  }else if(mode==='fill-page'){
   active.s=Math.max(W/Math.max(1,visW),H/Math.max(1,visH));
   active.x=W/2;active.y=H/2;
  }
  if(typeof refreshLayers==='function')refreshLayers();
  if(typeof draw==='function')draw(true);
  updateLayerPhysicalReadout();
 }
 document.querySelectorAll('#ps-place-bar [data-plm]').forEach(b=>b.addEventListener('click',()=>placeLayerOnDoc(b.dataset.plm)));

 // ============================================================
 // 3. CREATE / RESIZE PHYSICAL DOCUMENTS & BACKGROUND CONTROLS
 // ============================================================
 function setDocumentBgColor(hex){
  if(typeof base==='undefined'||!base||!W||!H){notify('Open or create a document first');return}
  if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const g=cv.getContext('2d');
  if(hex==='transparent')g.clearRect(0,0,W,H);
  else{g.fillStyle=hex;g.fillRect(0,0,W,H)}
  base=g.getImageData(0,0,W,H);
  if(typeof draw==='function')draw(true);
  notify(hex==='transparent'?'Set transparent background':'Updated document background');
 }

 function setLayerAsBackground(){
  if(typeof active==='undefined'||!active||!active.cv||typeof base==='undefined'||!base){notify('Select an image layer first');return}
  if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const g=cv.getContext('2d');
  const iw=active.cv.width,ih=active.cv.height,sc=Math.max(W/iw,H/ih),dw=iw*sc,dh=ih*sc;
  g.drawImage(active.cv,(W-dw)/2,(H-dh)/2,dw,dh);
  base=g.getImageData(0,0,W,H);
  const idx=layers.indexOf(active);if(idx>=0)layers.splice(idx,1);
  active=layers[layers.length-1]||null;
  if(typeof refreshLayers==='function')refreshLayers();
  if(typeof draw==='function')draw(true);
  notify('Set image as document background');
 }
 window._totoneSetLayerAsBg=setLayerAsBackground;

 async function createPhysicalDoc(wCm,hCm,label,bgCol='#ffffff',resizeCurrent=false){
  if(wCm<0.5||hCm<0.5){notify('Enter valid physical dimensions');return}
  // Ensure working max-size supports crisp high-res documents (at least 2000px if user left it at 1400px)
  const mxSel=$('mx');
  if(mxSel&&+mxSel.value<2000){mxSel.value='2000'}
  const dpi=+$('ps-d-dpi')?.value||300;
  const rawW=Math.round((wCm/2.54)*dpi),rawH=Math.round((hCm/2.54)*dpi);
  const cap=Math.min(1,2480/Math.max(rawW,rawH));
  const pw=Math.max(64,Math.round(rawW*cap)),ph=Math.max(64,Math.round(rawH*cap));

  const cv=document.createElement('canvas');cv.width=pw;cv.height=ph;
  const g=cv.getContext('2d');
  if(resizeCurrent&&typeof base!=='undefined'&&base){
   const src=document.createElement('canvas');src.width=W;src.height=H;
   src.getContext('2d').putImageData(base,0,0);
   g.drawImage(src,0,0,pw,ph);
  }else{
   g.fillStyle=bgCol||'#ffffff';g.fillRect(0,0,pw,ph);
  }
  const blob=await new Promise(res=>cv.toBlob(res,'image/png'));
  if(blob&&typeof load==='function'){
   const fname=(label||`doc-${wCm.toFixed(1)}x${hCm.toFixed(1)}cm`).replace(/[^a-z0-9_-]+/gi,'-').toLowerCase()+'.png';
   await load(new File([blob],fname,{type:'image/png'}));
   window._totoneDocMeta={id:'custom',name:label||`${wCm.toFixed(1)} x ${hCm.toFixed(1)} cm`,wCm,hCm};
   if($('top-proj-name'))$('top-proj-name').value=label||`${wCm.toFixed(1)} x ${hCm.toFixed(1)} cm`;
   updateLayerPhysicalReadout();
   notify(`${resizeCurrent?'Resized to':'Created'} ${label||`${wCm.toFixed(1)} x ${hCm.toFixed(1)} cm`} (${wCm.toFixed(1)} x ${hCm.toFixed(1)} cm)`);
  }
 }

 // ============================================================
 // 4. DOCUMENT & PRESENTATION SLIDE TEMPLATES + FULLSCREEN PRESENT (F5)
 // ============================================================
 function addDocTextLayer(text,opts){
  if(typeof newTextLayer!=='function')return;
  const l=newTextLayer({
   t:text,f:opts.f||'Inter',sz:opts.sz||56,w:opts.w||700,c:opts.c||'#111827',
   al:opts.al||'left',wrap:opts.wrap||Math.round(W*0.8),lh:opts.lh||125
  });
  if(l){l.x=opts.x??W/2;l.y=opts.y??H/2;l.s=1}
  return l;
 }
 function addDocShapeLayer(w,h,fill,x,y,name,rad=12){
  const cv=document.createElement('canvas');cv.width=Math.max(4,Math.round(w));cv.height=Math.max(4,Math.round(h));
  const g=cv.getContext('2d');
  g.fillStyle=fill;
  const r=Math.min(rad,cv.width/2,cv.height/2);
  g.beginPath();g.moveTo(r,0);g.arcTo(cv.width,0,cv.width,cv.height,r);g.arcTo(cv.width,cv.height,0,cv.height,r);
  g.arcTo(0,cv.height,0,0,r);g.arcTo(0,0,cv.width,0,r);g.closePath();g.fill();
  const ld=g.getImageData(0,0,cv.width,cv.height);
  const l={cv,d:ld,o:null,lk:false,sh:null,ol:null,x:Math.round(x),y:Math.round(y),s:1,r:0,op:1,bm:'source-over',fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,name};
  layers.push(l);active=l;return l;
 }

 async function buildDocOrSlideTemplate(id){
  const isSlide=id.startsWith('slide-');
  const darkSlide=id==='slide-title-dark'||id==='slide-stat';
  if(isSlide){
   await createPhysicalDoc(33.87,19.05,'16:9 Presentation',darkSlide?'#12141a':'#ffffff',false);
  }else{
   await createPhysicalDoc(21.0,29.7,'A4 Document','#ffffff',false);
  }
  if(id==='doc-cover'){
   addDocShapeLayer(W*0.86,H*0.44,'#e5e7eb',W/2,H*0.32,'Cover Photo Frame',14);
   addDocShapeLayer(W*0.18,H*0.008,'#2563eb',W*0.16,H*0.60,'Accent Bar',4);
   addDocTextLayer('PROJECT REPORT\n2026 EDITION',{sz:Math.round(W*0.068),w:800,c:'#0f172a',x:W*0.48,y:H*0.70,wrap:Math.round(W*0.82)});
   addDocTextLayer('Prepared by Avery  |  A4 Document (21 x 29.7 cm)',{sz:Math.round(W*0.024),w:500,c:'#64748b',x:W*0.48,y:H*0.84,wrap:Math.round(W*0.82)});
  }else if(id==='doc-twocol'){
   addDocTextLayer('DOCUMENT HEADING',{sz:Math.round(W*0.052),w:800,c:'#0f172a',x:W*0.48,y:H*0.10,wrap:Math.round(W*0.84)});
   addDocShapeLayer(W*0.40,H*0.30,'#e2e8f0',W*0.28,H*0.34,'Left Photo Box',10);
   addDocShapeLayer(W*0.40,H*0.30,'#e2e8f0',W*0.72,H*0.34,'Right Photo Box',10);
   addDocTextLayer('Section One\nDouble-click any text to edit your notes, captions, or summary right on the A4 page.',{sz:Math.round(W*0.024),w:500,c:'#334155',x:W*0.28,y:H*0.64,wrap:Math.round(W*0.38)});
   addDocTextLayer('Section Two\nDrop images onto the canvas and click Exact Size (cm / in) to size them accurately.',{sz:Math.round(W*0.024),w:500,c:'#334155',x:W*0.72,y:H*0.64,wrap:Math.round(W*0.38)});
  }else if(id==='doc-photo-sheet'){
   addDocShapeLayer(W*0.82,H*0.66,'#f1f5f9',W/2,H*0.42,'Main Print Frame',8);
   addDocTextLayer('PHOTOGRAPH TITLE',{sz:Math.round(W*0.038),w:700,c:'#0f172a',al:'center',x:W/2,y:H*0.82,wrap:Math.round(W*0.8)});
   addDocTextLayer('Location, Date, Camera & Notes',{sz:Math.round(W*0.022),w:400,c:'#64748b',al:'center',x:W/2,y:H*0.88,wrap:Math.round(W*0.8)});
  }else if(id==='slide-title-dark'){
   addDocShapeLayer(W*0.08,H*0.012,'#3b82f6',W*0.12,H*0.34,'Accent Line',4);
   addDocTextLayer('Presentation Title',{sz:Math.round(W*0.062),w:800,c:'#f8fafc',x:W*0.48,y:H*0.48,wrap:Math.round(W*0.80)});
   addDocTextLayer('Subtitle, speaker name, and date',{sz:Math.round(W*0.024),w:400,c:'#94a3b8',x:W*0.48,y:H*0.64,wrap:Math.round(W*0.80)});
  }else if(id==='slide-split'){
   addDocShapeLayer(W*0.44,H*0.82,'#e2e8f0',W*0.26,H*0.50,'Slide Image Frame',14);
   addDocTextLayer('Key Highlights',{sz:Math.round(W*0.044),w:800,c:'#0f172a',x:W*0.74,y:H*0.24,wrap:Math.round(W*0.42)});
   addDocTextLayer('1. First main point goes here\n\n2. Second supporting insight\n\n3. Clear takeaway for the audience',{sz:Math.round(W*0.024),w:500,c:'#334155',x:W*0.74,y:H*0.55,wrap:Math.round(W*0.42)});
  }else if(id==='slide-stat'){
   addDocTextLayer('98.4%',{sz:Math.round(W*0.14),w:900,c:'#38bdf8',al:'center',x:W/2,y:H*0.40,wrap:Math.round(W*0.8)});
   addDocTextLayer('Customer satisfaction across all launches in 2026',{sz:Math.round(W*0.028),w:500,c:'#e2e8f0',al:'center',x:W/2,y:H*0.68,wrap:Math.round(W*0.72)});
  }else if(id==='slide-3cards'){
   addDocTextLayer('Three-Part Comparison',{sz:Math.round(W*0.042),w:800,c:'#0f172a',al:'center',x:W/2,y:H*0.14,wrap:Math.round(W*0.8)});
   [0.19,0.50,0.81].forEach((cx,i)=>{
    addDocShapeLayer(W*0.27,H*0.60,'#f1f5f9',W*cx,H*0.56,`Card ${i+1}`,14);
    addDocTextLayer(`Option 0${i+1}\n\nAdd your key details and metrics here.`,{sz:Math.round(W*0.022),w:600,c:'#1e293b',al:'center',x:W*cx,y:H*0.54,wrap:Math.round(W*0.23)});
   });
  }
  if(typeof refreshLayers==='function')refreshLayers();
  if(typeof draw==='function')draw(true);
  dlg?.close();
 }

 // Fullscreen Presentation Mode (F5)
 function launchFullscreenPresent(){
  const src=$('c');if(!src||!src.width){notify('Create or open a slide first');return}
  let ov=document.getElementById('totone-present-ov');
  if(ov)ov.remove();
  ov=document.createElement('div');
  ov.id='totone-present-ov';
  ov.style.cssText='position:fixed;inset:0;z-index:9999;background:#000;display:flex;align-items:center;justify-content:center;flex-direction:column';
  const img=document.createElement('img');
  img.src=src.toDataURL('image/png');
  img.style.cssText='max-width:100vw;max-height:100vh;object-fit:contain';
  const hint=document.createElement('div');
  hint.style.cssText='position:fixed;bottom:16px;right:18px;padding:6px 12px;border-radius:8px;background:rgba(20,22,28,.8);color:#e2e8f0;font:12px system-ui,sans-serif';
  hint.textContent='Press Esc or click to exit presentation';
  ov.append(img,hint);
  document.body.appendChild(ov);
  if(ov.requestFullscreen)ov.requestFullscreen().catch(()=>{});
  const exit=()=>{
   if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
   ov.remove();window.removeEventListener('keydown',onKey);
  };
  const onKey=e=>{if(e.key==='Escape')exit()};
  ov.addEventListener('click',exit);
  window.addEventListener('keydown',onKey);
 }
 window._totonePresentDeck=launchFullscreenPresent;

 // ============================================================
 // 5. EXPORT ONTO WORD (.DOCX), EXACT-SIZE .PDF & DIRECT PRINT
 // ============================================================
 async function ensureJSZip(){
  if(window.JSZip)return window.JSZip;
  if(typeof loadExtScript==='function'){try{await loadExtScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js')}catch{}}
  return window.JSZip||null;
 }
 async function ensureJsPDF(){
  if(window.jspdf?.jsPDF)return window.jspdf.jsPDF;
  if(typeof loadExtScript==='function'){try{await loadExtScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js')}catch{}}
  return window.jspdf?.jsPDF||null;
 }
 let previewSrcCache=null,previewSrcTime=0;
 function getExportCompositeCanvas(){
  const src=$('c');if(!src||!src.width||!src.height)return null;
  const cv=document.createElement('canvas');cv.width=src.width;cv.height=src.height;
  cv.getContext('2d').drawImage(src,0,0);return cv;
 }
 function getFastPreviewCanvas(){
  const src=$('c');if(!src||!src.width||!src.height)return null;
  const now=Date.now();
  if(previewSrcCache&&now-previewSrcTime<1200)return previewSrcCache;
  const sc=Math.min(1,420/Math.max(src.width,src.height));
  const cv=document.createElement('canvas');
  cv.width=Math.max(1,Math.round(src.width*sc));
  cv.height=Math.max(1,Math.round(src.height*sc));
  cv.getContext('2d').drawImage(src,0,0,cv.width,cv.height);
  previewSrcCache=cv;previewSrcTime=now;
  return cv;
 }
 function triggerBlobDownload(blob,filename){
  const u=URL.createObjectURL(blob);
  const a=document.createElement('a');a.download=filename;a.href=u;a.click();
  setTimeout(()=>URL.revokeObjectURL(u),6000);
 }

 async function exportExactWordDocx(opts){
  const src=getExportCompositeCanvas();if(!src){notify('Open or create an image first');return}
  const JSZip=await ensureJSZip();if(!JSZip){notify('Could not load JSZip for .docx export');return}
  const paper=PAPERS[opts.paper]||PAPERS.a4;
  const pgW=opts.landscape?paper.twH:paper.twW,pgH=opts.landscape?paper.twW:paper.twH;
  const pgWcm=opts.landscape?paper.hCm:paper.wCm,pgHcm=opts.landscape?paper.wCm:paper.hCm;
  const wCm=Math.max(0.5,Math.min(pgWcm-0.5,opts.wCm)),hCm=Math.max(0.5,Math.min(pgHcm-0.5,opts.hCm));
  const cx=Math.round(wCm*360000),cy=Math.round(hCm*360000);
  const bgHex=(opts.pageBg||'#ffffff').replace('#','').toUpperCase(),hasBg=bgHex!=='FFFFFF';
  const align=opts.pos==='left'?'left':'center';
  const pngBlob=await new Promise(res=>src.toBlob(res,'image/png'));
  const pngBuf=await pngBlob.arrayBuffer();
  const copies=opts.pos==='tile'?Math.max(1,Math.floor((pgWcm-1.5)/(wCm+0.4))*Math.floor((pgHcm-1.5)/(hCm+0.4))):1;
  const imgRun=`<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="1" name="Totone Image"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="image.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId1" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  let bodyRuns='';for(let i=0;i<Math.min(24,copies);i++)bodyRuns+=imgRun+(copies>1?'<w:r><w:t xml:space="preserve">  </w:t></w:r>':'');
  const docXml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${hasBg?`<w:background w:color="${bgHex}"/>`:''}<w:body><w:p><w:pPr><w:jc w:val="${align}"/></w:pPr>${bodyRuns}</w:p><w:sectPr><w:pgSz w:w="${pgW}" w:h="${pgH}"${opts.landscape?' w:orient="landscape"':''}/><w:pgMar w:top="567" w:right="567" w:bottom="567" w:left="567"/></w:sectPr></w:body></w:document>`;
  const settingsXml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${hasBg?'<w:displayBackgroundShape/>':''}</w:settings>`;
  const contentTypes=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/></Types>`;
  const rootRels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const docRels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image1.png"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/></Relationships>`;
  const zip=new JSZip();
  zip.file('[Content_Types].xml',contentTypes);zip.file('_rels/.rels',rootRels);zip.file('word/document.xml',docXml);
  zip.file('word/settings.xml',settingsXml);zip.file('word/_rels/document.xml.rels',docRels);zip.file('word/media/image1.png',pngBuf);
  const outBlob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
  const baseName=($('top-proj-name')?.value||'totone-print').replace(/[^a-z0-9_-]+/gi,'-').toLowerCase();
  triggerBlobDownload(outBlob,`${baseName}-${wCm.toFixed(1)}x${hCm.toFixed(1)}cm.docx`);
  notify(`Exported Word .DOCX (${wCm.toFixed(1)} x ${hCm.toFixed(1)} cm on ${paper.name})`);
 }

 async function exportExactPrintPdf(opts){
  const src=getExportCompositeCanvas();if(!src){notify('Open or create an image first');return}
  const jsPDF=await ensureJsPDF();if(!jsPDF){notify('Could not load jsPDF for .pdf export');return}
  const paper=PAPERS[opts.paper]||PAPERS.a4;
  const pdf=new jsPDF({orientation:opts.landscape?'landscape':'portrait',unit:'mm',format:paper.pdf});
  const pgW=pdf.internal.pageSize.getWidth(),pgH=pdf.internal.pageSize.getHeight();
  const bg=opts.pageBg||'#ffffff';
  if(bg.toLowerCase()!=='#ffffff'){const n=parseInt(bg.replace('#',''),16)||0;pdf.setFillColor((n>>16)&255,(n>>8)&255,n&255);pdf.rect(0,0,pgW,pgH,'F')}
  const wMm=Math.max(5,Math.min(pgW-4,opts.wCm*10)),hMm=Math.max(5,Math.min(pgH-4,opts.hCm*10));
  const imgUrl=src.toDataURL('image/png');
  if(opts.pos==='tile'){
   const gap=4,margin=8,cols=Math.max(1,Math.floor((pgW-margin*2+gap)/(wMm+gap))),rows=Math.max(1,Math.floor((pgH-margin*2+gap)/(hMm+gap)));
   const sx=(pgW-(cols*wMm+(cols-1)*gap))/2,sy=(pgH-(rows*hMm+(rows-1)*gap))/2;
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)pdf.addImage(imgUrl,'PNG',sx+c*(wMm+gap),sy+r*(hMm+gap),wMm,hMm);
  }else if(opts.pos==='left')pdf.addImage(imgUrl,'PNG',10,10,wMm,hMm);
  else if(opts.pos==='top-center')pdf.addImage(imgUrl,'PNG',(pgW-wMm)/2,10,wMm,hMm);
  else if(opts.pos==='custom')pdf.addImage(imgUrl,'PNG',Math.max(0,opts.xCm*10),Math.max(0,opts.yCm*10),wMm,hMm);
  else pdf.addImage(imgUrl,'PNG',(pgW-wMm)/2,(pgH-hMm)/2,wMm,hMm);
  const baseName=($('top-proj-name')?.value||'totone-print').replace(/[^a-z0-9_-]+/gi,'-').toLowerCase();
  pdf.save(`${baseName}-${opts.wCm.toFixed(1)}x${opts.hCm.toFixed(1)}cm.pdf`);
  notify(`Exported Print PDF (${opts.wCm.toFixed(1)} x ${opts.hCm.toFixed(1)} cm at 100% scale)`);
 }

 function renderPrintPagePreview(){
  const pv=$('exd-preview');if(!pv)return;
  const opts=readExDocOpts(),paper=PAPERS[opts.paper]||PAPERS.a4;
  const pgW=opts.landscape?paper.hCm:paper.wCm,pgH=opts.landscape?paper.wCm:paper.hCm;
  const sc=220/pgH;pv.width=Math.max(80,Math.round(pgW*sc));pv.height=Math.max(80,Math.round(pgH*sc));
  const g=pv.getContext('2d');g.fillStyle=opts.pageBg||'#ffffff';g.fillRect(0,0,pv.width,pv.height);
  const src=getFastPreviewCanvas(),wPx=Math.min(pv.width-4,opts.wCm*sc),hPx=Math.min(pv.height-4,opts.hCm*sc);
  const drawOne=(x,y)=>{if(src)g.drawImage(src,x,y,wPx,hPx);else{g.fillStyle='#3b82f6';g.fillRect(x,y,wPx,hPx)}g.strokeStyle='rgba(37,99,235,0.65)';g.lineWidth=1;g.strokeRect(x,y,wPx,hPx)};
  if(opts.pos==='tile'){
   const gap=0.4*sc,m=0.8*sc,cols=Math.max(1,Math.floor((pv.width-m*2+gap)/(wPx+gap))),rows=Math.max(1,Math.floor((pv.height-m*2+gap)/(hPx+gap)));
   const sx=(pv.width-(cols*wPx+(cols-1)*gap))/2,sy=(pv.height-(rows*hPx+(rows-1)*gap))/2;
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)drawOne(sx+c*(wPx+gap),sy+r*(hPx+gap));
  }else if(opts.pos==='left')drawOne(1*sc,1*sc);
  else if(opts.pos==='top-center')drawOne((pv.width-wPx)/2,1*sc);
  else if(opts.pos==='custom')drawOne(Math.max(0,opts.xCm*sc),Math.max(0,opts.yCm*sc));
  else drawOne((pv.width-wPx)/2,(pv.height-hPx)/2);
 }

 function printExactNow(opts){
  const src=getExportCompositeCanvas();if(!src){notify('Open or create an image first');return}
  const paper=PAPERS[opts.paper]||PAPERS.a4;
  const pgW=opts.landscape?paper.hCm:paper.wCm,pgH=opts.landscape?paper.wCm:paper.hCm;
  const imgUrl=src.toDataURL('image/png');
  let imgsHtml='';
  if(opts.pos==='tile'){
   const cols=Math.max(1,Math.floor((pgW-1.6+0.4)/(opts.wCm+0.4))),rows=Math.max(1,Math.floor((pgH-1.6+0.4)/(opts.hCm+0.4)));
   const sx=(pgW-(cols*opts.wCm+(cols-1)*0.4))/2,sy=(pgH-(rows*opts.hCm+(rows-1)*0.4))/2;
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)imgsHtml+=`<img src="${imgUrl}" style="position:absolute;left:${(sx+c*(opts.wCm+0.4)).toFixed(2)}cm;top:${(sy+r*(opts.hCm+0.4)).toFixed(2)}cm;width:${opts.wCm.toFixed(2)}cm;height:${opts.hCm.toFixed(2)}cm;object-fit:fill">`;
  }else{
   let lx=(pgW-opts.wCm)/2,ty=(pgH-opts.hCm)/2;
   if(opts.pos==='left'){lx=1;ty=1}else if(opts.pos==='top-center'){ty=1}else if(opts.pos==='custom'){lx=opts.xCm;ty=opts.yCm}
   imgsHtml=`<img src="${imgUrl}" style="position:absolute;left:${lx.toFixed(2)}cm;top:${ty.toFixed(2)}cm;width:${opts.wCm.toFixed(2)}cm;height:${opts.hCm.toFixed(2)}cm;object-fit:fill">`;
  }
  const win=window.open('','_blank','width=860,height=960');
  if(!win){notify('Allow pop-ups to open the print sheet');return}
  win.document.write(`<!DOCTYPE html><html><head><title>Totone Exact Print</title><style>@page{size:${pgW}cm ${pgH}cm;margin:0}*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{width:${pgW}cm;height:${pgH}cm;background:${opts.pageBg||'#ffffff'};position:relative;overflow:hidden}</style></head><body>${imgsHtml}<script>window.onload=()=>{setTimeout(()=>{window.print()},180)}<\/script></body></html>`);
  win.document.close();
 }

 // ============================================================
 // 6. WIRE DIALOG, TEMPLATES, CALIBRATION & SHARE HANDLERS
 // ============================================================
 const dlg=$('printsize-dialog');
 function openPrintStudio(){
  if(!dlg)return;
  setPsStatus('');
  updateLayerPhysicalReadout(true);
  updateCalUI();
  if(!dlg.open)dlg.showModal();
 }
 window._totoneOpenPrintStudio=openPrintStudio;

 $('ps-close')?.addEventListener('click',()=>dlg?.close());
 $('ps-open-btn')?.addEventListener('click',openPrintStudio);
 $('ps-l-apply')?.addEventListener('click',resizeActiveLayerPhysical);
 $('ps-l-unit')?.addEventListener('change',()=>updateLayerPhysicalReadout(true));

 // Inline Quick Exact Size (Layers -> Transform sidebar)
 $('lsz-h')?.addEventListener('input',()=>{
  lastEditedAxis='h';
  if(typeof active!=='undefined'&&active?.cv){
   const visW=active.cv.width*(1-(active.cl||0)-(active.cr||0)),visH=active.cv.height*(1-(active.ct||0)-(active.cb||0));
   const v=parseFloat($('lsz-h').value)||0;if($('lsz-w'))$('lsz-w').value=(v*(visW/Math.max(1,visH))).toFixed(1);
  }
 });
 $('lsz-w')?.addEventListener('input',()=>{
  lastEditedAxis='w';
  if(typeof active!=='undefined'&&active?.cv){
   const visW=active.cv.width*(1-(active.cl||0)-(active.cr||0)),visH=active.cv.height*(1-(active.ct||0)-(active.cb||0));
   const v=parseFloat($('lsz-w').value)||0;if($('lsz-h'))$('lsz-h').value=(v*(visH/Math.max(1,visW))).toFixed(1);
  }
 });
 $('lsz-unit')?.addEventListener('change',()=>updateLayerPhysicalReadout(false));
 $('lsz-apply')?.addEventListener('click',()=>{
  resizeLayerToExact($('lsz-h')?.value,$('lsz-w')?.value,$('lsz-unit')?.value||'cm',true,false);
 });
 $('llist')?.addEventListener('click',()=>setTimeout(()=>updateLayerPhysicalReadout(false),30));
 $('c')?.addEventListener('pointerup',()=>setTimeout(()=>updateLayerPhysicalReadout(false),40));

 $('ps-l-w')?.addEventListener('input',()=>{
  lastEditedAxis='w';
  if($('ps-l-lock')?.checked&&typeof active!=='undefined'&&active?.cv){
   const visW=active.cv.width*(1-(active.cl||0)-(active.cr||0)),visH=active.cv.height*(1-(active.ct||0)-(active.cb||0));
   const v=parseFloat($('ps-l-w').value)||0;if($('ps-l-h'))$('ps-l-h').value=(v*(visH/Math.max(1,visW))).toFixed(2);
  }
 });
 $('ps-l-h')?.addEventListener('input',()=>{
  lastEditedAxis='h';
  if($('ps-l-lock')?.checked&&typeof active!=='undefined'&&active?.cv){
   const visW=active.cv.width*(1-(active.cl||0)-(active.cr||0)),visH=active.cv.height*(1-(active.ct||0)-(active.cb||0));
   const v=parseFloat($('ps-l-h').value)||0;if($('ps-l-w'))$('ps-l-w').value=(v*(visW/Math.max(1,visH))).toFixed(2);
  }
 });

 // Paper & Presentation Size chips (NZ/ISO + US + Slides + Covers)
 document.querySelectorAll('#ps-paper-chips [data-pp]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const p=PAPERS[btn.dataset.pp];if(!p)return;
   const u=$('ps-d-unit')?.value||'cm',land=$('ps-d-orient')?.value==='landscape';
   const w=land?p.hCm:p.wCm,h=land?p.wCm:p.hCm;
   if($('ps-d-w'))$('ps-d-w').value=fromCm(w,u).toFixed(2);
   if($('ps-d-h'))$('ps-d-h').value=fromCm(h,u).toFixed(2);
   dlg.dataset.selPaperName=p.name;
  });
 });
 $('ps-d-orient')?.addEventListener('change',()=>{
  const w=$('ps-d-w'),h=$('ps-d-h');
  if(w&&h){const tmp=w.value;w.value=h.value;h.value=tmp}
 });
 $('ps-d-new')?.addEventListener('click',()=>{
  const u=$('ps-d-unit')?.value||'cm';
  createPhysicalDoc(toCm($('ps-d-w')?.value,u),toCm($('ps-d-h')?.value,u),dlg?.dataset.selPaperName||'','#ffffff',false);
 });
 $('ps-d-resize')?.addEventListener('click',()=>{
  const u=$('ps-d-unit')?.value||'cm';
  createPhysicalDoc(toCm($('ps-d-w')?.value,u),toCm($('ps-d-h')?.value,u),dlg?.dataset.selPaperName||'','#ffffff',true);
 });
 $('ps-d-setmeta')?.addEventListener('click',()=>{
  const u=$('ps-d-unit')?.value||'cm';
  const wCm=toCm($('ps-d-w')?.value,u),hCm=toCm($('ps-d-h')?.value,u);
  if(wCm<0.5||hCm<0.5)return;
  window._totoneDocMeta={id:'custom',name:dlg?.dataset.selPaperName||`${wCm.toFixed(1)} x ${hCm.toFixed(1)} cm`,wCm,hCm};
  updateLayerPhysicalReadout();
  if(typeof draw==='function')draw(true);
  notify(`Document scale set to ${wCm.toFixed(1)} x ${hCm.toFixed(1)} cm`);
 });

 // Print margins overlay toggle
 $('ps-margins-on')?.addEventListener('change',e=>{
  showPrintMargins=!!e.target.checked;
  if(typeof draw==='function')draw(true);
 });
 $('ps-margin-cm')?.addEventListener('input',e=>{
  printMarginCm=parseFloat(e.target.value)||1.5;
  const o=e.target.nextElementSibling;if(o)o.textContent=printMarginCm.toFixed(1)+' cm';
  if(showPrintMargins&&typeof draw==='function')draw(true);
 });

 // Document & Presentation Slide Templates
 document.querySelectorAll('#ps-doc-tpls [data-dtpl]').forEach(btn=>{
  btn.addEventListener('click',()=>buildDocOrSlideTemplate(btn.dataset.dtpl));
 });
 $('ps-present-btn')?.addEventListener('click',()=>{dlg?.close();launchFullscreenPresent()});
 window.addEventListener('keydown',e=>{
  if(e.key==='F5'&&typeof base!=='undefined'&&base&&!e.ctrlKey){e.preventDefault();launchFullscreenPresent()}
 });

 // Document background swatches
 document.querySelectorAll('#ps-bg-swatches [data-docbg]').forEach(btn=>btn.addEventListener('click',()=>setDocumentBgColor(btn.dataset.docbg)));
 $('ps-bg-custom')?.addEventListener('input',e=>setDocumentBgColor(e.target.value));
 $('ps-set-layer-bg')?.addEventListener('click',setLayerAsBackground);

 // Screen calibration
 $('ps-diag-apply')?.addEventListener('click',()=>{
  const diag=parseFloat($('ps-diag-in')?.value)||15.6;
  const ppi=Math.hypot(window.screen.width,window.screen.height)/Math.max(5,diag);
  saveCalibration(ppi/2.54);
  notify(`Calibrated for ${diag}" screen (${Math.round(ppi)} PPI)`);
 });
 $('ps-cal-slider')?.addEventListener('input',e=>saveCalibration(parseFloat(e.target.value)||37.8));
 $('ps-actual-btn')?.addEventListener('click',()=>{applyRealWorldScale();dlg?.close()});
 $('ps-zlock-btn')?.addEventListener('click',()=>setZoomLock(!zoomLocked));

 // Export Dialog Print Sheet controls
 function readExDocOpts(){
  const unit=$('exd-unit')?.value||'cm';
  return {
   paper:$('exd-paper')?.value||'a4',landscape:$('exd-orient')?.value==='landscape',
   pageBg:$('exd-bg')?.value||'#ffffff',pos:$('exd-pos')?.value||'center',
   xCm:parseFloat($('exd-x')?.value)||2,yCm:parseFloat($('exd-y')?.value)||2,
   wCm:toCm($('exd-w')?.value||12,unit),hCm:toCm($('exd-h')?.value||12,unit)
  };
 }
 ['exd-paper','exd-orient','exd-bg','exd-pos','exd-w','exd-h','exd-unit','exd-x','exd-y'].forEach(id=>{
  $(id)?.addEventListener('input',renderPrintPagePreview);
  $(id)?.addEventListener('change',()=>{
   if($('exd-custom-xy'))$('exd-custom-xy').hidden=$('exd-pos')?.value!=='custom';
   renderPrintPagePreview();
  });
 });
 $('ex-print-doc-box')?.addEventListener('toggle',e=>{if(e.target.open){previewSrcCache=null;renderPrintPagePreview()}});
 $('exd-w')?.addEventListener('input',()=>{if($('exd-lock')?.checked&&typeof W!=='undefined'&&W&&H){const v=parseFloat($('exd-w').value)||0;if($('exd-h'))$('exd-h').value=(v*(H/W)).toFixed(2)}renderPrintPagePreview()});
 $('exd-h')?.addEventListener('input',()=>{if($('exd-lock')?.checked&&typeof W!=='undefined'&&W&&H){const v=parseFloat($('exd-h').value)||0;if($('exd-w'))$('exd-w').value=(v*(W/H)).toFixed(2)}renderPrintPagePreview()});
 $('exd-print-now')?.addEventListener('click',()=>printExactNow(readExDocOpts()));
 $('exd-docx-btn')?.addEventListener('click',()=>exportExactWordDocx(readExDocOpts()));
 $('exd-pdf-btn')?.addEventListener('click',()=>exportExactPrintPdf(readExDocOpts()));

 // Consolidated Quick Export Presets (all 7 presets in one single handler)
 document.querySelectorAll('#ex-quick-presets [data-exp]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const p=btn.dataset.exp,f=$('exf'),s=$('exs'),q=$('exq'),limOn=$('ex-limit-on'),limVal=$('ex-limit-val'),limUnit=$('ex-limit-unit');
   if(!f||!s||!q)return;
   if(p==='superhq'){f.value='png';s.value='2';q.value=100;if(limOn)limOn.checked=false}
   else if(p==='print'){f.value='png';s.value='1';q.value=100;if(limOn)limOn.checked=false}
   else if(p==='whatsapp'){f.value='jpg';s.value='-2048';q.value=94;if(limOn)limOn.checked=false}
   else if(p==='email'){f.value='jpg';s.value='-2048';q.value=88;if(limOn)limOn.checked=true;if(limVal)limVal.value='1.9';if(limUnit)limUnit.value='MB'}
   else if(p==='discord'){f.value='webp';s.value='-2048';q.value=88;if(limOn)limOn.checked=true;if(limVal)limVal.value='9.5';if(limUnit)limUnit.value='MB'}
   else if(p==='ig'){f.value='jpg';s.value='-2048';q.value=95;if(limOn)limOn.checked=false}
   else if(p==='web'){f.value='webp';s.value='-2048';q.value=82;if(limOn)limOn.checked=false}
   [f,s,q,limOn].forEach(el=>el?.dispatchEvent(new Event('change',{bubbles:true})));
   q.dispatchEvent(new Event('input',{bubbles:true}));
   notify('Export preset: '+btn.textContent);
  });
 });

 // Quick Share Bar
 async function getShareFile(mime='image/png',ext='png'){
  const src=getExportCompositeCanvas();if(!src)return null;
  const blob=await new Promise(res=>src.toBlob(res,mime,0.94));
  const name=($('exn')?.value||'totone-image').replace(/[^a-z0-9_-]+/gi,'-')+'.'+ext;
  return new File([blob],name,{type:mime});
 }
 $('ex-share-native')?.addEventListener('click',async()=>{
  const file=await getShareFile('image/png','png');if(!file)return;
  if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:file.name});return}catch{}}
  triggerBlobDownload(file,file.name);notify('Saved image ready to share');
 });
 $('ex-share-wa')?.addEventListener('click',async()=>{
  const file=await getShareFile('image/jpeg','jpg');if(!file)return;
  if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:file.name});return}catch{}}
  triggerBlobDownload(file,file.name);
  window.open('https://web.whatsapp.com/','_blank','noopener');notify('Saved WhatsApp HD photo - drop it into your chat');
 });
 $('ex-share-email')?.addEventListener('click',async()=>{
  const file=await getShareFile('image/jpeg','jpg');if(!file)return;
  triggerBlobDownload(file,file.name);
  location.href=`mailto:?subject=${encodeURIComponent(file.name.replace(/\.[^.]+$/,''))}&body=${encodeURIComponent('Attached is my edited image ('+file.name+').')}`;
  notify('Downloaded photo and opened Email draft');
 });

 // Wire homepage A4/A5/A3/Letter/Slide buttons to store exact physical docMeta!
 document.querySelectorAll('[data-qphys]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const p=PAPERS[btn.dataset.qphys];if(!p)return;
   createPhysicalDoc(p.wCm,p.hCm,p.name,'#ffffff',false);
  });
 });

 updateCalUI();
})();
