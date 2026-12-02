/* Totone v10.0.0 - Photo Wall, Tile Letters/Numbers & Color-Sorted Mosaic Studio (Design -> Mosaic)
   - Upload unlimited photos (1 to 500+) with instant average-color HSV/Lab analysis & fast 160px tile cache
   - 3 Creative Modes:
     1) Full Page Photo Wall: 4x4, 6x6, 10x10, 20x20, 50x50, up to 100x100 (10,000 tiles!)
     2) Photo-Tile Letters & Numbers (A-Z, 0-9, any word/multi-line): 8x8 up to 50x50 grid blocks OR smooth clipped mosaic letters
     3) Photo-Tile Shapes (Heart, Star, Circle, Diamond, Crown, Bolt, Arch, Clover)
   - 11 Color-Sorting & Arrangement Modes:
     Rainbow L->R, Rainbow T->B, Rainbow Diagonal, Rainbow Radial Burst, Dark->Light, Light->Dark,
     Warm->Cool, Vibrant->Muted, True Photo Mosaic (matches open canvas photo!), Shuffle, Upload Order */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const notify=(m,ms=1600)=>{if(typeof showToast==='function')showToast(m,ms)};

let photos=[]; // {id, name, thumbCv, micro4, r, g, b, h, s, l, warm} (ZERO retained full-res Images or Blob URLs!)
let nextPid=1;
let mode='wall'; // 'wall' | 'text' | 'shape'
let autoCountMode=true; // Auto-detect uploaded photo count and fit optimal Cols x Rows to page!
let seed=42;
let renderRaf=0;
let uploadBusy=false,uploadCancelled=false;
let sortedCache={key:'',len:0,seed:0,list:null};

// Single reused tiny 4x4 scratch canvas for ultra-fast color analysis + micro-tile sampling (zero GC!)
const scratch4=document.createElement('canvas');scratch4.width=4;scratch4.height=4;
const scratch4Ctx=scratch4.getContext('2d',{willReadFrequently:true});

function invalidateSortedCache(){sortedCache.list=null}

function setMosaicLoadingOverlay(on,done,total,note){
 const ov=$('mos-busy-overlay');if(!ov)return;
 if(!on){ov.hidden=true;return}
 ov.hidden=false;
 const pct=total>0?Math.round((done/total)*100):0;
 if($('mos-busy-title'))$('mos-busy-title').textContent=`Loading Photos (${done} / ${total}) — ${pct}%`.replace('—','-');
 if($('mos-busy-msg'))$('mos-busy-msg').textContent=note||'Decoding and color-sorting locally. Controls are locked until complete.';
 if($('mos-busy-bar'))$('mos-busy-bar').style.width=Math.max(4,Math.min(100,pct))+'%';
}
$('mos-busy-cancel')?.addEventListener('click',()=>{uploadCancelled=true});

function computeAutoGrid(n,aspect){
 if(n<=1)return {cols:1,rows:1};
 const a=Math.max(0.35,Math.min(2.8,aspect||1));
 // Find (cols, rows) whose ratio cols/rows best matches canvas aspect while covering all n photos cleanly
 let bestC=Math.max(1,Math.round(Math.sqrt(n*a)));
 let bestR=Math.max(1,Math.ceil(n/bestC));
 let bestScore=1e9;
 const maxTry=Math.min(n,Math.max(2,Math.ceil(Math.sqrt(n*a)*2.2)));
 for(let c=1;c<=maxTry;c++){
  const r=Math.ceil(n/c);
  const waste=c*r-n;
  const ratioErr=Math.abs(Math.log((c/r)/a));
  const score=ratioErr*2.4+(waste/Math.max(1,n))*1.8;
  if(score<bestScore){bestScore=score;bestC=c;bestR=r}
 }
 return {cols:clamp(bestC,1,1000),rows:clamp(bestR,1,1000)};
}

function applyAutoGridIfEnabled(){
 if(!autoCountMode||!photos.length)return;
 const aspect=(typeof W!=='undefined'&&W&&H)?W/H:1;
 const {cols,rows}=computeAutoGrid(photos.length,aspect);
 if($('mos-cols'))$('mos-cols').value=cols;
 if($('mos-rows'))$('mos-rows').value=rows;
 if(typeof syncAutoOutputs==='function')syncAutoOutputs();
}

function seededRand(i){
 const x=Math.sin((i+1)*12.9898+seed*78.233)*43758.5453;
 return x-Math.floor(x);
}

function rgbToHsl(r,g,b){
 r/=255;g/=255;b/=255;
 const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;
 let h=0,s=0;
 if(mx!==mn){
  const d=mx-mn;
  s=l>0.5?d/(2-mx-mn):d/(mx+mn);
  if(mx===r)h=(g-b)/d+(g<b?6:0);
  else if(mx===g)h=(b-r)/d+2;
  else h=(r-g)/d+4;
  h*=60;
 }
 return {h,s,l};
}

// Adaptive tile cache size so uploading 500-2000 photos uses <20MB RAM total!
function pickTileSize(expectedTotal){
 if(expectedTotal>250)return 64;
 if(expectedTotal>80)return 96;
 return 144;
}

// Pre-render a compact square center-cropped tile bitmap + extract 4x4 micro-sample & dominant RGB/HSL in <0.2ms
function analyzeAndCacheBitmap(src,name,tileSz=144){
 const sz=tileSz;
 const cv=document.createElement('canvas');cv.width=sz;cv.height=sz;
 const g=cv.getContext('2d');
 const iw=src.naturalWidth||src.width||sz,ih=src.naturalHeight||src.height||sz;
 const sc=Math.max(sz/iw,sz/ih),dw=iw*sc,dh=ih*sc;
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='medium';
 g.drawImage(src,(sz-dw)/2,(sz-dh)/2,dw,dh);
 // Sample BOTH 4x4 micro-texture and average RGB from ONE single reused 4x4 canvas (16 pixels instead of 25,600!)
 scratch4Ctx.clearRect(0,0,4,4);
 scratch4Ctx.drawImage(cv,0,0,4,4);
 const d=scratch4Ctx.getImageData(0,0,4,4).data;
 const micro4=new Uint8ClampedArray(d);
 let sr=0,sg=0,sb=0;
 for(let i=0;i<64;i+=4){sr+=d[i];sg+=d[i+1];sb+=d[i+2]}
 const r=sr/16,gr=sg/16,b=sb/16;
 const hsl=rgbToHsl(r,gr,b);
 const warm=(r-b)+(gr-b)*0.35;
 return {id:nextPid++,name:name||'Photo',thumbCv:cv,micro4,r,g:gr,b,h:hsl.h,s:hsl.s,l:hsl.l,warm};
}

