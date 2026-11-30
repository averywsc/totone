/* Totone v9.5.0 - Lightroom-Class Multi-Mask Studio
   - Unlimited stackable non-destructive masks, each with independent local grading
   - Add / Subtract / Intersect boolean sub-mask components on any mask
   - 9 Real Mask Types directly inside Masking (never kicks you to AI Remove BG):
     Subject (On-Device AI RMBG-1.4 / Smart), Background (Auto-Inverted Subject), Sky Detector,
     60 FPS Brush (Paint / Erase), Radial Gradient, Linear Gradient, Luminance Range,
     Color Range (with On-Canvas Eyedropper), and Focus / Sharpness Range
   - 5 Overlay View Modes (Ruby Red, Green, Blue, B&W Alpha Matte, Off - press O to toggle)
   - 1-Click Duplicate & Invert, Apply as Layer Mask, Cut Out Layer, Commit All Masks */
(function(){
'use strict';
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const clamp8=v=>v<0?0:v>255?255:v|0;

let masks=[];        // Array of Mask objects
let selMaskId=null;  // Selected mask ID
let selCompIdx=0;    // Selected component index within selected mask
let nextId=1;
let overlayMode='ruby'; // ruby | green | blue | bw | off
let maskBaseSnap=null;  // Clean base ImageData snapshot before multi-mask grades
let pendingAddOp=null;  // null (new mask) | 'add' | 'sub' | 'intersect'
let dragState=null;
let aiModelCache=null;
let refPreviewCache=null; // Cached downscaled snapshots for 60 FPS overlay & thumbnails
let gradeRaf=0;

function invalidateMask(m){
 if(!m)return;
 m._alphaCache=null;
 m._thumbCache=null;
}
function invalidateAllMaskCaches(){
 refPreviewCache=null;
 thumbRefCache=null;
 for(const m of masks)invalidateMask(m);
}
function getRefPreview(refIm,tw,th){
 if(refPreviewCache&&refPreviewCache.ref===refIm&&refPreviewCache.w===W&&refPreviewCache.h===H&&refPreviewCache.tw===tw&&refPreviewCache.th===th){
  return refPreviewCache.data;
 }
 const fc=bc(W,H);fc.getContext('2d').putImageData(refIm,0,0);
 const sc=bc(tw,th),sg=sc.getContext('2d',{willReadFrequently:true});
 sg.drawImage(fc,0,0,tw,th);
 const data=sg.getImageData(0,0,tw,th).data;
 refPreviewCache={ref:refIm,w:W,h:H,tw,th,data};
 return data;
}

function freshGrade(){
 return {exp:0,con:0,hi:0,sh:0,warm:0,sat:0,blur:0,tintCol:'#3b82f6',tintAmt:0};
}
function defaultParams(type){
 if(type==='radial')return {cx:50,cy:50,rx:36,ry:36,feath:48};
 if(type==='linear')return {ang:0,pos:50,feath:45};
 if(type==='luma')return {lo:0,hi:128,feath:35};
 if(type==='color')return {col:'#3b82f6',tol:42,feath:35};
 if(type==='sky')return {sens:55,feath:35};
 if(type==='focus')return {thresh:35,feath:40};
 if(type==='brush')return {size:48,feath:55,flow:85,erase:false};
 if(type==='subject'||type==='background')return {feath:15,expand:0};
 return {feath:35};
}
const TYPE_LABELS={
 subject:'Subject',background:'Background',sky:'Sky',brush:'Brush',
 radial:'Radial',linear:'Linear',luma:'Luminance',color:'Color Range',focus:'Focus / Edge'
};

function getSelMask(){return masks.find(m=>m.id===selMaskId)||masks[0]||null}
function getSelComp(){
 const m=getSelMask();
 if(!m||!m.components.length)return null;
 selCompIdx=clamp(selCompIdx,0,m.components.length-1);
 return m.components[selCompIdx];
}

// Clear mask stack cleanly when opening a brand new file or resetting look
function resetAllMasks(restorePixels=true){
 if(restorePixels&&maskBaseSnap&&base&&maskBaseSnap.width===W&&maskBaseSnap.height===H){
  base.data.set(maskBaseSnap.data);
  outIm=null;fcache=null;cdirty=true;draw();
 }
 masks=[];selMaskId=null;selCompIdx=0;maskBaseSnap=null;pendingAddOp=null;refPreviewCache=null;
 renderMaskList();syncMaskControls();drawMaskOverlay();
 const ring=$('ring');if(ring)ring.style.display='none';
}
$('file')?.addEventListener('change',()=>resetAllMasks(false));
$('rlook')?.addEventListener('click',()=>resetAllMasks(false));

/* ========== On-Device AI Subject Segmentation (Runs RIGHT inside Masking!) ========== */
let tfPromise=null;
async function loadTransformersLocal(){
 if(!tfPromise){
  tfPromise=import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.3.3/+esm').then(mod=>{
   if(mod.env){
    mod.env.allowLocalModels=false;
    if(mod.env.backends?.onnx?.wasm)mod.env.backends.onnx.wasm.proxy=false;
   }
   return mod;
  }).catch(e=>{tfPromise=null;throw e});
 }
 return tfPromise;
}

function showBusy(on,title,pct){
 const ov=$('ai-busy-overlay');if(!ov)return;
 if(!on){ov.hidden=true;return}
 ov.hidden=false;
 if($('ai-busy-title'))$('ai-busy-title').textContent=title||'Detecting Subject Locally…';
 if($('ai-busy-msg'))$('ai-busy-msg').textContent='Running on-device AI in your browser.';
 if($('ai-busy-bar'))$('ai-busy-bar').style.width=Math.max(5,Math.min(100,pct||15))+'%';
}

// Fast local saliency + border-contrast fallback if neural model fails or offline
function computeFastSubjectMask(srcData,w,h){
 const out=new Float32Array(w*h);
 // Estimate border color from edges
 let br=0,bg=0,bb=0,cnt=0;
 for(let x=0;x<w;x+=2){
  for(const y of [0,h-1]){const i=(y*w+x)*4;br+=srcData[i];bg+=srcData[i+1];bb+=srcData[i+2];cnt++}
 }
 for(let y=0;y<h;y+=2){
  for(const x of [0,w-1]){const i=(y*w+x)*4;br+=srcData[i];bg+=srcData[i+1];bb+=srcData[i+2];cnt++}
 }
 br/=Math.max(1,cnt);bg/=Math.max(1,cnt);bb/=Math.max(1,cnt);
 for(let y=0;y<h;y++){
  const dy=(y/h-0.5)*1.5;
  for(let x=0;x<w;x++){
   const dx=(x/w-0.5)*1.5;
   const centerBias=Math.max(0,1-Math.hypot(dx,dy));
   const i=(y*w+x)*4;
   const dist=Math.hypot(srcData[i]-br,srcData[i+1]-bg,srcData[i+2]-bb)/190;
   const v=clamp(dist*0.78+centerBias*0.42-0.25,0,1);
   out[y*w+x]=v*v*(3-2*v);
  }
 }
 return out;
}

