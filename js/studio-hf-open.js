/* Totone v8.0.0 - Open-Source Hugging Face Local AI & Image Science Suite
   - Hugging Face Transformers.js Local Image Captioner & Alt-Text Generator (Xenova/vit-gpt2-image-captioning)
   - Hugging Face Local Object Detector + 1-Click Crop/Blur Object (Xenova/detr-resnet-50)
   - Edge-Preserving Bilateral Denoiser (Skin & High-ISO Noise Cleaner)
   - Avidan-Shamir Seam Carving (Content-Aware Liquid Rescale)
   - 3D Red/Cyan Anaglyph Stereoscopic Converter
   - Cinema Clipping Zebras & Focus Peaking HUD */
(function(){
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const clamp8=v=>v<0?0:v>255?255:v|0;

let hfMod=null,capPipe=null,detPipe=null;
async function loadHF(){
 if(hfMod)return hfMod;
 hfMod=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.3.3/+esm');
 if(hfMod.env){
  hfMod.env.allowLocalModels=false;
  if(hfMod.env.backends?.onnx?.wasm)hfMod.env.backends.onnx.wasm.proxy=false;
 }
 return hfMod;
}

const dlg=$('hf-open-dialog');
function openHFDialog(paneId='hf-caption'){
 if(!dlg)return;
 $('hf-tabs')?.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.hfp===paneId));
 dlg.querySelectorAll('.hf-pane').forEach(p=>p.hidden=p.id!==paneId);
 if(!dlg.open)dlg.showModal();
}
window.openHFOpenSuite=openHFDialog;
$('hf-tabs')?.addEventListener('click',e=>{
 const b=e.target.closest('[data-hfp]');if(b)openHFDialog(b.dataset.hfp);
});
$('hf-close')?.addEventListener('click',()=>dlg?.close());
dlg?.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
document.querySelectorAll('[data-hf]').forEach(b=>b.addEventListener('click',()=>openHFDialog(b.dataset.hf)));

function getCurrentPhotoDataURL(maxSide=640){
 render(false);
 const sc=Math.min(1,maxSide/Math.max(W,H));
 const cv=bc(Math.max(1,Math.round(W*sc)),Math.max(1,Math.round(H*sc)));
 cv.getContext('2d').drawImage(c,0,0,cv.width,cv.height);
 draw(true);
 return cv.toDataURL('image/jpeg',0.88);
}

/* ========== 1. Hugging Face Local AI Image Captioner & Alt-Text ========== */
$('hf-cap-run')?.addEventListener('click',async()=>{
 if(!base){showToast('Open an image first',1400);return}
 const st=$('hf-cap-status'),out=$('hf-cap-out'),btn=$('hf-cap-run');
 btn.disabled=true;
 if(st)st.textContent='Loading Hugging Face ViT-GPT2 model locally (first run downloads once & caches)…';
 try{
  const {pipeline}=await loadHF();
  if(!capPipe)capPipe=await pipeline('image-to-text','Xenova/vit-gpt2-image-captioning',{dtype:'q8'});
  if(st)st.textContent='Generating caption locally…';
  const url=getCurrentPhotoDataURL(480);
  const res=await capPipe(url);
  const text=(res?.[0]?.generated_text||'').trim();
  const words=text.toLowerCase().replace(/[^a-z0-9\s]/g,'').split(/\s+/).filter(w=>w.length>3);
  const tags=[...new Set(words)].slice(0,8).map(w=>'#'+w).join(' ');
  if(out)out.value=`Caption / Alt-Text:\n${text}\n\nSuggested Tags:\n${tags}`;
  if(st)st.textContent='Done (100% local in browser).';
 }catch(e){
  if(st)st.textContent='Model error: '+(e?.message||e);
 }finally{btn.disabled=false}
});
$('hf-cap-copy')?.addEventListener('click',()=>{
 const v=$('hf-cap-out')?.value;if(!v)return;
 navigator.clipboard?.writeText(v);showToast('Copied caption & tags!',1300);
});