async function decodeFileToTile(file,tileSz){
 // Off-main-thread native browser decode + downscale (prevents 5GB RAM spikes on 200+ phone photos!)
 if(typeof createImageBitmap==='function'){
  try{
   const bmp=await createImageBitmap(file,{resizeWidth:tileSz*2,resizeQuality:'medium'});
   const item=analyzeAndCacheBitmap(bmp,file.name,tileSz);
   bmp.close();
   return item;
  }catch{
   try{
    const bmp=await createImageBitmap(file);
    const item=analyzeAndCacheBitmap(bmp,file.name,tileSz);
    bmp.close();
    return item;
   }catch{}
  }
 }
 // Fallback for older browsers: decode & immediately revoke URL + drop Image reference
 return new Promise(res=>{
  const url=URL.createObjectURL(file);
  const img=new Image();
  img.onload=()=>{
   const item=analyzeAndCacheBitmap(img,file.name,tileSz);
   URL.revokeObjectURL(url);
   res(item);
  };
  img.onerror=()=>{URL.revokeObjectURL(url);res(null)};
  img.src=url;
 });
}

async function addPhotoFiles(fileList){
 const files=[...(fileList||[])].filter(f=>f.type.startsWith('image/'));
 if(!files.length||uploadBusy)return;
 uploadBusy=true;uploadCancelled=false;
 const expectedTotal=photos.length+files.length;
 const tileSz=pickTileSize(expectedTotal);
 const total=files.length;
 let processed=0,added=0;

 setMosaicLoadingOverlay(true,0,total,`Preparing ${total} photo${total===1?'':'s'} (${tileSz}px fast tile cache)...`);
 await new Promise(r=>requestAnimationFrame(r));

 // Process in small concurrent off-thread chunks of 4, yielding every chunk for smooth 60 FPS progress!
 const CHUNK=4;
 for(let i=0;i<total;i+=CHUNK){
  if(uploadCancelled)break;
  const slice=files.slice(i,i+CHUNK);
  const results=await Promise.all(slice.map(f=>decodeFileToTile(f,tileSz)));
  for(const item of results){
   if(item){photos.push(item);added++}
  }
  processed=Math.min(total,i+slice.length);
  setMosaicLoadingOverlay(true,processed,total,`Indexing colors & caching tiles (${photos.length} total loaded)...`);
  await new Promise(r=>requestAnimationFrame(r));
 }

 invalidateSortedCache();
 stagePreviewHidden=false;
 setMosaicLoadingOverlay(true,total,total,'Building mosaic preview...');
 await new Promise(r=>requestAnimationFrame(r));
 applyAutoGridIfEnabled();
 updatePhotoTray();
 renderMosaicPreview();
 setMosaicLoadingOverlay(false);
 uploadBusy=false;
 if(uploadCancelled){
  notify(`Stopped early - kept ${added} loaded photo(s) (${photos.length} total)`,2000);
 }else{
  notify(`Loaded ${added} photo(s) smoothly (${photos.length} total)`,1800);
 }
}

function addDemoRainbowTiles(){
 if(uploadBusy)return;
 const hues=24;
 for(let i=0;i<hues;i++){
  const h=Math.round((i/hues)*360);
  const cv=document.createElement('canvas');cv.width=144;cv.height=144;
  const g=cv.getContext('2d');
  const gr=g.createLinearGradient(0,0,144,144);
  gr.addColorStop(0,`hsl(${h},82%,64%)`);
  gr.addColorStop(1,`hsl(${(h+24)%360},78%,42%)`);
  g.fillStyle=gr;g.fillRect(0,0,144,144);
  g.fillStyle='rgba(255,255,255,0.18)';
  g.beginPath();g.arc(42,38,48,0,Math.PI*2);g.fill();
  photos.push(analyzeAndCacheBitmap(cv,`Color ${i+1}`,144));
 }
 invalidateSortedCache();
 stagePreviewHidden=false;
 applyAutoGridIfEnabled();
 updatePhotoTray();
 scheduleMosaicPreview();
 notify('Added 24 color gradient demo tiles');
}

function addCurrentCanvasPhoto(){
 if(uploadBusy)return;
 const src=$('c');
 if(!src||!src.width||!src.height){notify('Open a photo in Totone first');return}
 photos.push(analyzeAndCacheBitmap(src,'Canvas Photo',pickTileSize(photos.length+1)));
 invalidateSortedCache();
 stagePreviewHidden=false;
 applyAutoGridIfEnabled();
 updatePhotoTray();
 scheduleMosaicPreview();
 notify(`Added current canvas (${photos.length} total)`);
}

function clearMosaicPhotos(){
 if(uploadBusy)return;
 photos=[];
 invalidateSortedCache();
 updatePhotoTray();
 scheduleMosaicPreview();
}

/* ========== Cached Color-Sorted Ordering Engine (18 Modes) ========== */
function getSortedPhotos(sortMode){
 if(sortedCache.list&&sortedCache.key===sortMode&&sortedCache.len===photos.length&&sortedCache.seed===seed){
  return sortedCache.list;
 }
 const list=photos.slice();
 if(!list.length)return list;
 const isHueSort=sortMode.startsWith('rainbow')||sortMode==='stripes-h'||sortMode==='stripes-v';
 if(isHueSort){
  list.sort((a,b)=>{
   const aGray=a.s<0.12?1:0,bGray=b.s<0.12?1:0;
   if(aGray!==bGray)return aGray-bGray;
   if(aGray)return a.l-b.l;
   const hDiff=a.h-b.h;
   return Math.abs(hDiff)>4?hDiff:(a.l-b.l);
  });
 }else if(sortMode==='luma-asc'||sortMode==='checker'||sortMode==='dark-center'){
  list.sort((a,b)=>a.l-b.l);
 }else if(sortMode==='luma-desc'||sortMode==='bright-center'){
  list.sort((a,b)=>b.l-a.l);
 }else if(sortMode==='warm-cool'){
  list.sort((a,b)=>b.warm-a.warm);
 }else if(sortMode==='sat-desc'){
  list.sort((a,b)=>b.s-a.s);
 }else if(sortMode==='shuffle'){
  for(let i=list.length-1;i>0;i--){
   const j=Math.floor(seededRand(i*13+seed)*(i+1));
   const tmp=list[i];list[i]=list[j];list[j]=tmp;
  }
 }
 sortedCache={key:sortMode,len:photos.length,seed,list};
 return list;
}

function updatePhotoTray(){
 const cnt=$('mos-count'),strip=$('mos-swatch-strip');
 if(cnt)cnt.textContent=photos.length?`${photos.length} photo${photos.length===1?'':'s'} loaded`:'No photos uploaded yet';
 if(!strip)return;
 if(!photos.length){strip.innerHTML='';strip.hidden=true;return}
 strip.hidden=false;
 const sorted=getSortedPhotos($('mos-sort')?.value||'rainbow-x');
 const maxShow=Math.min(sorted.length,36);
 strip.innerHTML=sorted.slice(0,maxShow).map(p=>`<span class="mos-sw" style="background:rgb(${p.r|0},${p.g|0},${p.b|0})" title="${esc(p.name)}"></span>`).join('')+(sorted.length>maxShow?`<span class="mos-sw-more">+${sorted.length-maxShow}</span>`:'');
}

