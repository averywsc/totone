/* ============================================================================
   Totone Multi-Photo Batch Studio & Presets Sync (v17.0.0)
   100% Local Offline Batch Photo Processor + Zero-Dependency ZIP Builder:
   - Drop or select 2-100+ photos (or add active canvas / 4 real demo photos)
   - Sync look & apply Cinema Looks, Exposure, Contrast, Saturation, Warmth,
     Vignette & Film Grain uniformly across every photo
   - Batch Aspect Ratio Crop, Max-Edge Resize, Gallery / Polaroid / 35mm Frames
     & Custom Text Watermark
   - Live Preview of any queued photo + Real-Time Progress + 1-Click .ZIP Export
   ============================================================================ */
(function(){
'use strict';

const $=id=>document.getElementById(id);
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const notify=(m,ms=1600)=>{if(typeof showToast==='function')showToast(m,ms)};

const LOOKS=[
 {id:'none',      name:'Original (No LUT)',    exp:0,   con:0,  sat:0,   warm:0,  vig:0,  lut:null},
 {id:'kodak2383', name:'Kodak 2383 Cinema',    exp:4,   con:14, sat:6,   warm:8,  vig:18, lut:'kodak2383'},
 {id:'editorial', name:'Warm Editorial Matte', exp:6,   con:6,  sat:-8,  warm:14, vig:12, lut:'editorial'},
 {id:'fuji3513',  name:'Fuji 3513 Teal/Org',   exp:2,   con:12, sat:10,  warm:4,  vig:20, lut:'fuji3513'},
 {id:'golden',    name:'Golden Hour Glow',     exp:8,   con:8,  sat:14,  warm:22, vig:15, lut:'golden'},
 {id:'trix',      name:'Tri-X 400 Silver B&W', exp:4,   con:22, sat:-100,warm:0,  vig:24, lut:'trix'},
 {id:'tokyo',     name:'Tokyo Night Neon',     exp:0,   con:16, sat:12,  warm:-14,vig:22, lut:'tokyo'},
 {id:'bright',    name:'Clean Bright Studio',  exp:12,  con:6,  sat:4,   warm:4,  vig:0,  lut:'arri709'}
];

const st={
 items:[], // [{id, name, img, w, h, thumbUrl}]
 selIdx:0,
 look:'kodak2383',
 exp:0,
 con:0,
 sat:0,
 warm:0,
 vig:12,
 grain:0,
 aspect:'orig', // 'orig' | '1:1' | '4:5' | '16:9' | '9:16' | '3:2'
 maxEdge:2048,  // 0 = orig
 frame:'none',  // 'none' | 'gallery' | 'polaroid' | 'film35'
 wmText:'',
 wmPos:'br',    // 'br' | 'bl' | 'center'
 wmOp:55,
 format:'image/jpeg',
 quality:92,
 busy:false
};

let uidSeq=1;

/* ---------- Zero-Dependency Standard PKZIP Builder (CRC32 + Store) ---------- */
const CRC_TABLE=(()=>{
 const t=new Uint32Array(256);
 for(let n=0;n<256;n++){
  let c=n;
  for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);
  t[n]=c>>>0;
 }
 return t;
})();

function crc32(bytes){
 let c=0xffffffff;
 for(let i=0;i<bytes.length;i++)c=CRC_TABLE[(c^bytes[i])&0xff]^(c>>>8);
 return (c^0xffffffff)>>>0;
}

function buildZipBlob(files){
 // files: [{name: string, data: Uint8Array}]
 const enc=new TextEncoder();
 const localParts=[];
 const centralParts=[];
 let offset=0;

 for(const f of files){
  const nameB=enc.encode(f.name);
  const data=f.data;
  const crc=crc32(data);
  const sz=data.length;

  // Local file header (30 bytes + name)
  const lh=new Uint8Array(30+nameB.length);
  const lv=new DataView(lh.buffer);
  lv.setUint32(0,0x04034b50,true);
  lv.setUint16(4,20,true);
  lv.setUint16(6,0x0800,true); // UTF-8 flag
  lv.setUint16(8,0,true);      // Store (no compression; JPEGs/WebPs/PNGs are already compressed!)
  lv.setUint16(10,0,true);
  lv.setUint16(12,0,true);
  lv.setUint32(14,crc,true);
  lv.setUint32(18,sz,true);
  lv.setUint32(22,sz,true);
  lv.setUint16(26,nameB.length,true);
  lv.setUint16(28,0,true);
  lh.set(nameB,30);
  localParts.push(lh,data);

  // Central directory header (46 bytes + name)
  const ch=new Uint8Array(46+nameB.length);
  const cv=new DataView(ch.buffer);
  cv.setUint32(0,0x02014b50,true);
  cv.setUint16(4,20,true);
  cv.setUint16(6,20,true);
  cv.setUint16(8,0x0800,true);
  cv.setUint16(10,0,true);
  cv.setUint16(12,0,true);
  cv.setUint16(14,0,true);
  cv.setUint32(16,crc,true);
  cv.setUint32(20,sz,true);
  cv.setUint32(24,sz,true);
  cv.setUint16(28,nameB.length,true);
  cv.setUint16(30,0,true);
  cv.setUint16(32,0,true);
  cv.setUint16(34,0,true);
  cv.setUint16(36,0,true);
  cv.setUint32(38,0,true);
  cv.setUint32(42,offset,true);
  ch.set(nameB,46);
  centralParts.push(ch);

  offset+=lh.length+sz;
 }

 const cdSize=centralParts.reduce((a,b)=>a+b.length,0);
 const eocd=new Uint8Array(22);
 const ev=new DataView(eocd.buffer);
 ev.setUint32(0,0x06054b50,true);
 ev.setUint16(4,0,true);
 ev.setUint16(6,0,true);
 ev.setUint16(8,files.length,true);
 ev.setUint16(10,files.length,true);
 ev.setUint32(12,cdSize,true);
 ev.setUint32(16,offset,true);
 ev.setUint16(20,0,true);

 return new Blob([...localParts,...centralParts,eocd],{type:'application/zip'});
}

/* ---------- Core Photo Processor (Crop + Grade + Frame + Watermark) ---------- */
function parseAspectRatio(asp){
 if(asp==='1:1')return 1;
 if(asp==='4:5')return 4/5;
 if(asp==='16:9')return 16/9;
 if(asp==='9:16')return 9/16;
 if(asp==='3:2')return 3/2;
 return 0;
}

function renderBatchItem(img,overrideMaxEdge=null){
 const srcW=img.naturalWidth||img.width,srcH=img.naturalHeight||img.height;
 let sx=0,sy=0,sw=srcW,sh=srcH;
 const targetAsp=parseAspectRatio(st.aspect);
 if(targetAsp>0){
  const curAsp=srcW/srcH;
  if(curAsp>targetAsp){sw=Math.round(srcH*targetAsp);sx=Math.round((srcW-sw)/2)}
  else{sh=Math.round(srcW/targetAsp);sy=Math.round((srcH-sh)/2)}
 }

 const maxE=overrideMaxEdge!==null?overrideMaxEdge:st.maxEdge;
 let dw=sw,dh=sh;
 if(maxE>0&&Math.max(dw,dh)>maxE){
  const sc=maxE/Math.max(dw,dh);
  dw=Math.max(16,Math.round(dw*sc));
  dh=Math.max(16,Math.round(dh*sc));
 }

 // Frame geometry
 let padL=0,padT=0,padR=0,padB=0,frameCol='#ffffff';
 const minD=Math.min(dw,dh);
 if(st.frame==='gallery'){
  const p=Math.round(minD*0.075);padL=padT=padR=padB=p;frameCol='#f7f6f2';
 }else if(st.frame==='polaroid'){
  const p=Math.round(minD*0.065);padL=padT=padR=p;padB=Math.round(minD*0.22);frameCol='#f6f4ee';
 }else if(st.frame==='film35'){
  const p=Math.round(minD*0.06);padL=padT=padR=padB=p;frameCol='#0c0d10';
 }

 const outW=dw+padL+padR,outH=dh+padT+padB;
 const cv=document.createElement('canvas');cv.width=outW;cv.height=outH;
 const g=cv.getContext('2d');

 if(st.frame!=='none'){
  g.fillStyle=frameCol;g.fillRect(0,0,outW,outH);
 }

 // Render cropped photo with CSS-accelerated base grade + warmth/vignette/grain
 const lookDef=LOOKS.find(x=>x.id===st.look)||LOOKS[0];
 const exp=clamp(lookDef.exp+st.exp,-80,80);
 const con=clamp(lookDef.con+st.con,-80,80);
 const sat=clamp(lookDef.sat+st.sat,-100,100);
 const warm=clamp(lookDef.warm+st.warm,-60,60);
 const vig=clamp(lookDef.vig+st.vig,0,100);

 const bri=Math.max(0.2,1+exp/100);
 const cnt=Math.max(0.2,1+con/100);
 const stv=Math.max(0,1+sat/100);

 const photoCv=document.createElement('canvas');photoCv.width=dw;photoCv.height=dh;
 const pg=photoCv.getContext('2d');
 pg.filter=`brightness(${bri.toFixed(3)}) contrast(${cnt.toFixed(3)}) saturate(${stv.toFixed(3)})`;
 pg.drawImage(img,sx,sy,sw,sh,0,0,dw,dh);
 pg.filter='none';

 // Apply Warmth & Film Look Curve + Optional Grain directly on pixels
 if(Math.abs(warm)>1||st.grain>2||lookDef.lut){
  const im=pg.getImageData(0,0,dw,dh),d=im.data;
  const wR=warm>0?warm*0.9:warm*0.4;
  const wB=warm>0?-warm*0.85:-warm*0.95;
  const gAmt=(st.grain/100)*28;
  let seed=4217;
  const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return (seed/4294967296)-0.5};
  const isMatte=lookDef.id==='editorial';
  const isTealOrg=lookDef.id==='fuji3513'||lookDef.id==='kodak2383';
  const isTokyo=lookDef.id==='tokyo';

  for(let i=0;i<d.length;i+=4){
   let r=d[i]+wR,gr=d[i+1],b=d[i+2]+wB;
   if(isTealOrg){
    const lum=(r*0.299+gr*0.587+b*0.114)/255;
    const sh=clamp(1-lum*1.6,0,1),hi=clamp((lum-0.42)*1.6,0,1);
    r+=hi*14-sh*10;gr+=sh*3+hi*4;b+=sh*15-hi*12;
   }else if(isMatte){
    r=12+r*0.93;gr=11+gr*0.93;b=10+b*0.91;
   }else if(isTokyo){
    const lum=(r*0.299+gr*0.587+b*0.114)/255;
    const sh=clamp(1-lum*1.5,0,1);
    r+=sh*8;b+=sh*22;
   }
   if(gAmt>0.5){
    const n=rnd()*gAmt;r+=n;gr+=n;b+=n;
   }
   d[i]=clamp(Math.round(r),0,255);
   d[i+1]=clamp(Math.round(gr),0,255);
   d[i+2]=clamp(Math.round(b),0,255);
  }
  pg.putImageData(im,0,0);
 }

 // Soft studio vignette
 if(vig>2){
  const vr=pg.createRadialGradient(dw/2,dh/2,Math.min(dw,dh)*0.28,dw/2,dh/2,Math.hypot(dw,dh)*0.56);
  vr.addColorStop(0,'rgba(0,0,0,0)');
  vr.addColorStop(1,`rgba(0,0,0,${((vig/100)*0.68).toFixed(3)})`);
  pg.fillStyle=vr;pg.fillRect(0,0,dw,dh);
 }

 g.drawImage(photoCv,padL,padT);

 // Film 35mm subtle sprocket accents
 if(st.frame==='film35'){
  g.fillStyle='rgba(255,196,120,0.65)';
  g.font=`600 ${Math.max(10,Math.round(minD*0.022))}px "JetBrains Mono",monospace`;
  g.fillText('TOTONE 400TX · 35MM',padL,padT*0.68);
  g.fillText('36A',outW-padR-Math.round(minD*0.06),outH-padB*0.32);
 }

 // Custom Watermark
 const wm=(st.wmText||'').trim();
 if(wm){
  g.save();
  const fs=Math.max(13,Math.round(minD*0.036));
  g.font=`600 ${fs}px "Satoshi","Instrument Sans",system-ui,sans-serif`;
  g.globalAlpha=clamp(st.wmOp/100,0.08,1);
  g.fillStyle=st.frame==='polaroid'?'#1a1b20':'#ffffff';
  g.shadowColor=st.frame==='polaroid'?'transparent':'rgba(0,0,0,0.55)';
  g.shadowBlur=6;
  const margin=Math.round(minD*0.04);
  if(st.wmPos==='center'){
   g.textAlign='center';g.textBaseline='middle';
   g.fillText(wm,padL+dw/2,padT+dh/2);
  }else if(st.wmPos==='bl'){
   g.textAlign='left';g.textBaseline='bottom';
   g.fillText(wm,padL+margin,padT+dh-margin);
  }else{
   g.textAlign='right';g.textBaseline='bottom';
   g.fillText(wm,padL+dw-margin,padT+dh-margin);
  }
  g.restore();
 }

 return cv;
}