/* ========== 2. Hugging Face Local Object Detector (DETR ResNet-50) ========== */
let lastDetections=[];
$('hf-det-run')?.addEventListener('click',async()=>{
 if(!base){showToast('Open an image first',1400);return}
 const st=$('hf-det-status'),list=$('hf-det-list'),btn=$('hf-det-run');
 btn.disabled=true;
 if(st)st.textContent='Loading Hugging Face DETR ResNet-50 object detector locally…';
 try{
  const {pipeline}=await loadHF();
  if(!detPipe)detPipe=await pipeline('object-detection','Xenova/detr-resnet-50',{dtype:'q8'});
  if(st)st.textContent='Detecting objects locally…';
  const url=getCurrentPhotoDataURL(640);
  const res=await detPipe(url,{threshold:0.65,percentage:true});
  lastDetections=res||[];
  if(st)st.textContent=`Detected ${lastDetections.length} object(s) locally.`;
  if(list){
   list.innerHTML=lastDetections.length?lastDetections.map((d,i)=>`<div class="hf-det-row"><strong>${esc(d.label)}</strong><small>${Math.round(d.score*100)}%</small><button type="button" data-da="crop" data-di="${i}">Crop</button><button type="button" data-da="blur" data-di="${i}">Blur</button><button type="button" data-da="box" data-di="${i}">Box</button></div>`).join(''):'<p class="note">No objects detected above 65% confidence.</p>';
  }
 }catch(e){
  if(st)st.textContent='Detector error: '+(e?.message||e);
 }finally{btn.disabled=false}
});
$('hf-det-list')?.addEventListener('click',e=>{
 const b=e.target.closest('[data-da]');if(!b||!base)return;
 const det=lastDetections[+b.dataset.di];if(!det?.box)return;
 const act=b.dataset.da;
 const x=Math.round(det.box.xmin*W),y=Math.round(det.box.ymin*H);
 const bw=Math.max(16,Math.round((det.box.xmax-det.box.xmin)*W));
 const bh=Math.max(16,Math.round((det.box.ymax-det.box.ymin)*H));
 if(act==='crop'){
  dlg.close();
  document.querySelector('.tabs button[data-t="crop"]')?.click();
  CR={x:clamp(x,0,W-20),y:clamp(y,0,H-20),w:clamp(bw,20,W-x),h:clamp(bh,20,H-y)};
  if(typeof cropInfo==='function')cropInfo();draw();
  showToast(`Framed "${det.label}" in Crop!`,1500);
 }else if(act==='blur'){
  pushU(mkSnap('base'));
  const scv=bc(W,H);scv.getContext('2d').putImageData(base,0,0);
  const bcv=bc(bw,bh),bg=bcv.getContext('2d');
  bg.filter='blur(16px)';bg.drawImage(scv,x,y,bw,bh,0,0,bw,bh);
  scv.getContext('2d').drawImage(bcv,x,y);
  const im=scv.getContext('2d').getImageData(0,0,W,H);
  base.data.set(im.data);orig.data.set(im.data);outIm=null;fcache=null;cdirty=true;draw();
  showToast(`Blurred "${det.label}"`,1400);
 }else if(act==='box'){
  const cv=bc(W,H),g=cv.getContext('2d');
  g.strokeStyle='#2f7cf6';g.lineWidth=Math.max(3,Math.round(Math.min(W,H)*0.005));
  g.strokeRect(x,y,bw,bh);
  const lbl=`${det.label} ${Math.round(det.score*100)}%`;
  g.font=`700 ${Math.max(14,Math.round(Math.min(W,H)*0.024))}px Inter,sans-serif`;
  const tw=g.measureText(lbl).width+14,th=Math.max(22,Math.round(Math.min(W,H)*0.036));
  g.fillStyle='#2f7cf6';g.fillRect(x,Math.max(0,y-th),tw,th);
  g.fillStyle='#ffffff';g.fillText(lbl,x+7,Math.max(th-6,y-7));
  const d=g.getImageData(0,0,W,H);
  pushU(mkSnap('p'));
  layers.push({cv,d,o:null,lk:false,sh:null,ol:null,x:W/2,y:H/2,s:1,r:0,op:1,bm:'source-over',fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,name:'Detect: '+det.label});
  active=layers[layers.length-1];refreshLayers();draw();
  showToast(`Added bounding box for "${det.label}"`,1400);
 }
});