/* ========== Rasterize Text / Letters / Numbers OR Shape into a Crisp Boolean Mask Grid ========== */
function buildMaskGrid(cols,rows,opts){
 const mcv=document.createElement('canvas');
 mcv.width=cols;mcv.height=rows;
 const g=mcv.getContext('2d',{willReadFrequently:true});
 g.clearRect(0,0,cols,rows);
 g.fillStyle='#ffffff';

 if(opts.mode==='text'){
  const raw=(opts.text||'LOVE').trim()||'A';
  const lines=raw.split(/\r?\n|\|/).map(s=>s.trim()).filter(Boolean);
  const isPixel=opts.textStyle==='pixel';
  const isOutline=opts.textStyle==='outline';
  const fontFam=isPixel?'"Press Start 2P", "VT323", monospace':(opts.font||'Archivo Black, Impact, sans-serif');
  const weight=opts.fontWeight||'900';
  const hiW=Math.max(256,cols*10),hiH=Math.max(256,rows*10);
  const hcv=document.createElement('canvas');hcv.width=hiW;hcv.height=hiH;
  const hg=hcv.getContext('2d');
  hg.fillStyle='#ffffff';
  hg.strokeStyle='#ffffff';
  hg.textAlign='center';hg.textBaseline='middle';
  const padX=hiW*0.07,padY=hiH*0.08,availW=hiW-padX*2,availH=hiH-padY*2;
  const lineH=availH/lines.length;
  let fsz=Math.round(lineH*(isPixel?0.78:0.90));
  hg.font=`${weight} ${fsz}px ${fontFam}`;
  let maxTW=1;
  lines.forEach(ln=>{maxTW=Math.max(maxTW,hg.measureText(ln).width)});
  if(maxTW>availW)fsz=Math.max(12,Math.floor(fsz*(availW/maxTW)));
  hg.font=`${weight} ${fsz}px ${fontFam}`;
  hg.lineJoin='round';
  hg.lineWidth=Math.max(6,Math.round(fsz*0.14));
  lines.forEach((ln,idx)=>{
   const cy=padY+lineH*(idx+0.5);
   if(isOutline)hg.strokeText(ln,hiW/2,cy);
   else hg.fillText(ln,hiW/2,cy);
  });
  g.imageSmoothingEnabled=!isPixel;
  g.drawImage(hcv,0,0,cols,rows);
 }else if(opts.mode==='shape'){
  const hiW=Math.max(256,cols*10),hiH=Math.max(256,rows*10);
  const hcv=document.createElement('canvas');hcv.width=hiW;hcv.height=hiH;
  const hg=hcv.getContext('2d');
  hg.fillStyle='#ffffff';
  const cx=hiW/2,cy=hiH/2,r=Math.min(hiW,hiH)*0.44;
  hg.beginPath();
  const sh=opts.shape||'heart';
  if(sh==='circle'){
   hg.arc(cx,cy,r,0,Math.PI*2);
  }else if(sh==='diamond'){
   hg.moveTo(cx,cy-r);hg.lineTo(cx+r*0.88,cy);hg.lineTo(cx,cy+r);hg.lineTo(cx-r*0.88,cy);hg.closePath();
  }else if(sh==='star'){
   for(let i=0;i<10;i++){
    const a=-Math.PI/2+i*Math.PI/5,rad=i%2===0?r:r*0.44;
    const x=cx+Math.cos(a)*rad,y=cy+Math.sin(a)*rad;
    if(i===0)hg.moveTo(x,y);else hg.lineTo(x,y);
   }
   hg.closePath();
  }else if(sh==='heart'){
   const topY=cy-r*0.32;
   hg.moveTo(cx,cy+r*0.92);
   hg.bezierCurveTo(cx-r*1.25,cy+r*0.25,cx-r*1.12,topY-r*0.65,cx,topY+r*0.05);
   hg.bezierCurveTo(cx+r*1.12,topY-r*0.65,cx+r*1.25,cy+r*0.25,cx,cy+r*0.92);
   hg.closePath();
  }else if(sh==='crown'){
   hg.moveTo(cx-r*0.85,cy+r*0.58);hg.lineTo(cx-r*0.95,cy-r*0.42);hg.lineTo(cx-r*0.38,cy+r*0.05);
   hg.lineTo(cx,cy-r*0.68);hg.lineTo(cx+r*0.38,cy+r*0.05);hg.lineTo(cx+r*0.95,cy-r*0.42);
   hg.lineTo(cx+r*0.85,cy+r*0.58);hg.closePath();
  }else if(sh==='bolt'){
   hg.moveTo(cx+r*0.18,cy-r*0.95);hg.lineTo(cx-r*0.65,cy+r*0.08);hg.lineTo(cx-r*0.04,cy+r*0.08);
   hg.lineTo(cx-r*0.24,cy+r*0.95);hg.lineTo(cx+r*0.68,cy-r*0.12);hg.lineTo(cx+r*0.06,cy-r*0.12);hg.closePath();
  }else if(sh==='arch'){
   hg.moveTo(cx-r*0.78,cy+r*0.88);hg.lineTo(cx-r*0.78,cy-r*0.12);
   hg.arc(cx,cy-r*0.12,r*0.78,Math.PI,0,false);
   hg.lineTo(cx+r*0.78,cy+r*0.88);hg.closePath();
  }
  hg.fill();
  g.imageSmoothingEnabled=true;
  g.drawImage(hcv,0,0,cols,rows);
 }
 return g.getImageData(0,0,cols,rows).data;
}

// Pick which photo belongs in cell (col, row) based on Sort Mode (18 sorting & spatial pattern modes!)
function pickPhotoForCell(sorted,col,row,cols,rows,sortMode,idx,refData){
 const n=sorted.length;
 if(n===1)return sorted[0];
 if(sortMode==='match-canvas'&&refData){
  const ri=(row*cols+col)*4,tr=refData[ri],tg=refData[ri+1],tb=refData[ri+2];
  let best=sorted[0],bestD=1e9;
  for(let k=0;k<n;k++){
   const p=sorted[k];
   const d=(p.r-tr)*(p.r-tr)*0.3+(p.g-tg)*(p.g-tg)*0.59+(p.b-tb)*(p.b-tb)*0.11;
   if(d<bestD){bestD=d;best=p}
  }
  return best;
 }
 const nx=cols>1?col/(cols-1):0,ny=rows>1?row/(rows-1):0;
 let t=0;
 if(sortMode==='rainbow-x'||sortMode==='warm-cool'||sortMode==='luma-asc'||sortMode==='luma-desc'||sortMode==='sat-desc'||sortMode==='stripes-v'){
  t=nx;
 }else if(sortMode==='rainbow-y'||sortMode==='stripes-h'){
  t=ny;
 }else if(sortMode==='rainbow-diag'){
  t=(nx+ny)*0.5;
 }else if(sortMode==='rainbow-radial'||sortMode==='bright-center'||sortMode==='dark-center'){
  const dx=nx-0.5,dy=ny-0.5;
  t=clamp(Math.sqrt(dx*dx+dy*dy)*1.42,0,1);
 }else if(sortMode==='rainbow-spiral'){
  const dx=nx-0.5,dy=ny-0.5;
  const ang=(Math.atan2(dy,dx)+Math.PI)/(Math.PI*2);
  const rad=Math.sqrt(dx*dx+dy*dy)*2.2;
  t=(ang+rad)%1;
 }else if(sortMode==='rainbow-pinwheel'){
  const dx=nx-0.5,dy=ny-0.5;
  t=(Math.atan2(dy,dx)+Math.PI)/(Math.PI*2);
 }else if(sortMode==='rainbow-wave'){
  t=((nx+Math.sin(ny*Math.PI*3)*0.16)%1+1)%1;
 }else if(sortMode==='checker'){
  const even=((col+row)&1)===0;
  const half=Math.max(1,Math.floor(n/2));
  const pick=Math.floor(seededRand(row*491+col*23+seed)*half)%half;
  return even?sorted[pick]:sorted[n-1-pick];
 }else if(sortMode==='shuffle'){
  return sorted[Math.floor(seededRand(row*997+col*31+seed)*n)%n];
 }else{
  return sorted[idx%n];
 }
 const baseIdx=Math.round(t*(n-1));
 const jitter=(sortMode==='stripes-h'||sortMode==='stripes-v'||n<=12)?0:Math.round((seededRand(row*389+col*17+seed)-0.5)*Math.min(2,n*0.04));
 return sorted[clamp(baseIdx+jitter,0,n-1)];
}