/* ---------- Queue Management & Preview ---------- */
function addImageEntry(img,name){
 const th=document.createElement('canvas');th.width=96;th.height=96;
 const tg=th.getContext('2d');
 const s=Math.min(img.naturalWidth||img.width,img.naturalHeight||img.height);
 const sx=((img.naturalWidth||img.width)-s)/2,sy=((img.naturalHeight||img.height)-s)/2;
 tg.drawImage(img,sx,sy,s,s,0,0,96,96);
 st.items.push({
  id:uidSeq++,
  name:name.replace(/\.[^.]+$/,''),
  img,
  w:img.naturalWidth||img.width,
  h:img.naturalHeight||img.height,
  thumbUrl:th.toDataURL('image/jpeg',0.75)
 });
}

function loadFiles(fileList){
 const files=[...(fileList||[])].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|bmp|gif)$/i.test(f.name));
 if(!files.length){notify('Pick JPG, PNG, or WebP photos for Batch Studio');return}
 let done=0;
 files.forEach(f=>{
  const url=URL.createObjectURL(f);
  const im=new Image();
  im.onload=()=>{
   addImageEntry(im,f.name);
   URL.revokeObjectURL(url);
   done++;
   if(done===files.length){
    renderQueueUI();updateBatchPreview();
    notify(`Added ${files.length} photo${files.length>1?'s':''} to Batch Studio`,1500);
   }
  };
  im.onerror=()=>{URL.revokeObjectURL(url);done++};
  im.src=url;
 });
}