async function computeAISubjectMap(){
 const src=maskBaseSnap||base;
 if(!src)return null;
 showBusy(true,'Detecting Subject Locally…',12);
 await new Promise(r=>setTimeout(r,40));
 try{
  const {AutoModel,AutoProcessor,RawImage}=await loadTransformersLocal();
  if(!aiModelCache){
   showBusy(true,'Loading Subject AI Model…',28);
   const model=await AutoModel.from_pretrained('briaai/RMBG-1.4',{
    config:{model_type:'custom'},
    progress_callback:info=>{
     if(info?.status==='progress'&&Number.isFinite(info.progress))showBusy(true,'Downloading Subject AI…',20+info.progress*0.55);
    }
   });
   const processor=await AutoProcessor.from_pretrained('briaai/RMBG-1.4',{
    config:{do_normalize:true,do_pad:false,do_rescale:true,do_resize:true,image_mean:[0.5,0.5,0.5],feature_extractor_type:'ImageFeatureExtractor',image_std:[1,1,1],resample:2,rescale_factor:0.00392156862745098,size:{width:1024,height:1024}}
   });
   aiModelCache={model,processor};
  }
  showBusy(true,'Segmenting Subject…',82);
  const scv=bc(W,H);scv.getContext('2d').putImageData(src,0,0);
  const rawImg=await RawImage.fromURL(scv.toDataURL('image/png'));
  const {pixel_values}=await aiModelCache.processor(rawImg);
  const {output}=await aiModelCache.model({input:pixel_values});
  const maskRaw=await RawImage.fromTensor(output[0].mul(255).to('uint8')).resize(W,H);
  const alpha=new Float32Array(W*H);
  const md=maskRaw.data,stride=maskRaw.channels||1;
  for(let i=0;i<W*H;i++)alpha[i]=md[i*stride]/255;
  showBusy(false);
  return {w:W,h:H,data:alpha};
 }catch(err){
  showBusy(false);
  showToast('AI model offline - used instant smart subject mask',1800);
  return {w:W,h:H,data:computeFastSubjectMask(src.data,W,H)};
 }
}

/* ========== Smart Sky Detector (Instant, Horizon-Aware) ========== */
function computeSkyAlpha(srcData,w,h,sens,feath){
 const out=new Float32Array(w*h);
 // Sample top 12% of image to estimate sky luminance & hue
 let sr=0,sg=0,sb=0,sc=0;
 const topRows=Math.max(2,Math.floor(h*0.12));
 for(let y=0;y<topRows;y+=2)for(let x=0;x<w;x+=2){
  const i=(y*w+x)*4;sr+=srcData[i];sg+=srcData[i+1];sb+=srcData[i+2];sc++;
 }
 sr/=Math.max(1,sc);sg/=Math.max(1,sc);sb/=Math.max(1,sc);
 const tol=35+(sens/100)*155;
 const soft=Math.max(12,(feath/100)*95);

 // Flood-fill downward from the top row so bright objects on the ground aren't selected!
 const vis=new Uint8Array(w*h),q=new Int32Array(w*h);
 let head=0,tail=0;
 for(let x=0;x<w;x++){vis[x]=1;q[tail++]=x}
 const distAt=p=>{const i=p*4,dr=srcData[i]-sr,dg=srcData[i+1]-sg,db=srcData[i+2]-sb;return Math.sqrt(dr*dr+dg*dg+db*db)};
 while(head<tail){
  const p=q[head++],y=(p/w)|0,x=p%w;
  const yFactor=1-(y/h)*0.45; // gently stricter near bottom of frame
  const d=distAt(p);
  if(d<=tol*yFactor){
   out[p]=1;
   if(x>0&&!vis[p-1]){vis[p-1]=1;q[tail++]=p-1}
   if(x<w-1&&!vis[p+1]){vis[p+1]=1;q[tail++]=p+1}
   if(y<h-1&&!vis[p+w]){vis[p+w]=1;q[tail++]=p+w}
   if(y>0&&!vis[p-w]){vis[p-w]=1;q[tail++]=p-w}
  }else if(d<=tol*yFactor+soft){
   const a=1-(d-tol*yFactor)/soft;
   out[p]=Math.max(out[p],a*a*(3-2*a));
  }
 }
 return out;
}

/* ========== Focus / Edge Sharpness Mask ========== */
function computeFocusAlpha(srcData,w,h,thresh,feath){
 const out=new Float32Array(w*h);
 const lo=thresh*0.6,soft=Math.max(8,feath*1.1);
 for(let y=1;y<h-1;y++){
  for(let x=1;x<w-1;x++){
   const i=(y*w+x)*4,il=i-4,ir=i+4,iu=i-w*4,id=i+w*4;
   const gx=Math.abs(srcData[ir]-srcData[il])+Math.abs(srcData[ir+1]-srcData[il+1])+Math.abs(srcData[ir+2]-srcData[il+2]);
   const gy=Math.abs(srcData[id]-srcData[iu])+Math.abs(srcData[id+1]-srcData[iu+1])+Math.abs(srcData[id+2]-srcData[iu+2]);
   const mag=(gx+gy)/6;
   const t=clamp((mag-lo)/soft,0,1);
   out[y*w+x]=t*t*(3-2*t);
  }
 }
 return out;
}

/* ========== Resample Stored Mask (AI Subject / Brush Canvas) to Any Target Resolution ========== */
function sampleFloatMap(mapObj,tw,th){
 const out=new Float32Array(tw*th);
 if(!mapObj||!mapObj.data)return out;
 const sw=mapObj.w,sh=mapObj.h,sd=mapObj.data;
 if(sw===tw&&sh===th){out.set(sd);return out}
 for(let y=0;y<th;y++){
  const sy=Math.min(sh-1,Math.floor(y*sh/th));
  for(let x=0;x<tw;x++){
   const sx=Math.min(sw-1,Math.floor(x*sw/tw));
   out[y*tw+x]=sd[sy*sw+sx];
  }
 }
 return out;
}
function samplePaintCanvas(pcv,tw,th){
 const out=new Float32Array(tw*th);
 if(!pcv)return out;
 const t=bc(tw,th),tg=t.getContext('2d',{willReadFrequently:true});
 tg.drawImage(pcv,0,0,tw,th);
 const d=tg.getImageData(0,0,tw,th).data;
 for(let i=0;i<tw*th;i++)out[i]=d[i*4+3]/255;
 return out;
}