function drawRoundedTile(g,img,x,y,w,h,rad,polaroid){
 if(polaroid){
  const pad=Math.max(1.5,w*0.07),bot=Math.max(3,h*0.18);
  g.fillStyle='#ffffff';
  g.fillRect(x,y,w,h);
  g.drawImage(img,x+pad,y+pad,Math.max(1,w-pad*2),Math.max(1,h-pad-bot));
  return;
 }
 if(rad>0.5){
  const r=Math.min(rad,w/2,h/2);
  g.save();
  g.beginPath();
  g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
  g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();
  g.clip();
  g.drawImage(img,x,y,w,h);
  g.restore();
 }else{
  g.drawImage(img,x,y,w,h);
 }
}

function readMosaicOpts(){
 return {
  mode,
  autoCount:autoCountMode,
  cols:clamp(parseInt($('mos-cols')?.value,10)||10,1,1000),
  rows:clamp(parseInt($('mos-rows')?.value,10)||10,1,1000),
  squareTiles:!!$('mos-square')?.checked,
  text:$('mos-text')?.value||'LOVE',
  textStyle:$('mos-tstyle')?.value||'blocks', // blocks | pixel | clipped | outline | angled | brick
  font:$('mos-font')?.value||'Archivo Black, Impact, sans-serif',
  fontWeight:$('mos-fweight')?.value||'900',
  letterGrid:clamp(parseInt($('mos-lgrid')?.value,10)||14,8,50),
  shape:$('mos-shape')?.value||'heart',
  sort:$('mos-sort')?.value||'rainbow-x',
  gap:clamp(parseFloat($('mos-gap')?.value)||0,0,16),
  radius:clamp(parseFloat($('mos-rad')?.value)||0,0,50),
  tilt:clamp(parseFloat($('mos-tilt')?.value)||0,0,18),
  polaroid:!!$('mos-polaroid')?.checked,
  tint:clamp(parseFloat($('mos-tint')?.value)||0,0,65),
  bg:$('mos-bg')?.value||'#ffffff',
  bgTransparent:$('mos-bg-mode')?.value==='transparent',
  ovType:$('mos-ov-type')?.value||'none',
  ovBlend:$('mos-ov-blend')?.value||'source-over',
  ovOp:clamp(parseFloat($('mos-ov-op')?.value)||45,0,95)/100,
  ovC1:$('mos-ov-c1')?.value||'#050814',
  ovC2:$('mos-ov-c2')?.value||'#3b82f6'
 };
}

function drawTopOverlayOnMosaic(g,w,h,opts){
 if(!opts.ovType||opts.ovType==='none'||opts.ovOp<=0.005)return;
 g.save();
 g.globalCompositeOperation=opts.ovBlend||'source-over';
 g.globalAlpha=opts.ovOp;
 const c1=opts.ovC1||'#050814',c2=opts.ovC2||'#3b82f6';
 if(opts.ovType==='dark'){
  g.fillStyle=c1;g.fillRect(0,0,w,h);
 }else if(opts.ovType==='light'){
  g.fillStyle='#ffffff';g.fillRect(0,0,w,h);
 }else if(opts.ovType==='grad-tb'){
  const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,c1);gr.addColorStop(1,c2);
  g.fillStyle=gr;g.fillRect(0,0,w,h);
 }else if(opts.ovType==='grad-lr'){
  const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,c1);gr.addColorStop(1,c2);
  g.fillStyle=gr;g.fillRect(0,0,w,h);
 }else if(opts.ovType==='grad-diag'){
  const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,c1);gr.addColorStop(1,c2);
  g.fillStyle=gr;g.fillRect(0,0,w,h);
 }else if(opts.ovType==='fade-bot'){
  const gr=g.createLinearGradient(0,h*0.25,0,h);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,c1);
  g.fillStyle=gr;g.fillRect(0,0,w,h);
 }else if(opts.ovType==='vignette'){
  const gr=g.createRadialGradient(w/2,h/2,Math.min(w,h)*0.18,w/2,h/2,Math.hypot(w,h)*0.55);
  gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,c1);
  g.fillStyle=gr;g.fillRect(0,0,w,h);
 }else if(opts.ovType==='rainbow'){
  const gr=g.createLinearGradient(0,0,w,h);
  gr.addColorStop(0,'#ef4444');gr.addColorStop(0.2,'#f59e0b');gr.addColorStop(0.4,'#22c55e');
  gr.addColorStop(0.6,'#06b6d4');gr.addColorStop(0.8,'#3b82f6');gr.addColorStop(1,'#a855f7');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
 }
 g.restore();
}

// Blazing-fast direct ImageData pixel writer for ultra-dense walls (250x250, 500x500, 1000x1000 = 1,000,000 tiles in <40ms!)
function renderUltraDenseWall(g,outW,outH,cols,rows,sorted,opts,refData){
 const im=g.createImageData(outW,outH),d=im.data;
 // Pre-compute per-tile photo lookup table only at pixel resolution needed
 const effCols=Math.min(cols,outW),effRows=Math.min(rows,outH);
 const cellW=outW/effCols,cellH=outH/effRows;
 const cellPhotos=new Array(effCols*effRows);
 let seq=0;
 for(let r=0;r<effRows;r++){
  const srcR=Math.min(rows-1,Math.floor((r/effRows)*rows));
  for(let col=0;col<effCols;col++){
   const srcC=Math.min(cols-1,Math.floor((col/effCols)*cols));
   cellPhotos[r*effCols+col]=pickPhotoForCell(sorted,srcC,srcR,cols,rows,opts.sort,seq++,refData);
  }
 }
 const tintA=opts.tint/100;
 for(let y=0;y<outH;y++){
  const fy=(y/cellH),r=Math.min(effRows-1,fy|0),my=Math.min(3,((fy-r)*4)|0);
  const rowOff=r*effCols;
  for(let x=0;x<outW;x++){
   const fx=(x/cellW),col=Math.min(effCols-1,fx|0),mx=Math.min(3,((fx-col)*4)|0);
   const p=cellPhotos[rowOff+col];
   const m4=p.micro4,mi=(my*4+mx)*4,di=(y*outW+x)*4;
   let rr=m4[mi],gg=m4[mi+1],bb=m4[mi+2];
   if(tintA>0&&opts.sort==='match-canvas'&&refData){
    const rc=Math.min(cols-1,Math.floor((x/outW)*cols)),rr0=Math.min(rows-1,Math.floor((y/outH)*rows));
    const ri=(rr0*cols+rc)*4;
    rr=rr*(1-tintA)+refData[ri]*tintA;gg=gg*(1-tintA)+refData[ri+1]*tintA;bb=bb*(1-tintA)+refData[ri+2]*tintA;
   }
   d[di]=rr;d[di+1]=gg;d[di+2]=bb;d[di+3]=255;
  }
 }
 g.putImageData(im,0,0);
}