function loadDemoBatch(){
 const urls=[
  ['bali-sunset-01','download/media/bali-1.jpg?v=2'],
  ['bali-coast-02','download/media/bali-2.jpg?v=2'],
  ['singapore-night-03','download/media/singapore-1.jpg?v=2'],
  ['singapore-arch-04','download/media/singapore-2.jpg?v=2']
 ];
 let done=0;
 urls.forEach(([nm,u])=>{
  const im=new Image();im.crossOrigin='anonymous';
  im.onload=()=>{
   addImageEntry(im,nm);done++;
   if(done===urls.length){
    st.selIdx=0;renderQueueUI();updateBatchPreview();
    notify('Loaded 4 studio demo photos into Batch Studio!',1500);
   }
  };
  im.onerror=()=>{done++};
  im.src=u;
 });
}

function addActiveCanvasToBatch(){
 const mainCv=$('c');
 if(!mainCv||!mainCv.width||typeof base==='undefined'||!base){notify('Open a photo first');return}
 const snap=document.createElement('canvas');snap.width=mainCv.width;snap.height=mainCv.height;
 snap.getContext('2d').drawImage(mainCv,0,0);
 addImageEntry(snap,($('top-proj-name')?.value||'totone-photo').trim());
 st.selIdx=st.items.length-1;
 renderQueueUI();updateBatchPreview();
 notify('Added current canvas to Batch Queue',1300);
}