/* ========== Compute Single Component Alpha (0..1 per pixel) ========== */
function computeComponentAlpha(comp,srcData,w,h){
 const p=comp.params||{};
 const feath=clamp(p.feath??40,1,100)/100;
 const out=new Float32Array(w*h);

 if(comp.type==='radial'){
  const cx=(p.cx??50)/100*w,cy=(p.cy??50)/100*h;
  const rx=Math.max(8,(p.rx??36)/100*w),ry=Math.max(8,(p.ry??36)/100*h);
  const inner=Math.max(0,1-feath);
  for(let y=0;y<h;y++){
   const dy=(y-cy)/ry,dy2=dy*dy;
   for(let x=0;x<w;x++){
    const dx=(x-cx)/rx,d=Math.sqrt(dx*dx+dy2);
    let a=d<=inner?1:d>=1?0:1-(d-inner)/Math.max(0.001,1-inner);
    out[y*w+x]=a*a*(3-2*a);
   }
  }
 }else if(comp.type==='linear'){
  const ang=(p.ang??0)*Math.PI/180,pos=((p.pos??50)-50)/100;
  const dx=Math.sin(ang),dy=-Math.cos(ang),span=Math.max(0.04,feath*0.9);
  for(let y=0;y<h;y++){
   const ny=(y/h)-0.5;
   for(let x=0;x<w;x++){
    const nx=(x/w)-0.5,proj=nx*dx+ny*dy-pos;
    const t=clamp((proj+span/2)/span,0,1);
    out[y*w+x]=t*t*(3-2*t);
   }
  }
 }else if(comp.type==='luma'){
  const lo=clamp(p.lo??0,0,255),hi=clamp(p.hi??128,0,255),soft=Math.max(4,feath*85);
  for(let i=0;i<w*h;i++){
   const j=i*4,lum=0.299*srcData[j]+0.587*srcData[j+1]+0.114*srcData[j+2];
   let a=1;
   if(lum<lo)a=clamp(1-(lo-lum)/soft,0,1);
   else if(lum>hi)a=clamp(1-(lum-hi)/soft,0,1);
   out[i]=a*a*(3-2*a);
  }
 }else if(comp.type==='color'){
  const hex=p.col||'#3b82f6',m=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  const tr=m?parseInt(m[1],16):59,tg=m?parseInt(m[2],16):130,tb=m?parseInt(m[3],16):246;
  const tol=Math.max(8,clamp(p.tol??42,5,160)*1.8),soft=Math.max(6,feath*90);
  for(let i=0;i<w*h;i++){
   const j=i*4,dr=srcData[j]-tr,dg=srcData[j+1]-tg,db=srcData[j+2]-tb;
   const dist=Math.sqrt(dr*dr+dg*dg+db*db);
   let a=dist<=tol?1:dist>=tol+soft?0:1-(dist-tol)/soft;
   out[i]=a*a*(3-2*a);
  }
 }else if(comp.type==='sky'){
  return computeSkyAlpha(srcData,w,h,p.sens??55,p.feath??35);
 }else if(comp.type==='focus'){
  return computeFocusAlpha(srcData,w,h,p.thresh??35,p.feath??40);
 }else if(comp.type==='brush'){
  return samplePaintCanvas(comp.paintCanvas,w,h);
 }else if(comp.type==='subject'||comp.type==='background'){
  const raw=comp.aiMap?sampleFloatMap(comp.aiMap,w,h):computeFastSubjectMask(srcData,w,h);
  const isBg=comp.type==='background';
  const shift=(p.expand??0)/100;
  for(let i=0;i<w*h;i++){
   let v=isBg?1-raw[i]:raw[i];
   if(shift)v=clamp(v+shift,0,1);
   out[i]=v;
  }
 }
 return out;
}

/* ========== Combine All Components in a Mask (Add / Subtract / Intersect + Invert + Opacity) ========== */
function computeMaskAlpha(mask,srcData,w,h){
 const out=new Float32Array(w*h);
 if(!mask||!mask.components.length)return out;
 mask.components.forEach((comp,idx)=>{
  const ca=computeComponentAlpha(comp,srcData,w,h);
  if(idx===0||comp.op==='add'){
   for(let i=0;i<w*h;i++)out[i]=Math.min(1,out[i]+ca[i]*(1-out[i]));
  }else if(comp.op==='sub'){
   for(let i=0;i<w*h;i++)out[i]=Math.max(0,out[i]*(1-ca[i]));
  }else if(comp.op==='intersect'){
   for(let i=0;i<w*h;i++)out[i]=out[i]*ca[i];
  }
 });
 const opMul=clamp((mask.opacity??100)/100,0,1);
 for(let i=0;i<w*h;i++){
  const v=mask.inverted?(1-out[i]):out[i];
  out[i]=v*opMul;
 }
 return out;
}

/* ========== Apply ALL Enabled Masks Non-Destructively onto Base Canvas ========== */
function hasNonZeroGrade(g){
 return g&&(g.exp||g.con||g.hi||g.sh||g.warm||g.sat||g.blur||g.tintAmt);
}

function getMaskAlphaFull(mask,srcData){
 if(mask._alphaCache&&mask._alphaCache.w===W&&mask._alphaCache.h===H&&mask._alphaCache.ref===srcData){
  return mask._alphaCache.data;
 }
 const data=computeMaskAlpha(mask,srcData,W,H);
 mask._alphaCache={w:W,h:H,ref:srcData,data};
 return data;
}

function scheduleGradeOnly(){
 if(gradeRaf)return;
 gradeRaf=requestAnimationFrame(()=>{gradeRaf=0;applyAllMaskGrades()});
}