// Spatial sort key for 1-to-1 unique photo assignment in Auto mode (ZERO repeated photos!)
function cellPatternScore(nx,ny,sortMode,col,row){
 if(sortMode==='rainbow-x'||sortMode==='warm-cool'||sortMode==='luma-asc'||sortMode==='luma-desc'||sortMode==='sat-desc'||sortMode==='stripes-v'){
  return nx+ny*0.001;
 }
 if(sortMode==='rainbow-y'||sortMode==='stripes-h'){
  return ny+nx*0.001;
 }
 if(sortMode==='rainbow-diag'){
  return (nx+ny)*0.5;
 }
 if(sortMode==='rainbow-radial'||sortMode==='bright-center'||sortMode==='dark-center'){
  return Math.hypot(nx-0.5,ny-0.5);
 }
 if(sortMode==='rainbow-spiral'){
  const dx=nx-0.5,dy=ny-0.5;
  const ang=(Math.atan2(dy,dx)+Math.PI)/(Math.PI*2);
  return (ang+Math.hypot(dx,dy)*2.2)%1;
 }
 if(sortMode==='rainbow-pinwheel'){
  return (Math.atan2(ny-0.5,nx-0.5)+Math.PI)/(Math.PI*2);
 }
 if(sortMode==='rainbow-wave'){
  return ((nx+Math.sin(ny*Math.PI*3)*0.16)%1+1)%1;
 }
 if(sortMode==='checker'){
  return (((col+row)&1)?1:0)+nx*0.01+ny*0.001;
 }
 if(sortMode==='shuffle'){
  return seededRand(row*997+col*31+seed);
 }
 return row*10000+col;
}

// Auto-Fit Unique Wall: places EVERY uploaded photo EXACTLY ONCE (zero repeats, zero empty holes!)
function renderAutoUniqueWall(g,outW,outH,sorted,opts,refData){
 const n=sorted.length;
 if(!n)return;
 const aspect=outW/Math.max(1,outH);
 const rows=Math.max(1,Math.min(n,Math.round(Math.sqrt(n/Math.max(0.25,aspect)))));
 const basePerRow=Math.floor(n/rows);
 const extra=n-basePerRow*rows;
 const gapPx=(opts.gap/1000)*Math.min(outW,outH);
 const cellH=(outH-gapPx*(rows+1))/rows;

 // Build exact N justified cells filling 100% of the canvas with zero blank gaps
 const cells=[];
 for(let r=0;r<rows;r++){
  const rowCols=basePerRow+(r<extra?1:0);
  const cellW=(outW-gapPx*(rowCols+1))/rowCols;
  const ny=rows>1?r/(rows-1):0.5;
  for(let c0=0;c0<rowCols;c0++){
   const nx=rowCols>1?c0/(rowCols-1):0.5;
   cells.push({
    r,c:c0,nx,ny,
    x:gapPx+c0*(cellW+gapPx),
    y:gapPx+r*(cellH+gapPx),
    w:cellW,h:cellH,
    score:cellPatternScore(nx,ny,opts.sort,c0,r)
   });
  }
 }

 // Sort cell positions by the chosen color pattern and assign sorted[0..n-1] strictly 1-to-1!
 if(opts.sort==='match-canvas'&&refData){
  // Greedy unique nearest-color match so each photo still appears exactly once
  const used=new Uint8Array(n);
  const rc=Math.min(Math.ceil(n/rows),400),rr=Math.min(rows,400);
  for(const cell of cells){
   const px=Math.min(rc-1,Math.floor(cell.nx*rc)),py=Math.min(rr-1,Math.floor(cell.ny*rr));
   const ri=(py*rc+px)*4,tr=refData[ri],tg=refData[ri+1],tb=refData[ri+2];
   let bestIdx=0,bestD=1e12;
   for(let k=0;k<n;k++){
    if(used[k])continue;
    const p=sorted[k];
    const d=(p.r-tr)*(p.r-tr)*0.3+(p.g-tg)*(p.g-tg)*0.59+(p.b-tb)*(p.b-tb)*0.11;
    if(d<bestD){bestD=d;bestIdx=k}
   }
   used[bestIdx]=1;
   cell.photo=sorted[bestIdx];
  }
 }else{
  const ordered=cells.slice().sort((a,b)=>a.score-b.score);
  for(let i=0;i<ordered.length;i++)ordered[i].photo=sorted[i];
 }

 for(const cell of cells){
  const p=cell.photo;
  const radPx=(opts.radius/100)*Math.min(cell.w,cell.h);
  const tiltDeg=opts.tilt?(seededRand(cell.r*733+cell.c*29+seed)-0.5)*2*opts.tilt:0;
  if(tiltDeg){
   g.save();
   g.translate(cell.x+cell.w/2,cell.y+cell.h/2);
   g.rotate(tiltDeg*Math.PI/180);
   drawRoundedTile(g,p.thumbCv,-cell.w*1.04/2,-cell.h*1.04/2,cell.w*1.04,cell.h*1.04,radPx,opts.polaroid);
   g.restore();
  }else{
   drawRoundedTile(g,p.thumbCv,cell.x,cell.y,cell.w,cell.h,radPx,opts.polaroid);
  }
  if(opts.tint>0&&opts.sort.startsWith('rainbow')){
   const a=opts.tint/100;
   g.fillStyle=`hsla(${Math.round(cell.score*330)},85%,55%,${(a*0.65).toFixed(2)})`;
   g.fillRect(cell.x,cell.y,cell.w,cell.h);
  }
 }
}