function updateBatchPreview(){
 const prev=$('bat-preview');if(!prev)return;
 const g=prev.getContext('2d');
 g.fillStyle='#101116';g.fillRect(0,0,prev.width,prev.height);
 const it=st.items[st.selIdx];
 if(!it){
  g.fillStyle='rgba(255,255,255,0.48)';
  g.font='500 12.5px "Satoshi",system-ui,sans-serif';
  g.textAlign='center';g.textBaseline='middle';
  g.fillText('Drop photos or click Demo Set to preview',prev.width/2,prev.height/2);
  g.textAlign='left';g.textBaseline='alphabetic';
  return;
 }
 const rendered=renderBatchItem(it.img,420);
 const sc=Math.min((prev.width-12)/rendered.width,(prev.height-12)/rendered.height);
 const rw=rendered.width*sc,rh=rendered.height*sc;
 g.drawImage(rendered,(prev.width-rw)/2,(prev.height-rh)/2,rw,rh);
}

function renderQueueUI(){
 const grid=$('bat-queue'),cnt=$('bat-count');
 if(cnt)cnt.textContent=`${st.items.length} photo${st.items.length===1?'':'s'} queued`;
 if(!grid)return;
 if(!st.items.length){
  grid.innerHTML='<p class="note" style="margin:4px 0;grid-column:1/-1">Queue is empty — drop photos, add current canvas, or load the 4-photo Demo Set.</p>';
  return;
 }
 grid.innerHTML=st.items.map((it,idx)=>`
  <button type="button" class="bat-th${idx===st.selIdx?' on':''}" data-bi="${idx}" title="${it.name} (${it.w}×${it.h})">
   <img src="${it.thumbUrl}" alt="${it.name}">
  </button>
 `).join('');
}