function applyAllMaskGrades(){
 if(!base)return;
 const activeGraded=masks.filter(m=>m.enabled&&hasNonZeroGrade(m.grade));
 if(!activeGraded.length){
  if(maskBaseSnap&&maskBaseSnap.width===W&&maskBaseSnap.height===H){
   base.data.set(maskBaseSnap.data);
   outIm=null;fcache=null;cdirty=true;draw();
  }
  return;
 }
 if(!maskBaseSnap||maskBaseSnap.width!==W||maskBaseSnap.height!==H){
  pushU(mkSnap('base'));
  maskBaseSnap=new ImageData(new Uint8ClampedArray(base.data),W,H);
  invalidateAllMaskCaches();
 }
 // Start from clean snapshot and composite each enabled mask sequentially!
 const work=new Uint8ClampedArray(maskBaseSnap.data);
 for(const mask of activeGraded){
  const g=mask.grade;
  const alpha=getMaskAlphaFull(mask,maskBaseSnap.data);
  let blurData=null;
  if(g.blur>0){
   const bcv=bc(W,H),bg=bcv.getContext('2d',{willReadFrequently:true});
   const scv=bc(W,H);scv.getContext('2d').putImageData(new ImageData(work,W,H),0,0);
   bg.filter=`blur(${g.blur}px)`;bg.drawImage(scv,0,0);
   blurData=bg.getImageData(0,0,W,H).data;
  }
  const expMul=Math.pow(2,(g.exp||0)*0.65);
  const conMul=1+((g.con||0)/100)*0.85;
  const satMul=1+((g.sat||0)/100);
  const hiAmt=(g.hi||0)*0.7,shAmt=(g.sh||0)*0.7;
  const warm=g.warm||0;
  const tintAmt=(g.tintAmt||0)/100;
  const tm=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(g.tintCol||'#3b82f6');
  const tr=tm?parseInt(tm[1],16):59,tg=tm?parseInt(tm[2],16):130,tb=tm?parseInt(tm[3],16):246;

  for(let i=0;i<W*H;i++){
   const a=alpha[i];if(a<0.002)continue;
   const j=i*4;
   const r0=work[j],g0=work[j+1],b0=work[j+2];
   let r=blurData?blurData[j]:r0,gr=blurData?blurData[j+1]:g0,b=blurData?blurData[j+2]:b0;
   r*=expMul;gr*=expMul;b*=expMul;
   // Shadows & Highlights recovery
   if(shAmt||hiAmt){
    const l0=(0.299*r+0.587*gr+0.114*b)/255;
    const shW=Math.pow(1-clamp(l0,0,1),2),hiW=Math.pow(clamp(l0,0,1),2);
    const delta=shAmt*shW+hiAmt*hiW;
    r+=delta;gr+=delta;b+=delta;
   }
   r=(r-128)*conMul+128;gr=(gr-128)*conMul+128;b=(b-128)*conMul+128;
   const lum=0.299*r+0.587*gr+0.114*b;
   r=lum+(r-lum)*satMul;gr=lum+(gr-lum)*satMul;b=lum+(b-lum)*satMul;
   if(warm){r+=warm*0.65;b-=warm*0.65}
   if(tintAmt>0){r=r*(1-tintAmt)+tr*tintAmt;gr=gr*(1-tintAmt)+tg*tintAmt;b=b*(1-tintAmt)+tb*tintAmt}
   work[j]=clamp8(r0+(r-r0)*a);
   work[j+1]=clamp8(g0+(gr-g0)*a);
   work[j+2]=clamp8(b0+(b-b0)*a);
  }
 }
 base.data.set(work);
 outIm=null;fcache=null;cdirty=true;draw();
}

/* ========== Draw Mask Overlay & Interactive Handles on #stage-guides ========== */
function drawMaskOverlay(){
 const gcv=$('stage-guides');
 const sel=getSelMask();
 if(!gcv||!base||tab!=='masking'||!sel||overlayMode==='off'){
  if(gcv&&tab==='masking')gcv.style.display='none';
  return;
 }
 const cr=c.getBoundingClientRect();
 if(!cr.width||!cr.height)return;
 const sw=Math.min(320,Math.round(cr.width)),sh=Math.max(1,Math.round(sw*(H/W)));
 const srcCv=bc(sw,sh),sg=srcCv.getContext('2d');
 const refIm=maskBaseSnap&&maskBaseSnap.width===W&&maskBaseSnap.height===H?maskBaseSnap:base;
 const sd=getRefPreview(refIm,sw,sh);
 const alpha=computeMaskAlpha(sel,sd,sw,sh);

 const ovIm=sg.createImageData(sw,sh),od=ovIm.data;
 for(let i=0;i<sw*sh;i++){
  const a=alpha[i],j=i*4;
  if(overlayMode==='bw'){
   const v=Math.round(a*255);od[j]=v;od[j+1]=v;od[j+2]=v;od[j+3]=235;
  }else if(a>=0.01){
   if(overlayMode==='green'){od[j]=34;od[j+1]=215;od[j+2]=110;od[j+3]=Math.round(a*120)}
   else if(overlayMode==='blue'){od[j]=56;od[j+1]=152;od[j+2]=255;od[j+3]=Math.round(a*120)}
   else{od[j]=239;od[j+1]=48;od[j+2]=64;od[j+3]=Math.round(a*122)}
  }
 }
 sg.putImageData(ovIm,0,0);

 gcv.width=Math.round(cr.width);gcv.height=Math.round(cr.height);
 gcv.style.left=cr.left+'px';gcv.style.top=cr.top+'px';
 gcv.style.width=cr.width+'px';gcv.style.height=cr.height+'px';
 gcv.style.display='block';
 const g=gcv.getContext('2d');
 g.clearRect(0,0,gcv.width,gcv.height);
 g.drawImage(srcCv,0,0,gcv.width,gcv.height);

 // Draw crisp interactive handles for the selected Radial / Linear component
 const comp=getSelComp();
 if(comp?.type==='radial'){
  const p=comp.params;
  const cx=(p.cx/100)*gcv.width,cy=(p.cy/100)*gcv.height;
  const rx=Math.max(6,(p.rx/100)*gcv.width),ry=Math.max(6,(p.ry/100)*gcv.height);
  g.strokeStyle='rgba(255,255,255,0.9)';g.lineWidth=1.5;g.setLineDash([4,4]);
  g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);g.stroke();
  g.setLineDash([]);
  g.fillStyle='#ffffff';g.strokeStyle='#0f172a';g.lineWidth=1.6;
  [[cx,cy,5.5],[cx+rx,cy,4],[cx-rx,cy,4],[cx,cy+ry,4],[cx,cy-ry,4]].forEach(([px,py,r])=>{
   g.beginPath();g.arc(px,py,r,0,Math.PI*2);g.fill();g.stroke();
  });
 }else if(comp?.type==='linear'){
  const p=comp.params,ang=(p.ang||0)*Math.PI/180,pos=((p.pos??50)-50)/100,feath=clamp(p.feath??45,1,100)/100;
  const dx=Math.sin(ang),dy=-Math.cos(ang);
  const mx=gcv.width*(0.5+dx*pos),my=gcv.height*(0.5+dy*pos);
  const halfSpan=feath*0.45*Math.min(gcv.width,gcv.height);
  const x0=mx-dx*halfSpan,y0=my-dy*halfSpan,x1=mx+dx*halfSpan,y1=my+dy*halfSpan;
  g.strokeStyle='rgba(255,255,255,0.9)';g.lineWidth=1.6;
  g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
  g.fillStyle='#ffffff';g.strokeStyle='#0f172a';g.lineWidth=1.6;
  [[x0,y0,4.5],[mx,my,6],[x1,y1,4.5]].forEach(([px,py,r])=>{g.beginPath();g.arc(px,py,r,0,Math.PI*2);g.fill();g.stroke()});
 }
}

/* ========== Create / Add / Subtract / Intersect Masks ========== */
async function createMaskOrComponent(type){
 if(!base){showToast('Open an image first',1400);return}
 let aiMap=null;
 if(type==='subject'||type==='background'){
  aiMap=await computeAISubjectMap();
  if(!aiMap)return;
 }
 const comp={
  id:'c'+(nextId++),
  type,
  op:pendingAddOp||'add',
  params:defaultParams(type),
  aiMap,
  paintCanvas:type==='brush'?bc(Math.min(W,1200),Math.min(H,1200)):null
 };

 const curMask=getSelMask();
 if(pendingAddOp&&curMask){
  curMask.components.push(comp);
  invalidateMask(curMask);
  selCompIdx=curMask.components.length-1;
  showToast(`${pendingAddOp==='sub'?'Subtracted':pendingAddOp==='intersect'?'Intersected':'Added'} ${TYPE_LABELS[type]} on ${curMask.name}`,1500);
 }else{
  const m={
   id:'m'+(nextId++),
   name:`Mask ${masks.length+1}: ${TYPE_LABELS[type]}`,
   enabled:true,
   inverted:false,
   opacity:100,
   components:[comp],
   grade:freshGrade()
  };
  masks.push(m);
  selMaskId=m.id;
  selCompIdx=0;
  showToast(`Created ${m.name}`,1400);
 }
 pendingAddOp=null;
 updateOpModeBanner();
 renderMaskList();
 syncMaskControls();
 drawMaskOverlay();
 applyAllMaskGrades();
}