/* ========== 3. Edge-Preserving Bilateral Denoiser (Clean Skin & High-ISO Noise) ========== */
$('hf-denoise-run')?.addEventListener('click',()=>{
 if(!base){showToast('Open an image first',1400);return}
 const radius=clamp(Math.round(+$('hf-dn-rad')?.value||3),1,6);
 const sigmaC=clamp(+$('hf-dn-str')?.value||32,8,90);
 const mix=clamp((+$('hf-dn-mix')?.value||80)/100,0.1,1);
 pushU(mkSnap('base'));
 const src=new Uint8ClampedArray(base.data),out=base.data;
 const inv2C=1/(2*sigmaC*sigmaC),inv2S=1/(2*radius*radius);
 for(let y=0;y<H;y++){
  for(let x=0;x<W;x++){
   const i=(y*W+x)*4,r0=src[i],g0=src[i+1],b0=src[i+2];
   let sr=0,sg=0,sb=0,sw=0;
   for(let dy=-radius;dy<=radius;dy++){
    const yy=y+dy;if(yy<0||yy>=H)continue;
    for(let dx=-radius;dx<=radius;dx++){
     const xx=x+dx;if(xx<0||xx>=W)continue;
     const j=(yy*W+xx)*4;
     const dr=src[j]-r0,dg=src[j+1]-g0,db=src[j+2]-b0;
     const w=Math.exp(-(dx*dx+dy*dy)*inv2S-(dr*dr+dg*dg+db*db)*inv2C);
     sr+=src[j]*w;sg+=src[j+1]*w;sb+=src[j+2]*w;sw+=w;
    }
   }
   out[i]=clamp8(r0+(sr/sw-r0)*mix);
   out[i+1]=clamp8(g0+(sg/sw-g0)*mix);
   out[i+2]=clamp8(b0+(sb/sw-b0)*mix);
  }
 }
 orig.data.set(out);outIm=null;fcache=null;cdirty=true;draw();
 showToast('Applied Edge-Preserving Bilateral Denoise!',1600);
});

/* ========== 4. Content-Aware Seam Carving (Avidan-Shamir Liquid Rescale) ========== */
$('hf-seam-run')?.addEventListener('click',()=>{
 if(!base){showToast('Open an image first',1400);return}
 const pct=clamp(+$('hf-seam-pct')?.value||15,4,35);
 const removeCount=Math.max(4,Math.min(Math.floor(W*0.38),Math.round(W*(pct/100))));
 // Run on working resolution capped at 720px for fast interactive response
 const sc=Math.min(1,720/Math.max(W,H));
 let cw=Math.max(32,Math.round(W*sc)),ch=Math.max(32,Math.round(H*sc));
 const steps=Math.max(2,Math.round(removeCount*sc));
 const tmp=bc(cw,ch),tg=tmp.getContext('2d',{willReadFrequently:true});
 const scv=bc(W,H);scv.getContext('2d').putImageData(base,0,0);
 tg.drawImage(scv,0,0,cw,ch);
 let buf=new Uint8ClampedArray(tg.getImageData(0,0,cw,ch).data);

 for(let s=0;s<steps;s++){
  const energy=new Float32Array(cw*ch);
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
   const xl=Math.max(0,x-1),xr=Math.min(cw-1,x+1),yu=Math.max(0,y-1),yd=Math.min(ch-1,y+1);
   const il=(y*cw+xl)*4,ir=(y*cw+xr)*4,iu=(yu*cw+x)*4,id0=(yd*cw+x)*4;
   energy[y*cw+x]=Math.abs(buf[ir]-buf[il])+Math.abs(buf[ir+1]-buf[il+1])+Math.abs(buf[ir+2]-buf[il+2])
                 +Math.abs(buf[id0]-buf[iu])+Math.abs(buf[id0+1]-buf[iu+1])+Math.abs(buf[id0+2]-buf[iu+2]);
  }
  const dp=new Float32Array(cw*ch),back=new Int8Array(cw*ch);
  for(let x=0;x<cw;x++)dp[x]=energy[x];
  for(let y=1;y<ch;y++){
   const row=y*cw,prow=(y-1)*cw;
   for(let x=0;x<cw;x++){
    let best=dp[prow+x],dir=0;
    if(x>0&&dp[prow+x-1]<best){best=dp[prow+x-1];dir=-1}
    if(x<cw-1&&dp[prow+x+1]<best){best=dp[prow+x+1];dir=1}
    dp[row+x]=energy[row+x]+best;back[row+x]=dir;
   }
  }
  let minX=0,minV=dp[(ch-1)*cw];
  for(let x=1;x<cw;x++)if(dp[(ch-1)*cw+x]<minV){minV=dp[(ch-1)*cw+x];minX=x}
  const nw=cw-1,nextBuf=new Uint8ClampedArray(nw*ch*4);
  let sx=minX;
  for(let y=ch-1;y>=0;y--){
   const row=y*cw*4,nrow=y*nw*4;
   if(sx>0)nextBuf.set(buf.subarray(row,row+sx*4),nrow);
   if(sx<cw-1)nextBuf.set(buf.subarray(row+(sx+1)*4,row+cw*4),nrow+sx*4);
   sx+=back[y*cw+sx];
  }
  buf=nextBuf;cw=nw;
 }
 pushU(cropSnap());
 W=cw;H=ch;c.width=W;c.height=H;
 base=new ImageData(buf,W,H);orig=new ImageData(new Uint8ClampedArray(buf),W,H);
 outIm=null;fcache=null;cdirty=true;SCR.clear();jit=null;
 film?.rememberPixels();extract();updInfo();refreshLayers();draw();
 dlg.close();
 showToast(`Content-Aware Seam Carved to ${W} × ${H} px!`,1800);
});