async function runBatchZipExport(){
 if(st.busy)return;
 if(!st.items.length){notify('Add photos to the Batch Queue first');return}
 st.busy=true;
 const btn=$('bat-export-zip'),prog=$('bat-prog');
 if(btn)btn.disabled=true;
 const ext=st.format==='image/png'?'png':st.format==='image/webp'?'webp':'jpg';
 const q=clamp(st.quality/100,0.4,1);
 const outFiles=[];

 try{
  for(let i=0;i<st.items.length;i++){
   const it=st.items[i];
   if(prog)prog.textContent=`Processing ${i+1} / ${st.items.length}: ${it.name}…`;
   await new Promise(r=>setTimeout(r,12));
   const cv=renderBatchItem(it.img);
   const blob=await new Promise(res=>cv.toBlob(res,st.format,q));
   if(blob){
    const buf=new Uint8Array(await blob.arrayBuffer());
    const safeName=`${String(i+1).padStart(2,'0')}_${it.name.replace(/[^a-zA-Z0-9_-]+/g,'_')}.${ext}`;
    outFiles.push({name:safeName,data:buf});
   }
  }
  if(prog)prog.textContent=`Packaging ${outFiles.length} photos into .ZIP…`;
  const zipBlob=buildZipBlob(outFiles);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(zipBlob);
  a.download=`totone-batch-${outFiles.length}-photos.zip`;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  if(prog)prog.textContent=`Exported ${outFiles.length} edited photos (${(zipBlob.size/1048576).toFixed(2)} MB .ZIP)!`;
  notify(`Downloaded ZIP with ${outFiles.length} batch-edited photos!`,2000);
 }finally{
  st.busy=false;
  if(btn)btn.disabled=false;
 }
}