function updateOpModeBanner(){
 const b=$('msk-op-banner');
 if(!b)return;
 if(!pendingAddOp){b.hidden=true;return}
 const m=getSelMask();
 const verb=pendingAddOp==='sub'?'Subtract from':pendingAddOp==='intersect'?'Intersect with':'Add to';
 b.hidden=false;
 b.innerHTML=`<span>Pick a mask type above to <b>${verb}</b> ${m?m.name:'selected mask'}</span><button type="button" id="msk-op-cancel">Cancel</button>`;
 $('msk-op-cancel')?.addEventListener('click',()=>{pendingAddOp=null;updateOpModeBanner()});
}

/* ========== Render Multi-Mask Stack UI with Live Grayscale Thumbnails ========== */
let thumbRefCache=null;
function getThumbRefData(refIm,tw,th){
 if(thumbRefCache&&thumbRefCache.ref===refIm&&thumbRefCache.w===W&&thumbRefCache.h===H)return thumbRefCache.data;
 const fc=bc(W,H);fc.getContext('2d').putImageData(refIm,0,0);
 const tc=bc(tw,th),tg=tc.getContext('2d',{willReadFrequently:true});
 tg.drawImage(fc,0,0,tw,th);
 const data=tg.getImageData(0,0,tw,th).data;
 thumbRefCache={ref:refIm,w:W,h:H,data};
 return data;
}
function renderMaskThumb(mask){
 if(mask._thumbCache)return mask._thumbCache;
 const tw=44,th=32,cv=bc(tw,th),g=cv.getContext('2d');
 if(!base){g.fillStyle='#111';g.fillRect(0,0,tw,th);return cv.toDataURL()}
 const refIm=maskBaseSnap&&maskBaseSnap.width===W&&maskBaseSnap.height===H?maskBaseSnap:base;
 const sd=getThumbRefData(refIm,tw,th);
 const a=computeMaskAlpha(mask,sd,tw,th);
 const out=g.createImageData(tw,th);
 for(let i=0;i<tw*th;i++){const v=Math.round(a[i]*255),j=i*4;out.data[j]=v;out.data[j+1]=v;out.data[j+2]=v;out.data[j+3]=255}
 g.putImageData(out,0,0);
 mask._thumbCache=cv.toDataURL();
 return mask._thumbCache;
}

function renderMaskList(){
 const list=$('msk-list');if(!list)return;
 const editor=$('msk-active-editor');
 if(!masks.length){
  list.innerHTML='<p class="note" style="margin:6px 0">No masks yet. Pick any mask type above (Subject, Sky, Brush, Radial, Linear, Luminance, Color) to create Mask 1.</p>';
  if(editor)editor.hidden=true;
  return;
 }
 if(editor)editor.hidden=false;
 list.innerHTML=masks.map(m=>{
  const isSel=m.id===selMaskId;
  const thumb=renderMaskThumb(m);
  const compTags=m.components.map((cp,idx)=>{
   const sym=idx===0?'':cp.op==='sub'?'- ':cp.op==='intersect'?'& ':'+ ';
   return `<button type="button" class="msk-ctag${isSel&&idx===selCompIdx?' on':''}" data-mskc="${m.id}:${idx}">${sym}${TYPE_LABELS[cp.type]||cp.type}</button>`;
  }).join('');
  return `<div class="msk-row${isSel?' on':''}${m.enabled?'':' off'}" data-mskid="${m.id}">
   <img class="msk-thumb" src="${thumb}" alt="">
   <div class="msk-info">
    <div class="msk-head">
     <strong>${esc(m.name)}</strong>
     <div class="msk-acts">
      <button type="button" data-mska="vis" title="Toggle mask on/off">${m.enabled?'On':'Off'}</button>
      <button type="button" data-mska="inv" title="Invert mask">Inv</button>
      <button type="button" data-mska="dupinv" title="Duplicate and invert (e.g. Subject to Background)">Dup+Inv</button>
      <button type="button" data-mska="del" title="Delete mask">x</button>
     </div>
    </div>
    <div class="msk-ctags">${compTags}</div>
   </div>
  </div>`;
 }).join('');
}

$('msk-list')?.addEventListener('click',e=>{
 const ctag=e.target.closest('[data-mskc]');
 if(ctag){
  const [mid,cidx]=ctag.dataset.mskc.split(':');
  selMaskId=mid;selCompIdx=+cidx;
  renderMaskList();syncMaskControls();drawMaskOverlay();
  return;
 }
 const row=e.target.closest('[data-mskid]');if(!row)return;
 const id=row.dataset.mskid,m=masks.find(x=>x.id===id);if(!m)return;
 const actBtn=e.target.closest('[data-mska]');
 if(actBtn){
  const act=actBtn.dataset.mska;
  if(act==='vis'){m.enabled=!m.enabled;applyAllMaskGrades()}
  else if(act==='inv'){m.inverted=!m.inverted;invalidateMask(m);applyAllMaskGrades()}
  else if(act==='dupinv'){
   const copy={
    id:'m'+(nextId++),name:m.name+' (Inverted)',enabled:true,inverted:!m.inverted,opacity:m.opacity,
    components:m.components.map(cp=>({...cp,id:'c'+(nextId++),params:{...cp.params},paintCanvas:cp.paintCanvas?cloneCv(cp.paintCanvas):null})),
    grade:freshGrade()
   };
   masks.push(copy);selMaskId=copy.id;selCompIdx=0;
   showToast('Duplicated & inverted mask (ready for independent grading)',1600);
  }else if(act==='del'){
   masks=masks.filter(x=>x.id!==id);
   if(selMaskId===id){selMaskId=masks[0]?.id||null;selCompIdx=0}
   applyAllMaskGrades();
  }
  renderMaskList();syncMaskControls();drawMaskOverlay();
  return;
 }
 selMaskId=id;selCompIdx=0;
 renderMaskList();syncMaskControls();drawMaskOverlay();
});
$('msk-list')?.addEventListener('dblclick',e=>{
 const nm=e.target.closest('.msk-head strong');
 const row=e.target.closest('[data-mskid]');
 if(!nm||!row)return;
 const m=masks.find(x=>x.id===row.dataset.mskid);if(!m)return;
 const next=prompt('Rename mask:',m.name);
 if(next&&next.trim()){m.name=next.trim().slice(0,40);renderMaskList()}
});
function cloneCv(src){const cv=bc(src.width,src.height);cv.getContext('2d').drawImage(src,0,0);return cv}