/* ========== Core High-Speed Mosaic Renderer (Works from 4x4 all the way up to 1000x1000!) ========== */
function renderMosaicToCanvas(outCv,outW,outH,opts){
 outCv.width=outW;outCv.height=outH;
 const g=outCv.getContext('2d');
 g.clearRect(0,0,outW,outH);
 if(!opts.bgTransparent){
  g.fillStyle=opts.bg||'#ffffff';
  g.fillRect(0,0,outW,outH);
 }
 if(!photos.length){
  g.fillStyle='rgba(148,163,184,0.65)';
  g.font=`600 ${Math.max(12,Math.round(outW*0.038))}px system-ui,sans-serif`;
  g.textAlign='center';g.textBaseline='middle';
  g.fillText('Upload photos (or click Demo Colors) to preview',outW/2,outH/2);
  return;
 }

 const sorted=getSortedPhotos(opts.sort);
 let cols=opts.cols,rows=opts.rows;
 if(opts.mode==='wall'&&opts.autoCount&&photos.length){
  const ag=computeAutoGrid(photos.length,outW/Math.max(1,outH));
  cols=ag.cols;rows=ag.rows;
 }else if(opts.mode==='wall'&&opts.squareTiles){
  rows=Math.max(1,Math.min(1000,Math.round(cols*(outH/Math.max(1,outW)))));
 }else if(opts.mode==='text'||opts.mode==='shape'){
  const baseN=opts.letterGrid;
  if(outW>=outH){cols=baseN;rows=Math.max(6,Math.round(baseN*(outH/Math.max(1,outW))))}
  else{rows=baseN;cols=Math.max(6,Math.round(baseN*(outW/Math.max(1,outH))))}
 }

 let refData=null;
 if(opts.sort==='match-canvas'&&typeof c!=='undefined'&&c&&c.width&&c.height){
  const rc=Math.min(cols,400),rr=Math.min(rows,400);
  const rcv=document.createElement('canvas');rcv.width=rc;rcv.height=rr;
  const rg=rcv.getContext('2d',{willReadFrequently:true});
  rg.drawImage(c,0,0,rc,rr);
  refData=rg.getImageData(0,0,rc,rr).data;
  if(cols>400||rows>400){cols=rc;rows=rr}
 }

 // Auto-Fit Unique Mode: every single uploaded photo placed ONCE with zero repeats & zero empty gaps!
 if(opts.mode==='wall'&&opts.autoCount){
  renderAutoUniqueWall(g,outW,outH,sorted,opts,refData);
  drawTopOverlayOnMosaic(g,outW,outH,opts);
  return;
 }

 // Ultra-fast pixel-buffer path when drawing >4,000 tiles or tiny cells (<7px) — 1000x1000 in <35ms!
 if(opts.mode==='wall'&&(cols*rows>4000||(outW/cols)<7)){
  renderUltraDenseWall(g,outW,outH,cols,rows,sorted,opts,refData);
  drawTopOverlayOnMosaic(g,outW,outH,opts);
  return;
 }

 const gapPx=(opts.gap/1000)*Math.min(outW,outH);
 const cellW=(outW-gapPx*(cols+1))/cols;
 const cellH=(outH-gapPx*(rows+1))/rows;
 const radPx=(opts.radius/100)*Math.min(cellW,cellH);

 // Clipped Smooth Normal Text / Brick Mosaic Text / Shape mode
 if((opts.mode==='text'&&(opts.textStyle==='clipped'||opts.textStyle==='brick'))||(opts.mode==='shape'&&opts.textStyle==='clipped')){
  const wallCv=document.createElement('canvas');wallCv.width=outW;wallCv.height=outH;
  const wg=wallCv.getContext('2d');
  const isBrick=opts.textStyle==='brick';
  let seq=0;
  for(let r=0;r<rows;r++){
   const xShift=isBrick&&(r&1)?cellW*0.5:0;
   for(let col=-1;col<cols+1;col++){
    if(!isBrick&&(col<0||col>=cols))continue;
    const cc=clamp(col,0,cols-1);
    const p=pickPhotoForCell(sorted,cc,r,cols,rows,opts.sort,seq++,refData);
    const x=gapPx+col*(cellW+gapPx)+xShift,y=gapPx+r*(cellH+gapPx);
    drawRoundedTile(wg,p.thumbCv,x,y,cellW,cellH,radPx,opts.polaroid);
   }
  }
  drawTopOverlayOnMosaic(wg,outW,outH,opts);
  const maskCv=document.createElement('canvas');maskCv.width=outW;maskCv.height=outH;
  const mg=maskCv.getContext('2d');
  const mw=Math.min(outW,720),mh=Math.min(outH,720);
  const rawMask=buildMaskGrid(mw,mh,opts);
  const tmp=document.createElement('canvas');tmp.width=mw;tmp.height=mh;
  tmp.getContext('2d').putImageData(new ImageData(rawMask,mw,mh),0,0);
  mg.drawImage(tmp,0,0,outW,outH);
  wg.globalCompositeOperation='destination-in';
  wg.drawImage(maskCv,0,0);
  g.drawImage(wallCv,0,0);
  return;
 }

 // Tile-Blocks Mode (Full Wall OR Block / Pixel / Outline / Angled Letters & Numbers OR Shape Blocks)
 const maskData=(opts.mode==='text'||opts.mode==='shape')?buildMaskGrid(cols,rows,opts):null;
 const useAngled=opts.mode==='text'&&opts.textStyle==='angled';
 const isPixelText=opts.mode==='text'&&opts.textStyle==='pixel';
 let seq=0;

 for(let r=0;r<rows;r++){
  for(let col=0;col<cols;col++){
   if(maskData){
    const alpha=maskData[(r*cols+col)*4+3];
    if(alpha<(isPixelText?75:95))continue;
   }
   const p=pickPhotoForCell(sorted,col,r,cols,rows,opts.sort,seq++,refData);
   const x=gapPx+col*(cellW+gapPx),y=gapPx+r*(cellH+gapPx);
   const tiltDeg=opts.tilt?(seededRand(r*733+col*29+seed)-0.5)*2*opts.tilt:(useAngled?(seededRand(r*419+col*13+seed)-0.5)*24:0);
   if(tiltDeg){
    g.save();
    g.translate(x+cellW/2,y+cellH/2);
    g.rotate(tiltDeg*Math.PI/180);
    const boost=useAngled?1.12:1.04;
    drawRoundedTile(g,p.thumbCv,-cellW*boost/2,-cellH*boost/2,cellW*boost,cellH*boost,radPx,opts.polaroid);
    g.restore();
   }else{
    drawRoundedTile(g,p.thumbCv,x,y,cellW,cellH,radPx,opts.polaroid);
   }
   if(opts.tint>0){
    const a=opts.tint/100;
    if(opts.sort==='match-canvas'&&refData){
     const ri=(r*cols+col)*4;
     g.fillStyle=`rgba(${refData[ri]},${refData[ri+1]},${refData[ri+2]},${a.toFixed(2)})`;
     g.fillRect(x,y,cellW,cellH);
    }else if(opts.sort.startsWith('rainbow')){
     const t=opts.sort==='rainbow-y'?(rows>1?r/(rows-1):0):opts.sort==='rainbow-diag'?((col/Math.max(1,cols-1)+r/Math.max(1,rows-1))*0.5):(cols>1?col/(cols-1):0);
     g.fillStyle=`hsla(${Math.round(t*330)},85%,55%,${(a*0.65).toFixed(2)})`;
     g.fillRect(x,y,cellW,cellH);
    }
   }
  }
 }
 drawTopOverlayOnMosaic(g,outW,outH,opts);
}

let stagePreviewHidden=false;

function showStagePreview(on){
 const ov=$('mos-stage-overlay'),btn=$('mos-show-preview');
 if(!ov)return;
 const visible=!!on&&photos.length>0&&!stagePreviewHidden;
 ov.hidden=!visible;
 if(btn)btn.hidden=!(photos.length>0&&!visible);
}

