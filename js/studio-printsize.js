// Totone v9.1.0 Physical Print Size, 1:1 Screen Scale, Zoom Lock, Document Background & Exact-Size .DOCX/.PDF Exporter
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const notify=(m,ms=1600)=>{if(typeof showToast==='function')showToast(m,ms)};

 const PAPERS={
  a4:{name:'A4 (21 x 29.7 cm)',wCm:21.0,hCm:29.7,twW:11906,twH:16838,pdf:'a4'},
  letter:{name:'US Letter (8.5 x 11 in)',wCm:21.59,hCm:27.94,twW:12240,twH:15840,pdf:'letter'},
  a5:{name:'A5 (14.8 x 21 cm)',wCm:14.8,hCm:21.0,twW:8391,twH:11906,pdf:'a5'},
  a3:{name:'A3 (29.7 x 42 cm)',wCm:29.7,hCm:42.0,twW:16838,twH:23811,pdf:'a3'},
  p4x6:{name:'4 x 6 in Photo',wCm:10.16,hCm:15.24,twW:5760,twH:8640,pdf:[101.6,152.4]},
  p5x7:{name:'5 x 7 in Photo',wCm:12.7,hCm:17.78,twW:7200,twH:10080,pdf:[127,177.8]},
  cd:{name:'12 x 12 cm Album / CD',wCm:12.0,hCm:12.0,twW:6803,twH:6803,pdf:[120,120]}
 };

 // Track active document physical width/height in cm (defaults to A4 if ~A4 aspect, else W at 300 DPI)
 let docPhys={wCm:21.0,hCm:29.7,dpi:300,label:'A4'};
 function syncDocPhysFromCanvas(){
  if(typeof W==='undefined'||typeof H==='undefined'||!W||!H)return docPhys;
  // Detect A4 (1240x1754 or ~0.707 aspect) automatically
  const ratio=W/H;
  if(Math.abs(ratio-21/29.7)<0.02&&(W===1240||W===2480||W===1754)){
   docPhys={wCm:21.0,hCm:29.7,dpi:W/8.2677,label:'A4'};
  }else if(Math.abs(ratio-29.7/21)<0.02&&(H===1240||H===2480)){
   docPhys={wCm:29.7,hCm:21.0,dpi:H/8.2677,label:'A4 Landscape'};
  }else{
   const dpi=docPhys.dpi||300;
   docPhys={wCm:+(W/dpi*2.54).toFixed(2),hCm:+(H/dpi*2.54).toFixed(2),dpi,label:`${+(W/dpi*2.54).toFixed(1)} x ${+(H/dpi*2.54).toFixed(1)} cm`};
  }
  return docPhys;
 }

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
  const card=$('ps-cal-card');
  if(card)card.style.width=Math.round(8.56*pxPerCm)+'px';
  const slider=$('ps-cal-slider');
  if(slider)slider.value=Math.round(pxPerCm*10)/10;
  const out=$('ps-cal-val');
  if(out)out.textContent=`${(pxPerCm*2.54).toFixed(0)} PPI (${pxPerCm.toFixed(1)} px/cm)`;
 }

 function applyRealWorldScale(){
  if(typeof base==='undefined'||!base||!W||!H){notify('Open or create a document first');return}
  syncDocPhysFromCanvas();
  const targetCssW=docPhys.wCm*pxPerCm;
  const z=Math.max(0.08,Math.min(6,targetCssW/W));
  const zoomSel=$('zoom'),zc=$('zc');
  if(zoomSel&&zc){
   zc.value=String(z);
   zc.textContent=`1:1 (${Math.round(z*100)}%)`;
   zc.hidden=false;
   zoomSel.value=String(z);
   zoomSel.dispatchEvent(new Event('change',{bubbles:true}));
  }
  const hudVal=$('hud-zoom-val');
  if(hudVal)hudVal.textContent=`1:1 (${Math.round(z*100)}%)`;
  notify(`1:1 Actual Size (${docPhys.wCm.toFixed(1)} x ${docPhys.hCm.toFixed(1)} cm on screen)`);
 }
 window._totoneRealScale=applyRealWorldScale;

 // Zoom Lock: prevents accidental scroll-wheel / trackpad zoom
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

 // ============================================================
 // 2. DOCUMENT BACKGROUND CONTROLS (WHITE / COLOR / SET IMAGE AS BG)
 // ============================================================
 function setDocumentBgColor(hex){
  if(typeof base==='undefined'||!base||!W||!H){notify('Open or create a document first');return}
  if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const g=cv.getContext('2d');
  if(hex==='transparent'){g.clearRect(0,0,W,H)}
  else{g.fillStyle=hex;g.fillRect(0,0,W,H)}
  base=g.getImageData(0,0,W,H);
  if(typeof draw==='function')draw(true);
  notify(hex==='transparent'?'Set transparent background':'Updated document background');
 }

 function setLayerAsBackground(){
  if(typeof active==='undefined'||!active||!active.cv||typeof base==='undefined'||!base){
   notify('Select an image layer first');return;
  }
  if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const g=cv.getContext('2d');
  const iw=active.cv.width,ih=active.cv.height;
  const sc=Math.max(W/iw,H/ih);
  const dw=iw*sc,dh=ih*sc;
  g.drawImage(active.cv,(W-dw)/2,(H-dh)/2,dw,dh);
  base=g.getImageData(0,0,W,H);
  const idx=layers.indexOf(active);
  if(idx>=0)layers.splice(idx,1);
  active=layers[layers.length-1]||null;
  if(typeof refreshLayers==='function')refreshLayers();
  if(typeof draw==='function')draw(true);
  notify('Set image as document background');
 }
 window._totoneSetLayerAsBg=setLayerAsBackground;

 // ============================================================
 // 3. EXACT PHYSICAL SIZE RESIZE (LAYER ON DOC + WHOLE DOCUMENT)
 // ============================================================
 function resizeActiveLayerPhysical(){
  if(typeof active==='undefined'||!active||!active.cv){notify('Select a layer on your document first');return}
  syncDocPhysFromCanvas();
  const unit=$('ps-l-unit')?.value||'cm';
  const twCm=toCm($('ps-l-w')?.value,unit);
  const thCm=toCm($('ps-l-h')?.value,unit);
  const lock=$('ps-l-lock')?.checked!==false;
  if(twCm<=0&&thCm<=0){notify('Enter a valid width or height');return}
  const pxPerDocCm=W/Math.max(0.1,docPhys.wCm);
  const targetPxW=twCm*pxPerDocCm;
  const targetPxH=thCm*pxPerDocCm;
  if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
  const curW=active.cv.width*(1-(active.cl||0)-(active.cr||0));
  const curH=active.cv.height*(1-(active.ct||0)-(active.cb||0));
  if(lock){
   active.s=Math.max(0.02,targetPxW/Math.max(1,curW));
  }else{
   // Non-uniform exact resize by resampling layer canvas cleanly
   const nw=Math.max(4,Math.round(targetPxW)),nh=Math.max(4,Math.round(targetPxH));
   const ncv=document.createElement('canvas');ncv.width=nw;ncv.height=nh;
   ncv.getContext('2d').drawImage(active.cv,0,0,nw,nh);
   active.cv=ncv;active.d=ncv.getContext('2d').getImageData(0,0,nw,nh);
   active.o=null;active.sil=null;active.gc=null;active.tnc=null;active.s=1;
  }
  if(typeof refreshLayers==='function')refreshLayers();
  if(typeof draw==='function')draw(true);
  updateLayerPhysicalReadout();
  notify(`Resized layer to ${twCm.toFixed(1)} x ${thCm.toFixed(1)} cm on ${docPhys.label}`);
 }

 function updateLayerPhysicalReadout(){
  const el=$('ps-l-cur');if(!el)return;
  if(typeof active==='undefined'||!active||!active.cv||!W){el.textContent='No layer selected.';return}
  syncDocPhysFromCanvas();
  const pxPerDocCm=W/Math.max(0.1,docPhys.wCm);
  const cw=(active.cv.width*(1-(active.cl||0)-(active.cr||0))*active.s)/pxPerDocCm;
  const ch=(active.cv.height*(1-(active.ct||0)-(active.cb||0))*active.s)/pxPerDocCm;
  el.textContent=`Selected layer on ${docPhys.label}: ${cw.toFixed(1)} x ${ch.toFixed(1)} cm (${(cw/2.54).toFixed(2)} x ${(ch/2.54).toFixed(2)} in)`;
 }

 async function createOrResizePhysicalDoc(createNew){
  const unit=$('ps-d-unit')?.value||'cm';
  const dpi=+$('ps-d-dpi')?.value||300;
  const wCm=toCm($('ps-d-w')?.value,unit);
  const hCm=toCm($('ps-d-h')?.value,unit);
  if(wCm<0.5||hCm<0.5){notify('Enter valid physical dimensions');return}
  // Cap working canvas at 3600px max edge for smooth performance while keeping exact physical metadata!
  const rawW=Math.round((wCm/2.54)*dpi),rawH=Math.round((hCm/2.54)*dpi);
  const cap=Math.min(1,3200/Math.max(rawW,rawH));
  const pw=Math.max(64,Math.round(rawW*cap)),ph=Math.max(64,Math.round(rawH*cap));
  docPhys={wCm,hCm,dpi:dpi*cap,label:`${wCm.toFixed(1)} x ${hCm.toFixed(1)} cm`};

  if(createNew||typeof base==='undefined'||!base){
   const bgCol=$('ps-doc-bg')?.value||'#ffffff';
   const cv=document.createElement('canvas');cv.width=pw;cv.height=ph;
   const g=cv.getContext('2d');g.fillStyle=bgCol;g.fillRect(0,0,pw,ph);
   const blob=await new Promise(res=>cv.toBlob(res,'image/png'));
   if(blob&&typeof load==='function'){
    await load(new File([blob],`document-${wCm.toFixed(1)}x${hCm.toFixed(1)}cm.png`,{type:'image/png'}));
    docPhys={wCm,hCm,dpi:W/(wCm/2.54),label:`${wCm.toFixed(1)} x ${hCm.toFixed(1)} cm`};
    notify(`Created ${wCm.toFixed(1)} x ${hCm.toFixed(1)} cm document`);
   }
  }else{
   // Resize existing canvas cleanly
   if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
   const cv=document.createElement('canvas');cv.width=pw;cv.height=ph;
   const g=cv.getContext('2d');
   const src=document.createElement('canvas');src.width=W;src.height=H;
   src.getContext('2d').putImageData(base,0,0);
   g.drawImage(src,0,0,pw,ph);
   const blob=await new Promise(res=>cv.toBlob(res,'image/png'));
   if(blob&&typeof load==='function'){
    await load(new File([blob],`resized-${wCm.toFixed(1)}x${hCm.toFixed(1)}cm.png`,{type:'image/png'}));
    docPhys={wCm,hCm,dpi:W/(wCm/2.54),label:`${wCm.toFixed(1)} x ${hCm.toFixed(1)} cm`};
    notify(`Resized document to ${wCm.toFixed(1)} x ${hCm.toFixed(1)} cm`);
   }
  }
  updateLayerPhysicalReadout();
 }

 // ============================================================
 // 4. EXPORT ONTO BLANK / BLACK WORD DOCUMENT (.DOCX) OR EXACT-SIZE .PDF
 // ============================================================
 async function ensureJSZip(){
  if(window.JSZip)return window.JSZip;
  if(typeof loadExtScript==='function'){
   try{await loadExtScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js')}catch{}
  }
  return window.JSZip||null;
 }
 async function ensureJsPDF(){
  if(window.jspdf?.jsPDF)return window.jspdf.jsPDF;
  if(typeof loadExtScript==='function'){
   try{await loadExtScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js')}catch{}
  }
  return window.jspdf?.jsPDF||null;
 }

 function getExportCompositeCanvas(){
  const src=$('c');
  if(!src||!src.width||!src.height)return null;
  const cv=document.createElement('canvas');cv.width=src.width;cv.height=src.height;
  cv.getContext('2d').drawImage(src,0,0);
  return cv;
 }

 // Build a standards-compliant OOXML Microsoft Word .DOCX file with exact physical cm/in image dimensions!
 async function exportExactWordDocx(opts){
  const src=getExportCompositeCanvas();
  if(!src){notify('Open or create an image first');return}
  const JSZip=await ensureJSZip();
  if(!JSZip){notify('Could not load JSZip for .docx export');return}

  const paper=PAPERS[opts.paper]||PAPERS.a4;
  const pgW=opts.landscape?paper.twH:paper.twW;
  const pgH=opts.landscape?paper.twW:paper.twH;
  const pgWcm=opts.landscape?paper.hCm:paper.wCm;
  const pgHcm=opts.landscape?paper.wCm:paper.hCm;

  const wCm=Math.max(0.5,Math.min(pgWcm-0.5,opts.wCm));
  const hCm=Math.max(0.5,Math.min(pgHcm-0.5,opts.hCm));
  const cx=Math.round(wCm*360000); // 1 cm = 360000 EMU
  const cy=Math.round(hCm*360000);
  const bgHex=(opts.pageBg||'#ffffff').replace('#','').toUpperCase();
  const hasBg=bgHex!=='FFFFFF';
  const align=opts.pos==='left'?'left':'center';

  const pngBlob=await new Promise(res=>src.toBlob(res,'image/png'));
  const pngBuf=await pngBlob.arrayBuffer();

  // Compute how many copies if "tile" mode is chosen
  const copies=opts.pos==='tile'?Math.max(1,Math.floor((pgWcm-1.5)/(wCm+0.4))*Math.floor((pgHcm-1.5)/(hCm+0.4))):1;
  const imgRun=`<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="1" name="Totone Image"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="image.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId1" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;

  let bodyRuns='';
  for(let i=0;i<Math.min(24,copies);i++){
   bodyRuns+=imgRun+(copies>1?'<w:r><w:t xml:space="preserve">  </w:t></w:r>':'');
  }

  const docXml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
${hasBg?`<w:background w:color="${bgHex}"/>`:''}
<w:body>
<w:p><w:pPr><w:jc w:val="${align}"/></w:pPr>${bodyRuns}</w:p>
<w:sectPr><w:pgSz w:w="${pgW}" w:h="${pgH}"${opts.landscape?' w:orient="landscape"':''}/><w:pgMar w:top="567" w:right="567" w:bottom="567" w:left="567"/></w:sectPr>
</w:body></w:document>`;

  const settingsXml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${hasBg?'<w:displayBackgroundShape/>':''}</w:settings>`;

  const contentTypes=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Default Extension="png" ContentType="image/png"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>
</Types>`;

  const rootRels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const docRels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image1.png"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>
</Relationships>`;

  const zip=new JSZip();
  zip.file('[Content_Types].xml',contentTypes);
  zip.file('_rels/.rels',rootRels);
  zip.file('word/document.xml',docXml);
  zip.file('word/settings.xml',settingsXml);
  zip.file('word/_rels/document.xml.rels',docRels);
  zip.file('word/media/image1.png',pngBuf);

  const outBlob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
  const a=document.createElement('a');
  const baseName=($('top-proj-name')?.value||'totone-print').replace(/[^a-z0-9_-]+/gi,'-').toLowerCase();
  a.download=`${baseName}-${wCm.toFixed(1)}x${hCm.toFixed(1)}cm.docx`;
  a.href=URL.createObjectURL(outBlob);a.click();
  notify(`Exported Word .DOCX (${wCm.toFixed(1)} x ${hCm.toFixed(1)} cm on ${paper.name})`);
 }

 // Build exact millimeter-accurate print .PDF
 async function exportExactPrintPdf(opts){
  const src=getExportCompositeCanvas();
  if(!src){notify('Open or create an image first');return}
  const jsPDF=await ensureJsPDF();
  if(!jsPDF){notify('Could not load jsPDF for .pdf export');return}
  const paper=PAPERS[opts.paper]||PAPERS.a4;
  const pdf=new jsPDF({
   orientation:opts.landscape?'landscape':'portrait',
   unit:'mm',
   format:paper.pdf
  });
  const pgW=pdf.internal.pageSize.getWidth(),pgH=pdf.internal.pageSize.getHeight();
  const bg=opts.pageBg||'#ffffff';
  if(bg.toLowerCase()!=='#ffffff'){
   const m=bg.replace('#','');
   const n=parseInt(m,16)||0;
   pdf.setFillColor((n>>16)&255,(n>>8)&255,n&255);
   pdf.rect(0,0,pgW,pgH,'F');
  }
  const wMm=Math.max(5,Math.min(pgW-4,opts.wCm*10));
  const hMm=Math.max(5,Math.min(pgH-4,opts.hCm*10));
  const imgUrl=src.toDataURL('image/png');
  if(opts.pos==='tile'){
   const gap=4,margin=8;
   const cols=Math.max(1,Math.floor((pgW-margin*2+gap)/(wMm+gap)));
   const rows=Math.max(1,Math.floor((pgH-margin*2+gap)/(hMm+gap)));
   const startX=(pgW-(cols*wMm+(cols-1)*gap))/2;
   const startY=(pgH-(rows*hMm+(rows-1)*gap))/2;
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    pdf.addImage(imgUrl,'PNG',startX+c*(wMm+gap),startY+r*(hMm+gap),wMm,hMm);
   }
  }else if(opts.pos==='left'){
   pdf.addImage(imgUrl,'PNG',10,10,wMm,hMm);
  }else if(opts.pos==='top-center'){
   pdf.addImage(imgUrl,'PNG',(pgW-wMm)/2,10,wMm,hMm);
  }else if(opts.pos==='custom'){
   pdf.addImage(imgUrl,'PNG',Math.max(0,opts.xCm*10),Math.max(0,opts.yCm*10),wMm,hMm);
  }else{
   pdf.addImage(imgUrl,'PNG',(pgW-wMm)/2,(pgH-hMm)/2,wMm,hMm);
  }
  const baseName=($('top-proj-name')?.value||'totone-print').replace(/[^a-z0-9_-]+/gi,'-').toLowerCase();
  pdf.save(`${baseName}-${opts.wCm.toFixed(1)}x${opts.hCm.toFixed(1)}cm.pdf`);
  notify(`Exported Print PDF (${opts.wCm.toFixed(1)} x ${opts.hCm.toFixed(1)} cm at 100% scale)`);
 }

 // Live visual preview of the Print / Word / PDF page right inside Export Studio!
 function renderPrintPagePreview(){
  const pv=$('exd-preview');if(!pv)return;
  const opts=readExDocOpts();
  const paper=PAPERS[opts.paper]||PAPERS.a4;
  const pgW=opts.landscape?paper.hCm:paper.wCm;
  const pgH=opts.landscape?paper.wCm:paper.hCm;
  const maxH=220,sc=maxH/pgH;
  pv.width=Math.max(80,Math.round(pgW*sc));
  pv.height=Math.max(80,Math.round(pgH*sc));
  const g=pv.getContext('2d');
  g.fillStyle=opts.pageBg||'#ffffff';
  g.fillRect(0,0,pv.width,pv.height);
  const src=getExportCompositeCanvas();
  const wPx=Math.min(pv.width-4,opts.wCm*sc);
  const hPx=Math.min(pv.height-4,opts.hCm*sc);
  const drawOne=(x,y)=>{
   if(src)g.drawImage(src,x,y,wPx,hPx);
   else{g.fillStyle='#3b82f6';g.fillRect(x,y,wPx,hPx)}
   g.strokeStyle='rgba(59,130,246,0.6)';g.lineWidth=1;g.strokeRect(x,y,wPx,hPx);
  };
  if(opts.pos==='tile'){
   const gap=0.4*sc,m=0.8*sc;
   const cols=Math.max(1,Math.floor((pv.width-m*2+gap)/(wPx+gap)));
   const rows=Math.max(1,Math.floor((pv.height-m*2+gap)/(hPx+gap)));
   const sx=(pv.width-(cols*wPx+(cols-1)*gap))/2;
   const sy=(pv.height-(rows*hPx+(rows-1)*gap))/2;
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)drawOne(sx+c*(wPx+gap),sy+r*(hPx+gap));
  }else if(opts.pos==='left'){
   drawOne(1*sc,1*sc);
  }else if(opts.pos==='top-center'){
   drawOne((pv.width-wPx)/2,1*sc);
  }else if(opts.pos==='custom'){
   drawOne(Math.max(0,opts.xCm*sc),Math.max(0,opts.yCm*sc));
  }else{
   drawOne((pv.width-wPx)/2,(pv.height-hPx)/2);
  }
 }

 // Direct browser print at exact physical cm/mm dimensions!
 function printExactNow(opts){
  const src=getExportCompositeCanvas();
  if(!src){notify('Open or create an image first');return}
  const paper=PAPERS[opts.paper]||PAPERS.a4;
  const pgW=opts.landscape?paper.hCm:paper.wCm;
  const pgH=opts.landscape?paper.wCm:paper.hCm;
  const imgUrl=src.toDataURL('image/png');
  let imgsHtml='';
  if(opts.pos==='tile'){
   const cols=Math.max(1,Math.floor((pgW-1.6+0.4)/(opts.wCm+0.4)));
   const rows=Math.max(1,Math.floor((pgH-1.6+0.4)/(opts.hCm+0.4)));
   const sx=(pgW-(cols*opts.wCm+(cols-1)*0.4))/2;
   const sy=(pgH-(rows*opts.hCm+(rows-1)*0.4))/2;
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    imgsHtml+=`<img src="${imgUrl}" style="position:absolute;left:${(sx+c*(opts.wCm+0.4)).toFixed(2)}cm;top:${(sy+r*(opts.hCm+0.4)).toFixed(2)}cm;width:${opts.wCm.toFixed(2)}cm;height:${opts.hCm.toFixed(2)}cm;object-fit:fill">`;
   }
  }else{
   let lx=(pgW-opts.wCm)/2,ty=(pgH-opts.hCm)/2;
   if(opts.pos==='left'){lx=1;ty=1}
   else if(opts.pos==='top-center'){ty=1}
   else if(opts.pos==='custom'){lx=opts.xCm;ty=opts.yCm}
   imgsHtml=`<img src="${imgUrl}" style="position:absolute;left:${lx.toFixed(2)}cm;top:${ty.toFixed(2)}cm;width:${opts.wCm.toFixed(2)}cm;height:${opts.hCm.toFixed(2)}cm;object-fit:fill">`;
  }
  const win=window.open('','_blank','width=860,height=960');
  if(!win){notify('Allow pop-ups to open the print sheet');return}
  win.document.write(`<!DOCTYPE html><html><head><title>Totone Exact Print</title><style>
   @page{size:${pgW}cm ${pgH}cm;margin:0}
   *{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
   html,body{width:${pgW}cm;height:${pgH}cm;background:${opts.pageBg||'#ffffff'};position:relative;overflow:hidden}
  </style></head><body>${imgsHtml}<script>window.onload=()=>{setTimeout(()=>{window.print()},180)}<\/script></body></html>`);
  win.document.close();
 }

 // ============================================================
 // 5. WIRE DIALOG & EXPORT UI CONTROLS
 // ============================================================
 const dlg=$('printsize-dialog');
 function openPrintStudio(){
  if(!dlg)return;
  syncDocPhysFromCanvas();
  updateLayerPhysicalReadout();
  updateCalUI();
  if(!dlg.open)dlg.showModal();
 }
 window._totoneOpenPrintStudio=openPrintStudio;

 $('ps-close')?.addEventListener('click',()=>dlg?.close());
 $('ps-open-btn')?.addEventListener('click',openPrintStudio);
 $('ps-l-apply')?.addEventListener('click',resizeActiveLayerPhysical);

 // Auto aspect-ratio sync for Layer physical size inputs
 $('ps-l-w')?.addEventListener('input',()=>{
  if($('ps-l-lock')?.checked&&typeof active!=='undefined'&&active?.cv){
   const r=active.cv.height/Math.max(1,active.cv.width);
   const v=parseFloat($('ps-l-w').value)||0;
   if($('ps-l-h'))$('ps-l-h').value=(v*r).toFixed(2);
  }
 });
 $('ps-l-h')?.addEventListener('input',()=>{
  if($('ps-l-lock')?.checked&&typeof active!=='undefined'&&active?.cv){
   const r=active.cv.width/Math.max(1,active.cv.height);
   const v=parseFloat($('ps-l-h').value)||0;
   if($('ps-l-w'))$('ps-l-w').value=(v*r).toFixed(2);
  }
 });

 // Quick paper presets in Print Studio
 document.querySelectorAll('#ps-paper-chips [data-pp]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const p=PAPERS[btn.dataset.pp];if(!p)return;
   const u=$('ps-d-unit')?.value||'cm';
   if($('ps-d-w'))$('ps-d-w').value=fromCm(p.wCm,u).toFixed(2);
   if($('ps-d-h'))$('ps-d-h').value=fromCm(p.hCm,u).toFixed(2);
  });
 });
 $('ps-d-new')?.addEventListener('click',()=>createOrResizePhysicalDoc(true));
 $('ps-d-resize')?.addEventListener('click',()=>createOrResizePhysicalDoc(false));

 // Document background swatches
 document.querySelectorAll('#ps-bg-swatches [data-docbg]').forEach(btn=>{
  btn.addEventListener('click',()=>setDocumentBgColor(btn.dataset.docbg));
 });
 $('ps-bg-custom')?.addEventListener('input',e=>setDocumentBgColor(e.target.value));
 $('ps-set-layer-bg')?.addEventListener('click',setLayerAsBackground);

 // Screen calibration (diagonal inches OR credit card slider)
 $('ps-diag-apply')?.addEventListener('click',()=>{
  const diag=parseFloat($('ps-diag-in')?.value)||15.6;
  const diagPx=Math.hypot(window.screen.width,window.screen.height);
  const ppi=diagPx/Math.max(5,diag);
  saveCalibration(ppi/2.54);
  notify(`Calibrated for ${diag}" display (${Math.round(ppi)} PPI)`);
 });
 $('ps-cal-slider')?.addEventListener('input',e=>saveCalibration(parseFloat(e.target.value)||37.8));
 $('ps-actual-btn')?.addEventListener('click',()=>{applyRealWorldScale();dlg?.close()});
 $('ps-zlock-btn')?.addEventListener('click',()=>setZoomLock(!zoomLocked));

 // Export Dialog: Blank / Black Word .DOCX, Exact-Size .PDF & Direct Print controls
 function readExDocOpts(){
  const unit=$('exd-unit')?.value||'cm';
  let wCm=toCm($('exd-w')?.value||12,unit);
  let hCm=toCm($('exd-h')?.value||12,unit);
  return {
   paper:$('exd-paper')?.value||'a4',
   landscape:$('exd-orient')?.value==='landscape',
   pageBg:$('exd-bg')?.value||'#ffffff',
   pos:$('exd-pos')?.value||'center',
   xCm:parseFloat($('exd-x')?.value)||2,
   yCm:parseFloat($('exd-y')?.value)||2,
   wCm,hCm
  };
 }
 ['exd-paper','exd-orient','exd-bg','exd-pos','exd-w','exd-h','exd-unit','exd-x','exd-y'].forEach(id=>{
  $(id)?.addEventListener('input',renderPrintPagePreview);
  $(id)?.addEventListener('change',()=>{
   if($('exd-custom-xy'))$('exd-custom-xy').hidden=$('exd-pos')?.value!=='custom';
   renderPrintPagePreview();
  });
 });
 $('ex-print-doc-box')?.addEventListener('toggle',e=>{if(e.target.open)renderPrintPagePreview()});
 $('exd-w')?.addEventListener('input',()=>{
  if($('exd-lock')?.checked&&typeof W!=='undefined'&&W&&H){
   const v=parseFloat($('exd-w').value)||0;
   if($('exd-h'))$('exd-h').value=(v*(H/W)).toFixed(2);
  }
  renderPrintPagePreview();
 });
 $('exd-h')?.addEventListener('input',()=>{
  if($('exd-lock')?.checked&&typeof W!=='undefined'&&W&&H){
   const v=parseFloat($('exd-h').value)||0;
   if($('exd-w'))$('exd-w').value=(v*(W/H)).toFixed(2);
  }
  renderPrintPagePreview();
 });
 $('exd-print-now')?.addEventListener('click',()=>printExactNow(readExDocOpts()));
 $('exd-docx-btn')?.addEventListener('click',()=>exportExactWordDocx(readExDocOpts()));
 $('exd-pdf-btn')?.addEventListener('click',()=>exportExactPrintPdf(readExDocOpts()));

 // Additional Super HQ, WhatsApp HD & Email quick export presets
 document.querySelectorAll('#ex-quick-presets [data-exp]').forEach(btn=>{
  const p=btn.dataset.exp;
  if(!['superhq','whatsapp','email'].includes(p))return;
  btn.addEventListener('click',()=>{
   const f=$('exf'),s=$('exs'),q=$('exq'),limOn=$('ex-limit-on'),limVal=$('ex-limit-val'),limUnit=$('ex-limit-unit');
   if(!f||!s||!q)return;
   if(p==='superhq'){f.value='png';s.value='2';q.value=100;if(limOn)limOn.checked=false}
   else if(p==='whatsapp'){f.value='jpg';s.value='-2048';q.value=94;if(limOn)limOn.checked=false}
   else if(p==='email'){f.value='jpg';s.value='-2048';q.value=88;if(limOn)limOn.checked=true;if(limVal)limVal.value='1.9';if(limUnit)limUnit.value='MB'}
   [f,s,q,limOn].forEach(el=>el?.dispatchEvent(new Event('change',{bubbles:true})));
   q.dispatchEvent(new Event('input',{bubbles:true}));
   notify('Export preset: '+btn.textContent);
  });
 });

 // Quick Share Bar (Native System Share, WhatsApp, Email)
 async function getShareFile(mime='image/png',ext='png'){
  const src=getExportCompositeCanvas();if(!src)return null;
  const blob=await new Promise(res=>src.toBlob(res,mime,0.94));
  const name=($('exn')?.value||'totone-image').replace(/[^a-z0-9_-]+/gi,'-')+'.'+ext;
  return new File([blob],name,{type:mime});
 }
 $('ex-share-native')?.addEventListener('click',async()=>{
  const file=await getShareFile('image/png','png');if(!file)return;
  if(navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file],title:file.name});return}catch{}
  }
  const a=document.createElement('a');a.download=file.name;a.href=URL.createObjectURL(file);a.click();
  notify('Saved image ready to share');
 });
 $('ex-share-wa')?.addEventListener('click',async()=>{
  const file=await getShareFile('image/jpeg','jpg');if(!file)return;
  if(navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file],title:file.name});return}catch{}
  }
  const a=document.createElement('a');a.download=file.name;a.href=URL.createObjectURL(file);a.click();
  window.open('https://web.whatsapp.com/','_blank','noopener');
  notify('Saved WhatsApp HD photo - drop it into your chat');
 });
 $('ex-share-email')?.addEventListener('click',async()=>{
  const file=await getShareFile('image/jpeg','jpg');if(!file)return;
  const a=document.createElement('a');a.download=file.name;a.href=URL.createObjectURL(file);a.click();
  const subj=encodeURIComponent(file.name.replace(/\.[^.]+$/,''));
  location.href=`mailto:?subject=${subj}&body=${encodeURIComponent('Attached is my edited image ('+file.name+').')}`;
  notify('Downloaded photo and opened Email draft');
 });

 updateCalUI();
})();