/* ========== Sync Active Mask & Component Controls ========== */
function setVal(id,val){
 const el=$(id);if(!el)return;
 if(el.type==='checkbox')el.checked=!!val;
 else el.value=val;
}
function syncMaskControls(){
 const m=getSelMask(),comp=getSelComp();
 if(!m||!comp)return;
 setVal('msk-inv',m.inverted);
 setVal('msk-opacity',m.opacity??100);
 ['radial','linear','luma','color','sky','focus','brush','subject'].forEach(k=>{
  const el=$('msk-opt-'+k);
  if(el)el.hidden=(k==='subject'?(comp.type!=='subject'&&comp.type!=='background'):k!==comp.type);
 });
 const p=comp.params||{};
 setVal('msk-cx',p.cx??50);setVal('msk-cy',p.cy??50);setVal('msk-rx',p.rx??36);setVal('msk-ry',p.ry??36);
 setVal('msk-ang',p.ang??0);setVal('msk-pos',p.pos??50);
 setVal('msk-llo',p.lo??0);setVal('msk-lhi',p.hi??128);
 setVal('msk-col',p.col||'#3b82f6');setVal('msk-tol',p.tol??42);
 setVal('msk-sky-sens',p.sens??55);setVal('msk-focus-th',p.thresh??35);
 setVal('msk-sub-exp',p.expand??0);
 setVal('msk-b-size',p.size??48);setVal('msk-b-feath',p.feath??55);setVal('msk-b-flow',p.flow??85);
 setVal('msk-b-erase',!!p.erase);
 setVal('msk-feath',p.feath??40);
 const delCompBtn=$('msk-del-comp');
 if(delCompBtn)delCompBtn.disabled=m.components.length<=1;

 // Sync per-mask local grading sliders
 const g=m.grade;
 setVal('msk-exp',g.exp);setVal('msk-con',g.con);setVal('msk-hi',g.hi);setVal('msk-sh',g.sh);
 setVal('msk-warm',g.warm);setVal('msk-sat',g.sat);setVal('msk-blur',g.blur);
 setVal('msk-tint-col',g.tintCol);setVal('msk-tint-amt',g.tintAmt);
 if(typeof syncAutoOutputs==='function')syncAutoOutputs();
}

/* ========== Interactive Canvas Painting (Brush) & Dragging (Radial / Linear) ========== */
function paintMaskDab(comp,nx,ny){
 if(!comp?.paintCanvas)return;
 const cv=comp.paintCanvas,g=cv.getContext('2d'),p=comp.params;
 const x=nx*cv.width,y=ny*cv.height;
 const rad=Math.max(3,((p.size??48)/1000)*Math.max(cv.width,cv.height));
 const feath=clamp((p.feath??55)/100,0.05,0.98);
 const flow=clamp((p.flow??85)/100,0.05,1);
 g.save();
 g.globalCompositeOperation=p.erase?'destination-out':'source-over';
 const gr=g.createRadialGradient(x,y,rad*(1-feath),x,y,rad);
 gr.addColorStop(0,`rgba(255,255,255,${flow})`);
 gr.addColorStop(1,'rgba(255,255,255,0)');
 g.fillStyle=gr;
 g.beginPath();g.arc(x,y,rad,0,Math.PI*2);g.fill();
 g.restore();
}

let maskRaf=0;
function scheduleMaskRefresh(regrade){
 if(maskRaf)return;
 maskRaf=requestAnimationFrame(()=>{
  maskRaf=0;
  drawMaskOverlay();
  if(regrade)applyAllMaskGrades();
 });
}

function updateMaskBrushRing(e){
 const ring=$('ring');if(!ring)return;
 const comp=tab==='masking'&&base?getSelComp():null;
 if(!comp||comp.type!=='brush'||spaceDown){
  if(tab==='masking')ring.style.display='none';
  return;
 }
 const cr=c.getBoundingClientRect();
 const diam=Math.max(8,((comp.params.size??48)/1000)*Math.max(cr.width,cr.height)*2);
 ring.style.display='block';
 ring.style.width=diam+'px';ring.style.height=diam+'px';
 ring.style.left=e.clientX+'px';ring.style.top=e.clientY+'px';
 ring.style.borderColor=comp.params.erase?'#f87171':'#ffffff';
}
c.addEventListener('pointermove',e=>{if(tab==='masking')updateMaskBrushRing(e)});
c.addEventListener('pointerleave',()=>{if(tab==='masking'){const r=$('ring');if(r)r.style.display='none'}});

c.addEventListener('pointerdown',e=>{
 if(tab!=='masking'||!base||e.button!==0||spaceDown)return;
 const comp=getSelComp();if(!comp)return;
 const cr=c.getBoundingClientRect();
 const nx=clamp((e.clientX-cr.left)/cr.width,0,1),ny=clamp((e.clientY-cr.top)/cr.height,0,1);

 if(comp.type==='brush'){
  e.stopImmediatePropagation();e.preventDefault();
  c.setPointerCapture(e.pointerId);
  dragState={type:'brush',comp,last:[nx,ny]};
  paintMaskDab(comp,nx,ny);
  invalidateMask(getSelMask());
  scheduleMaskRefresh(true);
 }else if(comp.type==='radial'){
  e.stopImmediatePropagation();e.preventDefault();
  c.setPointerCapture(e.pointerId);
  const p=comp.params,cx=p.cx/100,cy=p.cy/100,rx=p.rx/100,ry=p.ry/100;
  // Detect edge handle grab vs center drag
  let handle=e.shiftKey?'resize':'move';
  if(Math.hypot(nx-(cx+rx),ny-cy)<0.04||Math.hypot(nx-(cx-rx),ny-cy)<0.04)handle='rx';
  else if(Math.hypot(nx-cx,ny-(cy+ry))<0.04||Math.hypot(nx-cx,ny-(cy-ry))<0.04)handle='ry';
  dragState={type:'radial',comp,handle};
  if(handle==='move'){p.cx=Math.round(nx*100);p.cy=Math.round(ny*100)}
  invalidateMask(getSelMask());
  syncMaskControls();scheduleMaskRefresh(true);
 }else if(comp.type==='linear'){
  e.stopImmediatePropagation();e.preventDefault();
  c.setPointerCapture(e.pointerId);
  dragState={type:'linear',comp,start:[nx*100,ny*100]};
 }
},true);