/* ========== 5. 3D Red/Cyan Anaglyph Stereoscopic Converter ========== */
$('hf-anaglyph-run')?.addEventListener('click',()=>{
 if(!base){showToast('Open an image first',1400);return}
 const shift=clamp(Math.round(+$('hf-ana-shift')?.value||10),2,40);
 pushU(mkSnap('base'));
 const src=new Uint8ClampedArray(base.data),out=base.data;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4;
  const rx=Math.max(0,x-shift),bx=Math.min(W-1,x+shift);
  const ri=(y*W+rx)*4,bi=(y*W+bx)*4;
  out[i]=src[ri];
  out[i+1]=src[bi+1];
  out[i+2]=src[bi+2];
 }
 orig.data.set(out);outIm=null;fcache=null;cdirty=true;draw();
 showToast('Applied 3D Red/Cyan Anaglyph!',1500);
});

/* ========== 6. Cinema Clipping Zebras & Focus Peaking HUD ========== */
let zebraOn=false,peakOn=false;
function drawCinemaHud(){
 const gcv=$('stage-guides');
 if(!gcv||!base||(!zebraOn&&!peakOn)){
  if(gcv&&tab!=='masking'&&$('grid-toggle')?.getAttribute('aria-pressed')!=='true'&&window.totoneSettings?.safezone==='off')gcv.style.display='none';
  return;
 }
 const cr=c.getBoundingClientRect();if(!cr.width)return;
 const sw=Math.min(480,Math.round(cr.width)),sh=Math.max(1,Math.round(sw*(H/W)));
 const tmp=bc(sw,sh),tg=tmp.getContext('2d',{willReadFrequently:true});
 tg.drawImage(c,0,0,sw,sh);
 const sd=tg.getImageData(0,0,sw,sh).data;
 const ov=tg.createImageData(sw,sh),od=ov.data;
 for(let y=1;y<sh-1;y++)for(let x=1;x<sw-1;x++){
  const i=(y*sw+x)*4,r=sd[i],g=sd[i+1],b=sd[i+2];
  if(zebraOn&&(r>=250&&g>=250&&b>=250)){
   if(((x+y)&7)<4){od[i]=255;od[i+1]=45;od[i+2]=45;od[i+3]=195}
  }else if(zebraOn&&(r<=4&&g<=4&&b<=4)){
   if(((x-y)&7)<4){od[i]=56;od[i+1]=150;od[i+2]=255;od[i+3]=195}
  }else if(peakOn){
   const lum=0.299*r+0.587*g+0.114*b;
   const lx=0.299*sd[i+4]+0.587*sd[i+5]+0.114*sd[i+6];
   const ly=0.299*sd[i+sw*4]+0.587*sd[i+sw*4+1]+0.114*sd[i+sw*4+2];
   if(Math.abs(lum-lx)+Math.abs(lum-ly)>46){od[i]=34;od[i+1]=235;od[i+2]=120;od[i+3]=210}
  }
 }
 tg.putImageData(ov,0,0);
 gcv.width=Math.round(cr.width);gcv.height=Math.round(cr.height);
 gcv.style.left=cr.left+'px';gcv.style.top=cr.top+'px';
 gcv.style.width=cr.width+'px';gcv.style.height=cr.height+'px';
 gcv.style.display='block';
 gcv.getContext('2d').drawImage(tmp,0,0,gcv.width,gcv.height);
}
$('hf-zebra-toggle')?.addEventListener('change',e=>{zebraOn=!!e.target.checked;drawCinemaHud()});
$('hf-peak-toggle')?.addEventListener('change',e=>{peakOn=!!e.target.checked;drawCinemaHud()});
})();