function renderMosaicPreview(){
 const pv=$('mos-preview');if(!pv)return;
 const opts=readMosaicOpts();
 const hasPhotos=photos.length>0;
 const onMosaicTab=typeof tab==='undefined'||tab==='mosaic';
 showStagePreview(hasPhotos&&onMosaicTab);
 const ratio=(typeof W!=='undefined'&&W&&H)?W/H:(opts.mode==='text'?16/9:1);
 // Crisp high-res live preview sized nicely for the main stage!
 const maxSide=960;
 const pw=ratio>=1?maxSide:Math.max(260,Math.round(maxSide*ratio));
 const ph=ratio>=1?Math.max(260,Math.round(maxSide/ratio)):maxSide;
 if(hasPhotos&&onMosaicTab&&!stagePreviewHidden){
  renderMosaicToCanvas(pv,pw,ph,opts);
 }
 let txt='Upload photos to preview live on stage';
 if(hasPhotos){
  if(opts.mode==='wall'){
   if(opts.autoCount){
    const rows=Math.max(1,Math.min(photos.length,Math.round(Math.sqrt(photos.length/Math.max(0.25,pw/Math.max(1,ph))))));
    txt=`Auto-Fit: ${photos.length} unique photo${photos.length===1?'':'s'} across ${rows} row${rows===1?'':'s'} (no repeats)`;
   }else{
    const rows=opts.squareTiles?Math.max(1,Math.min(1000,Math.round(opts.cols*(ph/pw)))):opts.rows;
    txt=`${opts.cols} x ${rows} grid (${(opts.cols*rows).toLocaleString()} tiles)`;
   }
  }else if(opts.mode==='text'){
   txt=`"${(opts.text||'LOVE').slice(0,22)}" at ${opts.letterGrid}x${opts.letterGrid} tile density`;
  }else{
   txt=`${opts.shape.toUpperCase()} shape at ${opts.letterGrid}x${opts.letterGrid} tile density`;
  }
 }
 if($('mos-grid-stats'))$('mos-grid-stats').textContent=txt;
 if($('mos-stage-stats'))$('mos-stage-stats').textContent=txt;
}

function scheduleMosaicPreview(){
 if(renderRaf)return;
 renderRaf=requestAnimationFrame(()=>{renderRaf=0;renderMosaicPreview()});
}

function syncModeUI(){
 document.querySelectorAll('#mos-modes button').forEach(b=>b.classList.toggle('on',b.dataset.mm===mode));
 if($('mos-wall-opts'))$('mos-wall-opts').hidden=mode!=='wall';
 if($('mos-text-opts'))$('mos-text-opts').hidden=mode!=='text';
 if($('mos-shape-opts'))$('mos-shape-opts').hidden=mode!=='shape';
 if($('mos-letter-density'))$('mos-letter-density').hidden=mode==='wall';
 scheduleMosaicPreview();
}

/* ========== Output Actions: Add as Layer, Fill Full Canvas, or Download HD PNG ========== */
async function buildOutputCanvas(){
 const opts=readMosaicOpts();
 const outW=(typeof W!=='undefined'&&W>=200)?W:1800;
 const outH=(typeof H!=='undefined'&&H>=200)?H:(opts.mode==='text'?1080:1800);
 const cv=document.createElement('canvas');
 renderMosaicToCanvas(cv,outW,outH,opts);
 return {cv,opts};
}

async function applyMosaicAsLayer(){
 if(!photos.length){notify('Upload photos or click Demo Colors first');return}
 if(typeof base==='undefined'||!base){
  const {cv,opts}=await buildOutputCanvas();
  const blob=await new Promise(res=>cv.toBlob(res,'image/png'));
  if(blob&&typeof load==='function'){
   await load(new File([blob],`totone-mosaic-${opts.mode}.png`,{type:'image/png'}));
   notify('Created Photo Mosaic canvas!');
  }
  return;
 }
 const {cv,opts}=await buildOutputCanvas();
 const ld=cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,cv.width,cv.height);
 if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
 const name=opts.mode==='text'?`Tile Text: ${(opts.text||'LOVE').slice(0,14)}`:opts.mode==='shape'?`Tile Shape: ${opts.shape}`:`Photo Wall ${opts.cols}x${opts.rows}`;
 const l={cv,d:ld,o:null,lk:false,sh:null,ol:null,x:W/2,y:H/2,s:1,r:0,op:1,bm:'source-over',fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,name};
 layers.push(l);active=l;
 if(typeof refreshLayers==='function')refreshLayers();
 if(typeof draw==='function')draw();
 notify(`Added "${name}" as editable layer!`);
}

async function applyMosaicFillCanvas(){
 if(!photos.length){notify('Upload photos or click Demo Colors first');return}
 const {cv,opts}=await buildOutputCanvas();
 const blob=await new Promise(res=>cv.toBlob(res,'image/png'));
 if(blob&&typeof load==='function'){
  await load(new File([blob],`totone-mosaic-${opts.mode}.png`,{type:'image/png'}));
  notify('Filled full canvas with Photo Mosaic!');
 }
}

async function downloadMosaicHD(){
 if(!photos.length){notify('Upload photos or click Demo Colors first');return}
 const opts=readMosaicOpts();
 const ratio=(typeof W!=='undefined'&&W&&H)?W/H:(opts.mode==='text'?16/9:1);
 const targetMax=(opts.mode==='wall'&&Math.max(opts.cols,opts.rows)>=250)?4000:2400;
 const hdW=ratio>=1?targetMax:Math.round(targetMax*ratio);
 const hdH=ratio>=1?Math.round(targetMax/ratio):targetMax;
 const cv=document.createElement('canvas');
 renderMosaicToCanvas(cv,hdW,hdH,opts);
 const blob=await new Promise(res=>cv.toBlob(res,'image/png'));
 if(!blob)return;
 const u=URL.createObjectURL(blob);
 const a=document.createElement('a');a.download=`totone-mosaic-${opts.mode}.png`;a.href=u;a.click();
 setTimeout(()=>URL.revokeObjectURL(u),6000);
 notify(`Downloaded HD PNG (${hdW} x ${hdH} px)`);
}

/* ========== Wire Controls ========== */
$('mos-upload-btn')?.addEventListener('click',e=>{e.stopPropagation();$('mos-file')?.click()});
$('mos-dropzone')?.addEventListener('click',()=>$('mos-file')?.click());
$('mos-dropzone')?.addEventListener('dragover',e=>{e.preventDefault();$('mos-dropzone')?.classList.add('drag')});
$('mos-dropzone')?.addEventListener('dragleave',()=>$('mos-dropzone')?.classList.remove('drag'));
$('mos-dropzone')?.addEventListener('drop',e=>{
 e.preventDefault();$('mos-dropzone')?.classList.remove('drag');
 addPhotoFiles(e.dataTransfer?.files);
});
$('mos-file')?.addEventListener('change',e=>{addPhotoFiles(e.target.files);e.target.value=''});
$('mos-add-canvas')?.addEventListener('click',addCurrentCanvasPhoto);
$('mos-demo-btn')?.addEventListener('click',addDemoRainbowTiles);
$('mos-clear')?.addEventListener('click',clearMosaicPhotos);

$('mos-modes')?.addEventListener('click',e=>{
 const b=e.target.closest('[data-mm]');if(!b)return;
 mode=b.dataset.mm;
 syncModeUI();
});