c.addEventListener('pointermove',e=>{
 if(!dragState||tab!=='masking')return;
 const cr=c.getBoundingClientRect();
 const nx=clamp((e.clientX-cr.left)/cr.width,0,1),ny=clamp((e.clientY-cr.top)/cr.height,0,1);
 const comp=dragState.comp,p=comp.params;

 if(dragState.type==='brush'){
  const [lx,ly]=dragState.last,dist=Math.hypot(nx-lx,ny-ly);
  const steps=Math.max(1,Math.ceil(dist*90));
  for(let s=1;s<=steps;s++)paintMaskDab(comp,lx+(nx-lx)*(s/steps),ly+(ny-ly)*(s/steps));
  dragState.last=[nx,ny];
  invalidateMask(getSelMask());
  scheduleMaskRefresh(false);
 }else if(dragState.type==='radial'){
  const px=nx*100,py=ny*100;
  if(dragState.handle==='rx')p.rx=clamp(Math.round(Math.abs(px-p.cx)),4,100);
  else if(dragState.handle==='ry')p.ry=clamp(Math.round(Math.abs(py-p.cy)),4,100);
  else if(dragState.handle==='resize'||e.shiftKey){
   p.rx=clamp(Math.round(Math.abs(px-p.cx)),4,100);
   p.ry=clamp(Math.round(Math.abs(py-p.cy)),4,100);
  }else{p.cx=Math.round(px);p.cy=Math.round(py)}
  invalidateMask(getSelMask());
  syncMaskControls();scheduleMaskRefresh(true);
 }else if(dragState.type==='linear'){
  const px=nx*100,py=ny*100,dx=px-dragState.start[0],dy=py-dragState.start[1],dist=Math.hypot(dx,dy);
  if(dist>2){
   const deg=(Math.atan2(dx,-dy)*180/Math.PI+360)%360;
   const mx=(px+dragState.start[0])/2-50,my=(py+dragState.start[1])/2-50,rad=deg*Math.PI/180;
   p.ang=Math.round(deg);
   p.pos=clamp(Math.round(50+mx*Math.sin(rad)-my*Math.cos(rad)),0,100);
   p.feath=clamp(Math.round(dist*1.35),4,100);
   invalidateMask(getSelMask());
   syncMaskControls();scheduleMaskRefresh(true);
  }
 }
},true);

window.addEventListener('pointerup',()=>{
 if(!dragState)return;
 const wasBrush=dragState.type==='brush';
 dragState=null;
 if(wasBrush)applyAllMaskGrades();
 renderMaskList();
});

/* ========== Export / Commit Actions ========== */
function commitAllMasks(){
 if(!base||!masks.length)return;
 applyAllMaskGrades();
 orig.data.set(base.data);
 maskBaseSnap=null;
 masks=[];selMaskId=null;selCompIdx=0;
 renderMaskList();drawMaskOverlay();
 showToast('Committed all masks to image (Ctrl+Z to undo)',1700);
}

function applySelectedAsLayerMask(){
 const m=getSelMask();
 if(!base||!m){showToast('Create or select a mask first',1400);return}
 if(!active){
  pushU(mkSnap('all'));
  const cv=bc(W,H),d=new ImageData(new Uint8ClampedArray(base.data),W,H);
  cv.getContext('2d').putImageData(d,0,0);
  active={name:'Masked Photo',cv,d,x:W/2,y:H/2,s:1,r:0,op:1,bm:'source-over',vis:true,fl:false,lk:false,ct:0,cb:0,cl:0,cr:0};
  layers.unshift(active);base.data.fill(0);
 }
 const lw=active.cv.width,lh=active.cv.height;
 const alpha=computeMaskAlpha(m,active.d.data,lw,lh);
 const mcv=bc(lw,lh),mg=mcv.getContext('2d'),mim=mg.createImageData(lw,lh),md=mim.data;
 for(let i=0;i<lw*lh;i++){const j=i*4;md[j]=255;md[j+1]=255;md[j+2]=255;md[j+3]=Math.round(alpha[i]*255)}
 mg.putImageData(mim,0,0);
 if(typeof replaceMask==='function')replaceMask(mcv);
 else{active.mask=mcv;active.maskEnabled=true;refreshLayers();draw()}
 overlayMode='off';if($('msk-ov-mode'))$('msk-ov-mode').value='off';
 drawMaskOverlay();
 showToast(`Applied "${m.name}" as Layer Mask`,1600);
}

function liftSelectedToLayer(){
 const m=getSelMask();
 if(!base||!m){showToast('Create or select a mask first',1400);return}
 const refIm=maskBaseSnap&&maskBaseSnap.width===W&&maskBaseSnap.height===H?maskBaseSnap:base;
 const alpha=computeMaskAlpha(m,refIm.data,W,H);
 const cv=bc(W,H),g=cv.getContext('2d');
 const im=new ImageData(new Uint8ClampedArray(base.data),W,H),d=im.data;
 for(let i=0;i<W*H;i++)d[i*4+3]=Math.round(d[i*4+3]*alpha[i]);
 g.putImageData(im,0,0);
 pushU(mkSnap('p'));
 const l={cv,d:im,o:null,lk:false,sh:null,ol:null,x:W/2,y:H/2,s:1,r:0,op:1,bm:'source-over',fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,name:m.name};
 layers.push(l);active=l;refreshLayers();draw();
 showToast(`Created layer from "${m.name}"`,1500);
}

/* ========== Wire Panel Controls ========== */
$('msk-create-grid')?.addEventListener('click',e=>{
 const b=e.target.closest('[data-mt]');if(b)createMaskOrComponent(b.dataset.mt);
});
$('msk-add-comp')?.addEventListener('click',()=>{if(!getSelMask()){showToast('Create a mask first',1200);return}pendingAddOp='add';updateOpModeBanner()});
$('msk-sub-comp')?.addEventListener('click',()=>{if(!getSelMask()){showToast('Create a mask first',1200);return}pendingAddOp='sub';updateOpModeBanner()});
$('msk-int-comp')?.addEventListener('click',()=>{if(!getSelMask()){showToast('Create a mask first',1200);return}pendingAddOp='intersect';updateOpModeBanner()});
$('msk-del-comp')?.addEventListener('click',()=>{
 const m=getSelMask();if(!m||m.components.length<=1)return;
 m.components.splice(selCompIdx,1);selCompIdx=Math.max(0,selCompIdx-1);
 invalidateMask(m);
 renderMaskList();syncMaskControls();drawMaskOverlay();applyAllMaskGrades();
});

// Color Range On-Canvas Eyedropper
$('msk-col-pick')?.addEventListener('click',()=>{
 const comp=getSelComp();if(!comp||comp.type!=='color'||!base)return;
 showToast('Click anywhere on the photo to sample mask color',1800);
 const pick=e=>{
  e.preventDefault();e.stopImmediatePropagation();
  c.removeEventListener('pointerdown',pick,true);
  const cr=c.getBoundingClientRect();
  const sx=clamp(Math.floor((e.clientX-cr.left)*(c.width/cr.width)),0,c.width-1);
  const sy=clamp(Math.floor((e.clientY-cr.top)*(c.height/cr.height)),0,c.height-1);
  const px=c.getContext('2d').getImageData(sx,sy,1,1).data;
  const hx='#'+[px[0],px[1],px[2]].map(v=>v.toString(16).padStart(2,'0')).join('');
  comp.params.col=hx;
  invalidateMask(getSelMask());
  syncMaskControls();drawMaskOverlay();applyAllMaskGrades();renderMaskList();
  showToast('Sampled '+hx.toUpperCase(),1200);
 };
 c.addEventListener('pointerdown',pick,true);
});