/* ---------- UI Builder for #p-batch ---------- */
function buildBatchPanel(){
 const host=$('p-batch');
 if(!host||host.dataset.built)return;
 host.dataset.built='1';

 host.innerHTML=`
  <div class="studio-sticky-bar">
   <div class="bar">
    <button type="button" class="pri" id="bat-export-zip" style="flex:1">Export All as .ZIP</button>
    <button type="button" id="bat-pick-btn">+ Add Photos</button>
   </div>
  </div>
  <div class="prod-head">
   <h3>Multi-Photo Batch Studio</h3>
  </div>

  <div class="prod-stage-wrap" id="bat-dropzone">
   <canvas id="bat-preview" width="320" height="200" style="display:block;width:100%;height:auto"></canvas>
   <span class="prod-stage-hint" id="bat-count">0 photos queued</span>
  </div>

  <div class="bar" style="margin:6px 0">
   <button type="button" id="bat-add-cur" style="flex:1" title="Add current canvas">+ Canvas</button>
   <button type="button" id="bat-demo-btn" style="flex:1" title="Load 4 real studio demo photos">Demo Set</button>
   <button type="button" id="bat-clear-btn" title="Clear batch queue">Clear</button>
   <input type="file" id="bat-files" accept="image/*" multiple hidden>
  </div>

  <div class="bat-queue-grid" id="bat-queue"></div>

  <div class="prod-card-box">
   <h4>Look &amp; Grade Sync</h4>
   <label style="display:flex;flex-direction:column;gap:4px;margin-bottom:6px;font-size:11.5px;color:var(--v2-mute)">Batch Cinema Preset
    <select id="bat-look">
     ${LOOKS.map(l=>`<option value="${l.id}"${l.id===st.look?' selected':''}>${l.name}</option>`).join('')}
    </select>
   </label>
   <label>Exposure <input type="range" id="bat-exp" min="-50" max="50" value="${st.exp}"><output>0</output></label>
   <label>Contrast <input type="range" id="bat-con" min="-50" max="50" value="${st.con}"><output>0</output></label>
   <label>Saturation <input type="range" id="bat-sat" min="-100" max="80" value="${st.sat}"><output>0</output></label>
   <label>Warmth <input type="range" id="bat-warm" min="-50" max="50" value="${st.warm}"><output>0</output></label>
   <label>Vignette <input type="range" id="bat-vig" min="0" max="80" value="${st.vig}"><output>${st.vig}%</output></label>
   <label>Film Grain <input type="range" id="bat-grain" min="0" max="80" value="${st.grain}"><output>0%</output></label>
  </div>

  <div class="prod-card-box">
   <h4>Resize, Frame &amp; Watermark</h4>
   <div class="up-grid" style="margin-bottom:6px">
    <label>Aspect Crop <select id="bat-aspect">
     <option value="orig" selected>Original</option>
     <option value="1:1">1:1 Square</option>
     <option value="4:5">4:5 Portrait</option>
     <option value="16:9">16:9 Cinema</option>
     <option value="9:16">9:16 Story</option>
     <option value="3:2">3:2 Photo</option>
    </select></label>
    <label>Max Size <select id="bat-edge">
     <option value="0">Original</option>
     <option value="1080">1080 px</option>
     <option value="1600">1600 px</option>
     <option value="2048" selected>2048 px</option>
     <option value="3840">4K (3840 px)</option>
    </select></label>
   </div>
   <div class="up-grid" style="margin-bottom:6px">
    <label>Frame Style <select id="bat-frame">
     <option value="none" selected>No Frame</option>
     <option value="gallery">White Gallery</option>
     <option value="polaroid">Polaroid Frame</option>
     <option value="film35">35mm Black Border</option>
    </select></label>
    <label>Format <select id="bat-fmt">
     <option value="image/jpeg" selected>JPEG (.jpg)</option>
     <option value="image/webp">WebP (.webp)</option>
     <option value="image/png">PNG (.png)</option>
    </select></label>
   </div>
   <label style="display:flex;flex-direction:column;gap:4px;margin:6px 0;font-size:11.5px;color:var(--v2-mute)">Watermark Text (Optional)
    <input type="text" id="bat-wm-text" placeholder="e.g. © Totone Atelier" value="">
   </label>
   <div class="up-grid">
    <label>Watermark Pos <select id="bat-wm-pos">
     <option value="br" selected>Bottom Right</option>
     <option value="bl">Bottom Left</option>
     <option value="center">Center</option>
    </select></label>
    <label>Quality <input type="range" id="bat-qual" min="60" max="100" value="${st.quality}"><output>${st.quality}%</output></label>
   </div>
  </div>

  <p class="note" id="bat-prog" role="status" style="margin:6px 2px">100% local offline batch engine — zero uploads.</p>
 `;

 $('bat-pick-btn')?.addEventListener('click',()=>$('bat-files')?.click());
 $('bat-files')?.addEventListener('change',e=>{loadFiles(e.target.files);e.target.value=''});
 $('bat-add-cur')?.addEventListener('click',addActiveCanvasToBatch);
 $('bat-demo-btn')?.addEventListener('click',loadDemoBatch);
 $('bat-clear-btn')?.addEventListener('click',()=>{st.items=[];st.selIdx=0;renderQueueUI();updateBatchPreview()});

 $('bat-queue')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-bi]');if(!b)return;
  st.selIdx=Number(b.dataset.bi);
  renderQueueUI();updateBatchPreview();
 });

 const dz=$('bat-dropzone');
 if(dz){
  dz.addEventListener('dragover',e=>{e.preventDefault();dz.style.outline='2px solid var(--v2-white)'});
  dz.addEventListener('dragleave',()=>{dz.style.outline=''});
  dz.addEventListener('drop',e=>{e.preventDefault();dz.style.outline='';if(e.dataTransfer?.files?.length)loadFiles(e.dataTransfer.files)});
 }

 $('bat-look')?.addEventListener('change',e=>{st.look=e.target.value;updateBatchPreview()});
 $('bat-aspect')?.addEventListener('change',e=>{st.aspect=e.target.value;updateBatchPreview()});
 $('bat-edge')?.addEventListener('change',e=>{st.maxEdge=Number(e.target.value);updateBatchPreview()});
 $('bat-frame')?.addEventListener('change',e=>{st.frame=e.target.value;updateBatchPreview()});
 $('bat-fmt')?.addEventListener('change',e=>{st.format=e.target.value});
 $('bat-wm-text')?.addEventListener('input',e=>{st.wmText=e.target.value;updateBatchPreview()});
 $('bat-wm-pos')?.addEventListener('change',e=>{st.wmPos=e.target.value;updateBatchPreview()});

 const bindR=(id,key,suf)=>{
  $(id)?.addEventListener('input',e=>{
   st[key]=Number(e.target.value);
   if(e.target.nextElementSibling)e.target.nextElementSibling.value=st[key]+suf;
   updateBatchPreview();
  });
 };
 bindR('bat-exp','exp','');
 bindR('bat-con','con','');
 bindR('bat-sat','sat','');
 bindR('bat-warm','warm','');
 bindR('bat-vig','vig','%');
 bindR('bat-grain','grain','%');
 bindR('bat-qual','quality','%');

 $('bat-export-zip')?.addEventListener('click',runBatchZipExport);

 renderQueueUI();
 updateBatchPreview();
}

window._totoneBatch={
 loadDemo:loadDemoBatch,
 addCurrent:addActiveCanvasToBatch,
 exportZip:runBatchZipExport
};

function init(){
 buildBatchPanel();
 document.querySelectorAll('.tabs button[data-t="batch"]').forEach(btn=>{
  btn.addEventListener('click',()=>{buildBatchPanel();setTimeout(updateBatchPreview,40)});
 });
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();