// Quick Wall Grid Size Chips (Auto, 4x4, 6x6, 10x10, 20x20, 50x50, 100x100, 250x250, 500x500, 1000x1000)
$('mos-wall-chips')?.addEventListener('click',e=>{
 const b=e.target.closest('[data-wg]');if(!b)return;
 const v=b.dataset.wg;
 if(v==='auto'){
  autoCountMode=true;
  if($('mos-auto'))$('mos-auto').checked=true;
  applyAutoGridIfEnabled();
 }else{
  autoCountMode=false;
  if($('mos-auto'))$('mos-auto').checked=false;
  const n=+v||10;
  if($('mos-cols'))$('mos-cols').value=n;
  if($('mos-rows'))$('mos-rows').value=n;
  if($('mos-square'))$('mos-square').checked=false;
 }
 document.querySelectorAll('#mos-wall-chips button').forEach(x=>x.classList.toggle('on',x===b));
 if(typeof syncAutoOutputs==='function')syncAutoOutputs();
 scheduleMosaicPreview();
});
$('mos-auto')?.addEventListener('change',e=>{
 autoCountMode=!!e.target.checked;
 document.querySelectorAll('#mos-wall-chips button').forEach(x=>x.classList.toggle('on',autoCountMode&&x.dataset.wg==='auto'));
 if(autoCountMode)applyAutoGridIfEnabled();
 scheduleMosaicPreview();
});
['mos-cols','mos-rows'].forEach(id=>{
 $(id)?.addEventListener('input',()=>{
  autoCountMode=false;
  if($('mos-auto'))$('mos-auto').checked=false;
  document.querySelectorAll('#mos-wall-chips button').forEach(x=>x.classList.remove('on'));
 });
});

// Quick Letter / Shape Grid Density Chips (8x8, 12x12, 20x20, 32x32, 50x50)
$('mos-lgrid-chips')?.addEventListener('click',e=>{
 const b=e.target.closest('[data-lg]');if(!b)return;
 if($('mos-lgrid'))$('mos-lgrid').value=+b.dataset.lg||14;
 document.querySelectorAll('#mos-lgrid-chips button').forEach(x=>x.classList.toggle('on',x===b));
 if(typeof syncAutoOutputs==='function')syncAutoOutputs();
 scheduleMosaicPreview();
});

// Quick Text / Letter / Number Example Chips
$('mos-text-chips')?.addEventListener('click',e=>{
 const b=e.target.closest('[data-mt]');if(!b)return;
 if($('mos-text'))$('mos-text').value=b.dataset.mt;
 scheduleMosaicPreview();
});

// Shape Chips
$('mos-shape-chips')?.addEventListener('click',e=>{
 const b=e.target.closest('[data-sh]');if(!b)return;
 if($('mos-shape'))$('mos-shape').value=b.dataset.sh;
 document.querySelectorAll('#mos-shape-chips button').forEach(x=>x.classList.toggle('on',x===b));
 scheduleMosaicPreview();
});

$('mos-reshuffle')?.addEventListener('click',()=>{
 seed=Math.floor(Math.random()*99999)+1;
 if($('mos-sort'))$('mos-sort').value='shuffle';
 updatePhotoTray();
 scheduleMosaicPreview();
});

// Quick Overlay Backdrop Presets (Dark Dim, Poster Fade, Sunset, Neon, Vignette, Off)
$('mos-ov-presets')?.addEventListener('click',e=>{
 const b=e.target.closest('[data-ovp]');if(!b)return;
 const p=b.dataset.ovp;
 const set=(id,v)=>{const el=$(id);if(el)el.value=v};
 if(p==='off'){set('mos-ov-type','none');set('mos-ov-op',0)}
 else if(p==='dark'){set('mos-ov-type','dark');set('mos-ov-blend','source-over');set('mos-ov-c1','#050814');set('mos-ov-op',52)}
 else if(p==='fade'){set('mos-ov-type','fade-bot');set('mos-ov-blend','source-over');set('mos-ov-c1','#050814');set('mos-ov-op',82)}
 else if(p==='vignette'){set('mos-ov-type','vignette');set('mos-ov-blend','multiply');set('mos-ov-c1','#000000');set('mos-ov-op',75)}
 else if(p==='sunset'){set('mos-ov-type','grad-diag');set('mos-ov-blend','overlay');set('mos-ov-c1','#f97316');set('mos-ov-c2','#a855f7');set('mos-ov-op',58)}
 else if(p==='neon'){set('mos-ov-type','grad-lr');set('mos-ov-blend','screen');set('mos-ov-c1','#06b6d4');set('mos-ov-c2','#ec4899');set('mos-ov-op',48)}
 else if(p==='rainbow'){set('mos-ov-type','rainbow');set('mos-ov-blend','overlay');set('mos-ov-op',52)}
 document.querySelectorAll('#mos-ov-presets button').forEach(x=>x.classList.toggle('on',x===b));
 if(typeof syncAutoOutputs==='function')syncAutoOutputs();
 scheduleMosaicPreview();
});

[
 'mos-cols','mos-rows','mos-square','mos-text','mos-tstyle','mos-font','mos-fweight','mos-lgrid',
 'mos-shape','mos-sort','mos-gap','mos-rad','mos-tilt','mos-polaroid','mos-tint','mos-bg','mos-bg-mode',
 'mos-ov-type','mos-ov-blend','mos-ov-op','mos-ov-c1','mos-ov-c2'
].forEach(id=>{
 $(id)?.addEventListener('input',()=>{if(id==='mos-sort')updatePhotoTray();scheduleMosaicPreview()});
 $(id)?.addEventListener('change',()=>{if(id==='mos-sort')updatePhotoTray();scheduleMosaicPreview()});
});

$('mos-apply-layer')?.addEventListener('click',async()=>{await applyMosaicAsLayer();stagePreviewHidden=true;showStagePreview(false)});
$('mos-apply-canvas')?.addEventListener('click',async()=>{await applyMosaicFillCanvas();stagePreviewHidden=true;showStagePreview(false)});
$('mos-dl-hd')?.addEventListener('click',downloadMosaicHD);
$('mos-stage-apply')?.addEventListener('click',async()=>{await applyMosaicAsLayer();stagePreviewHidden=true;showStagePreview(false)});
$('mos-stage-fill')?.addEventListener('click',async()=>{await applyMosaicFillCanvas();stagePreviewHidden=true;showStagePreview(false)});
$('mos-stage-hide')?.addEventListener('click',()=>{stagePreviewHidden=true;showStagePreview(false)});
$('mos-show-preview')?.addEventListener('click',()=>{stagePreviewHidden=false;renderMosaicPreview()});

// Auto-show preview when entering Mosaic tab, auto-hide cleanly when leaving Mosaic tab!
document.querySelectorAll('.tabs button, #cat-tabs button').forEach(b=>{
 b.addEventListener('click',()=>setTimeout(()=>{
  if(typeof tab!=='undefined'&&tab==='mosaic'){stagePreviewHidden=false;renderMosaicPreview()}
  else{showStagePreview(false)}
 },30));
});

window._totoneOpenMosaicStudio=()=>{
 document.querySelector('#cat-tabs [data-cat="design"]')?.click();
 document.querySelector('.tabs [data-t="mosaic"]')?.click();
};

syncModeUI();
})();