// Luminance Quick Presets (Shadows / Midtones / Highlights)
$('msk-luma-presets')?.addEventListener('click',e=>{
 const b=e.target.closest('[data-lp]');const comp=getSelComp();
 if(!b||!comp||comp.type!=='luma')return;
 if(b.dataset.lp==='sh'){comp.params.lo=0;comp.params.hi=95}
 else if(b.dataset.lp==='mid'){comp.params.lo=85;comp.params.hi=175}
 else if(b.dataset.lp==='hi'){comp.params.lo=165;comp.params.hi=255}
 invalidateMask(getSelMask());
 syncMaskControls();drawMaskOverlay();applyAllMaskGrades();renderMaskList();
});

// Brush clear
$('msk-b-clear')?.addEventListener('click',()=>{
 const comp=getSelComp();if(!comp?.paintCanvas)return;
 comp.paintCanvas.getContext('2d').clearRect(0,0,comp.paintCanvas.width,comp.paintCanvas.height);
 invalidateMask(getSelMask());
 drawMaskOverlay();applyAllMaskGrades();renderMaskList();
});

// Overlay mode switcher + Masking keyboard shortcuts (O overlay, [ ] brush size, X paint/erase)
$('msk-ov-mode')?.addEventListener('change',e=>{overlayMode=e.target.value;drawMaskOverlay()});
window.addEventListener('keydown',e=>{
 if(tab!=='masking'||e.ctrlKey||e.metaKey||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||''))return;
 const k=e.key.toLowerCase();
 if(k==='o'){
  overlayMode=overlayMode==='off'?'ruby':'off';
  if($('msk-ov-mode'))$('msk-ov-mode').value=overlayMode;
  drawMaskOverlay();
 }else if(k==='x'){
  const comp=getSelComp();
  if(comp?.type==='brush'){
   comp.params.erase=!comp.params.erase;
   syncMaskControls();
   showToast(comp.params.erase?'Mask Brush: Erase':'Mask Brush: Paint',1000);
  }
 }else if(e.key==='['||e.key===']'){
  const comp=getSelComp();
  if(comp?.type==='brush'){
   e.preventDefault();
   comp.params.size=clamp((comp.params.size??48)+(e.key===']'?8:-8),4,200);
   syncMaskControls();
  }
 }
});

// Mask & Component parameter sliders
const bindParam=(id,fn)=>{
 $(id)?.addEventListener('input',e=>{fn(e.target);invalidateMask(getSelMask());scheduleMaskRefresh(true)});
 $(id)?.addEventListener('change',e=>{fn(e.target);invalidateMask(getSelMask());renderMaskList();drawMaskOverlay();applyAllMaskGrades()});
};
bindParam('msk-inv',el=>{const m=getSelMask();if(m)m.inverted=!!el.checked});
bindParam('msk-opacity',el=>{const m=getSelMask();if(m)m.opacity=+el.value});
bindParam('msk-feath',el=>{const cp=getSelComp();if(cp)cp.params.feath=+el.value});
bindParam('msk-cx',el=>{const cp=getSelComp();if(cp)cp.params.cx=+el.value});
bindParam('msk-cy',el=>{const cp=getSelComp();if(cp)cp.params.cy=+el.value});
bindParam('msk-rx',el=>{const cp=getSelComp();if(cp)cp.params.rx=+el.value});
bindParam('msk-ry',el=>{const cp=getSelComp();if(cp)cp.params.ry=+el.value});
bindParam('msk-ang',el=>{const cp=getSelComp();if(cp)cp.params.ang=+el.value});
bindParam('msk-pos',el=>{const cp=getSelComp();if(cp)cp.params.pos=+el.value});
bindParam('msk-llo',el=>{const cp=getSelComp();if(cp)cp.params.lo=+el.value});
bindParam('msk-lhi',el=>{const cp=getSelComp();if(cp)cp.params.hi=+el.value});
bindParam('msk-col',el=>{const cp=getSelComp();if(cp)cp.params.col=el.value});
bindParam('msk-tol',el=>{const cp=getSelComp();if(cp)cp.params.tol=+el.value});
bindParam('msk-sky-sens',el=>{const cp=getSelComp();if(cp)cp.params.sens=+el.value});
bindParam('msk-focus-th',el=>{const cp=getSelComp();if(cp)cp.params.thresh=+el.value});
bindParam('msk-sub-exp',el=>{const cp=getSelComp();if(cp)cp.params.expand=+el.value});
bindParam('msk-b-size',el=>{const cp=getSelComp();if(cp)cp.params.size=+el.value});
bindParam('msk-b-feath',el=>{const cp=getSelComp();if(cp)cp.params.feath=+el.value});
bindParam('msk-b-flow',el=>{const cp=getSelComp();if(cp)cp.params.flow=+el.value});
bindParam('msk-b-erase',el=>{const cp=getSelComp();if(cp)cp.params.erase=!!el.checked});

// Per-Mask Local Grade Sliders (60 FPS via RAF + cached mask alpha!)
[['msk-exp','exp'],['msk-con','con'],['msk-hi','hi'],['msk-sh','sh'],['msk-warm','warm'],['msk-sat','sat'],['msk-blur','blur'],['msk-tint-amt','tintAmt']].forEach(([id,k])=>{
 $(id)?.addEventListener('input',e=>{
  const m=getSelMask();if(!m)return;
  m.grade[k]=parseFloat(e.target.value)||0;
  scheduleGradeOnly();
 });
});
$('msk-tint-col')?.addEventListener('input',e=>{
 const m=getSelMask();if(!m)return;
 m.grade.tintCol=e.target.value;scheduleGradeOnly();
});

$('msk-commit')?.addEventListener('click',commitAllMasks);
$('msk-to-layer')?.addEventListener('click',applySelectedAsLayerMask);
$('msk-lift-layer')?.addEventListener('click',liftSelectedToLayer);
$('msk-reset-grade')?.addEventListener('click',()=>{
 const m=getSelMask();if(!m)return;
 m.grade=freshGrade();syncMaskControls();applyAllMaskGrades();showToast('Reset grade for '+m.name,1200);
});
$('msk-clear-all')?.addEventListener('click',()=>{resetAllMasks(true);showToast('Cleared all masks',1200)});

document.querySelectorAll('.tabs button, #cat-tabs button').forEach(b=>{
 b.addEventListener('click',()=>setTimeout(()=>{
  if(tab==='masking')drawMaskOverlay();
  else{
   const ring=$('ring');if(ring)ring.style.display='none';
   const gcv=$('stage-guides');if(gcv&&$('grid-toggle')?.getAttribute('aria-pressed')!=='true'&&window.totoneSettings?.safezone==='off')gcv.style.display='none';
  }
 },40));
});
})();
