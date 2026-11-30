// Totone Pro Photo Toolkit (v8.2.0) - 100% local client-side pro tools:
// 1. Selective Color Swap (Eyedropper + HSL surgical replace with live preview)
// 2. Lens & Chromatic Aberration Fix (Barrel/Pincushion, Radial R/B shift, Vignette recovery)
// 3. Frequency Separation Retouch (Low/High frequency smooth+detail or 2-layer split)
// 4. Broadcast Cinema Scopes (RGB Parade, Luma Waveform, Vectorscope + Pixel Loupe)
// 5. Seamless Carousel & Wall Poster Tiler (2-5 slide IG/LI panorama + 2x2/3x3 print tiles w/ crop marks)
// 6. Image Diff & PSNR Inspector (Compare 2 images: Heatmap, Onion Skin, Split Wipe, PSNR dB)
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const toast=(m,ms=1600)=>{if(typeof showToast==='function')showToast(m,ms)};
 const dlg=$('toolkit-dialog');
 if(!dlg)return;

 const tabs=dlg.querySelectorAll('#tk-tabs [data-tkp]');
 const panes=dlg.querySelectorAll('.tk-pane');

 function showTab(id){
  tabs.forEach(b=>b.classList.toggle('on',b.dataset.tkp===id));
  panes.forEach(p=>{p.hidden=p.id!==id});
  if(id==='tk-scopes')renderScopes();
  if(id==='tk-tiler')renderTilerPreview();
  if(id==='tk-diff')renderDiffPreview();
 }
 tabs.forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.tkp)));
 $('tk-close')?.addEventListener('click',()=>{cancelPreviews();dlg.close()});
 dlg.addEventListener('click',e=>{if(e.target===dlg){cancelPreviews();dlg.close()}});

 function openToolkit(tabId){
  if(typeof base==='undefined'||!base){toast('Open or create an image first.');return}
  if(!dlg.open)dlg.showModal();
  showTab(tabId||'tk-swap');
 }
 window._totoneOpenToolkit=openToolkit;

 document.querySelectorAll('[data-tk]').forEach(btn=>{
  btn.addEventListener('click',()=>openToolkit(btn.dataset.tk));
 });

 // Helpers wired natively to core.js (base ImageData, W, H, layers[], pushU, mkSnap, draw)
 function getBaseCanvas(){
  if(typeof base==='undefined'||!base)return null;
  const cv=document.createElement('canvas');
  cv.width=base.width;cv.height=base.height;
  cv.getContext('2d').putImageData(base,0,0);
  return cv;
 }
 function getCompositeCanvas(){
  const src=$('c');
  if(!src||!src.width||!src.height)return getBaseCanvas();
  const cv=document.createElement('canvas');
  cv.width=src.width;cv.height=src.height;
  cv.getContext('2d').drawImage(src,0,0);
  return cv;
 }
 function commitBaseImageData(id,label){
  if(typeof base==='undefined'||!base||!id)return;
  if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
  base=id;
  if(typeof draw==='function')draw(true);
  toast((label||'Edit')+' applied (Ctrl+Z to undo)');
 }

 let origBaseBackup=null;
 function ensureBackup(){
  if(!origBaseBackup&&typeof base!=='undefined'&&base){
   origBaseBackup=new ImageData(new Uint8ClampedArray(base.data),base.width,base.height);
  }
 }
 function cancelPreviews(){
  if(origBaseBackup&&typeof base!=='undefined'){
   base=origBaseBackup;
   origBaseBackup=null;
   if(typeof draw==='function')draw(true);
  }
 }

 // Utility: RGB <-> HSL
 function rgbToHsl(r,g,b){
  r/=255;g/=255;b/=255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;
  let h=0,s=0,l=(mx+mn)/2;
  if(d!==0){
   s=l>0.5?d/(2-mx-mn):d/(mx+mn);
   switch(mx){
    case r:h=((g-b)/d+(g<b?6:0));break;
    case g:h=((b-r)/d+2);break;
    case b:h=((r-g)/d+4);break;
   }
   h*=60;
  }
  return [h,s,l];
 }
 function hslToRgb(h,s,l){
  h=((h%360)+360)%360;
  const c=(1-Math.abs(2*l-1))*s;
  const x=c*(1-Math.abs((h/60)%2-1));
  const m=l-c/2;
  let r=0,g=0,b=0;
  if(h<60){r=c;g=x}else if(h<120){r=x;g=c}else if(h<180){g=c;b=x}
  else if(h<240){g=x;b=c}else if(h<300){r=x;b=c}else{r=c;b=x}
  return [Math.round((r+m)*255),Math.round((g+m)*255),Math.round((b+m)*255)];
 }
 function hexToRgb(hex){
  const m=(hex||'#ff3b30').replace('#','');
  const n=parseInt(m.length===3?m.split('').map(x=>x+x).join(''):m,16)||0;
  return [(n>>16)&255,(n>>8)&255,n&255];
 }
 function rgbToHex(r,g,b){
  return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,v)).toString(16).padStart(2,'0')).join('');
 }

 // ============================================================
 // 1. SELECTIVE COLOR SWAP
 // ============================================================
 function computeColorSwap(src){
  const [tr,tg,tb]=hexToRgb($('tk-swap-col')?.value||'#e53935');
  const [th,ts]=rgbToHsl(tr,tg,tb);
  const tol=+$('tk-swap-tol')?.value||28;
  const soft=+$('tk-swap-soft')?.value||18;
  const dh=+$('tk-swap-hue')?.value||0;
  const ds=(+$('tk-swap-sat')?.value||0)/100;
  const dl=(+$('tk-swap-lit')?.value||0)/100;
  const out=new ImageData(new Uint8ClampedArray(src.data),src.width,src.height);
  const d=out.data;
  for(let i=0;i<d.length;i+=4){
   if(d[i+3]===0)continue;
   const [h,s,l]=rgbToHsl(d[i],d[i+1],d[i+2]);
   if(s<0.06&&ts>0.12)continue;
   let dist=Math.abs(h-th);
   if(dist>180)dist=360-dist;
   if(dist>tol+soft)continue;
   let w=dist<=tol?1:1-(dist-tol)/Math.max(1,soft);
   // Smoothstep feather
   w=w*w*(3-2*w);
   // Attenuate near-gray pixels when targeting saturated colors
   if(ts>0.15)w*=Math.min(1,s/0.22);
   const nh=h+dh*w;
   const ns=Math.max(0,Math.min(1,s+ds*w));
   const nl=Math.max(0,Math.min(1,l+dl*w));
   const [nr,ng,nb]=hslToRgb(nh,ns,nl);
   d[i]=nr;d[i+1]=ng;d[i+2]=nb;
  }
  return out;
 }
 function previewColorSwap(){
  if(typeof base==='undefined'||!base)return;
  ensureBackup();
  base=computeColorSwap(origBaseBackup);
  if(typeof draw==='function')draw(true);
 }
 ['tk-swap-col','tk-swap-tol','tk-swap-soft','tk-swap-hue','tk-swap-sat','tk-swap-lit'].forEach(id=>{
  const el=$(id);if(!el)return;
  el.addEventListener('input',()=>{
   const o=el.nextElementSibling;
   if(o&&o.tagName==='OUTPUT'){
    if(id==='tk-swap-hue')o.textContent=(+el.value>0?'+':'')+el.value+'°';
    else if(id==='tk-swap-tol'||id==='tk-swap-soft')o.textContent=el.value+'°';
    else o.textContent=(+el.value>0?'+':'')+el.value+'%';
   }
   previewColorSwap();
  });
 });
 $('tk-swap-pick')?.addEventListener('click',()=>{
  if(typeof base==='undefined'||!base)return;
  dlg.close();
  toast('Click anywhere on the image to pick the target color');
  const cv=$('c');if(!cv)return;
  const pick=e=>{
   e.preventDefault();e.stopImmediatePropagation();
   cv.removeEventListener('pointerdown',pick,true);
   const rect=cv.getBoundingClientRect();
   const sx=Math.max(0,Math.min(cv.width-1,Math.floor((e.clientX-rect.left)*(cv.width/rect.width))));
   const sy=Math.max(0,Math.min(cv.height-1,Math.floor((e.clientY-rect.top)*(cv.height/rect.height))));
   const px=cv.getContext('2d').getImageData(sx,sy,1,1).data;
   const hex=rgbToHex(px[0],px[1],px[2]);
   if($('tk-swap-col'))$('tk-swap-col').value=hex;
   if(!dlg.open)dlg.showModal();showTab('tk-swap');
   previewColorSwap();
   toast('Picked '+hex.toUpperCase());
  };
  cv.addEventListener('pointerdown',pick,true);
 });
 $('tk-swap-apply')?.addEventListener('click',()=>{
  if(!origBaseBackup){previewColorSwap()}
  const finalId=base;
  base=origBaseBackup;origBaseBackup=null;
  commitBaseImageData(finalId,'Selective Color Swap');
  dlg.close();
 });
 $('tk-swap-reset')?.addEventListener('click',()=>{
  cancelPreviews();
  ['tk-swap-hue','tk-swap-sat','tk-swap-lit'].forEach(id=>{const el=$(id);if(el){el.value=0;el.dispatchEvent(new Event('input'))}});
 });

 // ============================================================
 // 2. LENS & CHROMATIC ABERRATION FIX
 // ============================================================
 function computeLensFix(src){
  const w=src.width,h=src.height,s=src.data;
  const k=(+$('tk-lens-dist')?.value||0)/100*0.42; // barrel / pincushion
  const caR=(+$('tk-lens-car')?.value||0)/100*0.012; // red/cyan radial scale
  const caB=(+$('tk-lens-cab')?.value||0)/100*0.012; // blue/yellow radial scale
  const vig=(+$('tk-lens-vig')?.value||0)/100; // corner brightness lift
  const out=new ImageData(w,h);
  const d=out.data;
  const cx=w*0.5,cy=h*0.5,invMaxR=1/Math.hypot(cx,cy);

  function sampleCh(x,y,ch){
   if(x<0)x=0;else if(x>w-1)x=w-1;
   if(y<0)y=0;else if(y>h-1)y=h-1;
   const x0=x|0,y0=y|0,x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1);
   const fx=x-x0,fy=y-y0;
   const i00=(y0*w+x0)*4+ch,i10=(y0*w+x1)*4+ch,i01=(y1*w+x0)*4+ch,i11=(y1*w+x1)*4+ch;
   return (s[i00]*(1-fx)+s[i10]*fx)*(1-fy)+(s[i01]*(1-fx)+s[i11]*fx)*fy;
  }

  for(let y=0;y<h;y++){
   const dy=(y-cy)*invMaxR;
   for(let x=0;x<w;x++){
    const dx=(x-cx)*invMaxR;
    const r2=dx*dx+dy*dy;
    const distScale=1+k*r2;
    const gx=cx+(x-cx)*distScale, gy=cy+(y-cy)*distScale;
    const rx=cx+(gx-cx)*(1+caR), ry=cy+(gy-cy)*(1+caR);
    const bx=cx+(gx-cx)*(1+caB), by=cy+(gy-cy)*(1+caB);
    const gain=vig!==0?Math.max(0.2,1+vig*r2*0.95):1;
    const idx=(y*w+x)*4;
    d[idx]=Math.min(255,Math.max(0,sampleCh(rx,ry,0)*gain));
    d[idx+1]=Math.min(255,Math.max(0,sampleCh(gx,gy,1)*gain));
    d[idx+2]=Math.min(255,Math.max(0,sampleCh(bx,by,2)*gain));
    d[idx+3]=sampleCh(gx,gy,3);
   }
  }
  return out;
 }
 let lensTimer=0;
 ['tk-lens-dist','tk-lens-car','tk-lens-cab','tk-lens-vig'].forEach(id=>{
  const el=$(id);if(!el)return;
  el.addEventListener('input',()=>{
   const o=el.nextElementSibling;if(o&&o.tagName==='OUTPUT')o.textContent=(+el.value>0?'+':'')+el.value;
   clearTimeout(lensTimer);
   lensTimer=setTimeout(()=>{
    if(typeof base==='undefined'||!base)return;
    ensureBackup();
    base=computeLensFix(origBaseBackup);
    if(typeof draw==='function')draw(true);
   },45);
  });
 });
 $('tk-lens-apply')?.addEventListener('click',()=>{
  if(!origBaseBackup&&typeof base!=='undefined'&&base){ensureBackup();base=computeLensFix(origBaseBackup)}
  const finalId=base;
  base=origBaseBackup;origBaseBackup=null;
  commitBaseImageData(finalId,'Lens & CA Correction');
  dlg.close();
 });
 $('tk-lens-reset')?.addEventListener('click',()=>{
  cancelPreviews();
  ['tk-lens-dist','tk-lens-car','tk-lens-cab','tk-lens-vig'].forEach(id=>{
   const el=$(id);if(el){el.value=0;const o=el.nextElementSibling;if(o&&o.tagName==='OUTPUT')o.textContent='0'}
  });
 });

 // ============================================================
 // 3. FREQUENCY SEPARATION PRO RETOUCH
 // ============================================================
 function boxBlurImageData(src,rad){
  const w=src.width,h=src.height;
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const g=cv.getContext('2d');
  const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;
  tmp.getContext('2d').putImageData(src,0,0);
  g.filter=`blur(${Math.max(1,rad)}px)`;
  g.drawImage(tmp,0,0);
  g.filter='none';
  return g.getImageData(0,0,w,h);
 }
 function computeFreqSep(src){
  const rad=+$('tk-fs-rad')?.value||6;
  const smooth=(+$('tk-fs-smooth')?.value||45)/100;
  const detail=(+$('tk-fs-detail')?.value||115)/100;
  const low=boxBlurImageData(src,rad);
  const low2=smooth>0?boxBlurImageData(low,Math.max(1,Math.round(rad*1.4))):low;
  const out=new ImageData(src.width,src.height);
  const s=src.data,l1=low.data,l2=low2.data,d=out.data;
  for(let i=0;i<s.length;i+=4){
   for(let c=0;c<3;c++){
    const high=s[i+c]-l1[i+c]; // fine texture band
    const base=l1[i+c]*(1-smooth)+l2[i+c]*smooth; // smoothed color/tone band
    d[i+c]=Math.max(0,Math.min(255,Math.round(base+high*detail)));
   }
   d[i+3]=s[i+3];
  }
  return out;
 }
 let fsTimer=0;
 ['tk-fs-rad','tk-fs-smooth','tk-fs-detail'].forEach(id=>{
  const el=$(id);if(!el)return;
  el.addEventListener('input',()=>{
   const o=el.nextElementSibling;
   if(o&&o.tagName==='OUTPUT')o.textContent=id==='tk-fs-rad'?el.value+' px':el.value+'%';
   clearTimeout(fsTimer);
   fsTimer=setTimeout(()=>{
    if(typeof base==='undefined'||!base)return;
    ensureBackup();
    base=computeFreqSep(origBaseBackup);
    if(typeof draw==='function')draw(true);
   },50);
  });
 });
 $('tk-fs-apply')?.addEventListener('click',()=>{
  if(!origBaseBackup&&typeof base!=='undefined'&&base){ensureBackup();base=computeFreqSep(origBaseBackup)}
  const finalId=base;
  base=origBaseBackup;origBaseBackup=null;
  commitBaseImageData(finalId,'Frequency Separation Retouch');
  dlg.close();
 });
 $('tk-fs-split')?.addEventListener('click',()=>{
  cancelPreviews();
  if(typeof base==='undefined'||!base)return;
  const rad=+$('tk-fs-rad')?.value||6;
  const low=boxBlurImageData(base,rad);
  const w=base.width,h=base.height;
  const high=new ImageData(w,h);
  const s=base.data,l=low.data,hd=high.data;
  for(let i=0;i<s.length;i+=4){
   hd[i]=Math.max(0,Math.min(255,128+(s[i]-l[i])*0.5));
   hd[i+1]=Math.max(0,Math.min(255,128+(s[i+1]-l[i+1])*0.5));
   hd[i+2]=Math.max(0,Math.min(255,128+(s[i+2]-l[i+2])*0.5));
   hd[i+3]=s[i+3];
  }
  if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
  const mkLayer=(id,name,bm)=>{
   const cv=document.createElement('canvas');cv.width=w;cv.height=h;
   cv.getContext('2d').putImageData(id,0,0);
   const layer={
    cv,d:id,o:null,lk:false,sh:null,ol:null,
    x:W/2,y:H/2,s:1,r:0,op:1,bm,fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,name
   };
   layers.push(layer);active=layer;
  };
  mkLayer(low,'Low Freq (Color)','source-over');
  mkLayer(high,'High Freq (Texture)','hard-light');
  if(typeof refreshLayers==='function')refreshLayers();
  if(typeof draw==='function')draw(true);
  toast('Created Low and High Frequency layers');
  dlg.close();
 });

 // ============================================================
 // 4. BROADCAST CINEMA SCOPES & LIVE PIXEL LOUPE
 // ============================================================
 function renderScopes(){
  const src=getCompositeCanvas();
  if(!src)return;
  const scW=240,scH=Math.max(60,Math.round(src.height*(240/src.width)));
  const tmp=document.createElement('canvas');tmp.width=scW;tmp.height=scH;
  const tg=tmp.getContext('2d');tg.drawImage(src,0,0,scW,scH);
  const data=tg.getImageData(0,0,scW,scH).data;

  // A) RGB Parade
  const pc=$('tk-scope-parade');
  if(pc){
   const g=pc.getContext('2d');const W=pc.width,H=pc.height;
   g.fillStyle='#0d0e11';g.fillRect(0,0,W,H);
   g.strokeStyle='rgba(255,255,255,.08)';
   for(let i=1;i<4;i++){g.beginPath();g.moveTo(0,H*i/4);g.lineTo(W,H*i/4);g.stroke()}
   const cw=W/3;
   const cols=['rgba(255,75,75,0.22)','rgba(75,235,115,0.22)','rgba(85,155,255,0.26)'];
   for(let c=0;c<3;c++){
    g.fillStyle=cols[c];
    for(let x=0;x<scW;x+=2){
     const dx=Math.floor(c*cw+(x/scW)*cw);
     for(let y=0;y<scH;y+=2){
      const v=data[(y*scW+x)*4+c];
      const dy=H-1-Math.round((v/255)*(H-2));
      g.fillRect(dx,dy,1.5,1.5);
     }
    }
   }
  }

  // B) Luma Waveform
  const wc=$('tk-scope-wave');
  if(wc){
   const g=wc.getContext('2d');const W=wc.width,H=wc.height;
   g.fillStyle='#0d0e11';g.fillRect(0,0,W,H);
   g.strokeStyle='rgba(255,255,255,.08)';
   for(let i=1;i<4;i++){g.beginPath();g.moveTo(0,H*i/4);g.lineTo(W,H*i/4);g.stroke()}
   g.fillStyle='rgba(215,235,255,0.24)';
   for(let x=0;x<scW;x++){
    const dx=Math.floor((x/scW)*W);
    for(let y=0;y<scH;y+=2){
     const i=(y*scW+x)*4;
     const luma=0.2126*data[i]+0.7152*data[i+1]+0.0722*data[i+2];
     const dy=H-1-Math.round((luma/255)*(H-2));
     g.fillRect(dx,dy,1.5,1.5);
    }
   }
  }

  // C) Vectorscope with Skin-Tone I-Line
  const vc=$('tk-scope-vec');
  if(vc){
   const g=vc.getContext('2d');const W=vc.width,H=vc.height,cx=W/2,cy=H/2,rad=Math.min(cx,cy)-8;
   g.fillStyle='#0d0e11';g.fillRect(0,0,W,H);
   g.strokeStyle='rgba(255,255,255,.12)';
   g.beginPath();g.arc(cx,cy,rad,0,Math.PI*2);g.stroke();
   g.beginPath();g.arc(cx,cy,rad*0.5,0,Math.PI*2);g.stroke();
   // Skin-tone indicator line (~123° in YCbCr vectorscope)
   const skinAng=-123*Math.PI/180;
   g.strokeStyle='rgba(255,180,130,0.45)';
   g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(skinAng)*rad,cy+Math.sin(skinAng)*rad);g.stroke();
   for(let i=0;i<data.length;i+=8){
    const r=data[i]/255,gr=data[i+1]/255,b=data[i+2]/255;
    const cb=-0.1687*r-0.3313*gr+0.5*b;
    const cr=0.5*r-0.4187*gr-0.0813*b;
    const px=cx+cb*rad*1.85, py=cy-cr*rad*1.85;
    g.fillStyle=`rgba(${data[i]},${data[i+1]},${data[i+2]},0.38)`;
    g.fillRect(px,py,1.5,1.5);
   }
  }
 }
 $('tk-scopes-refresh')?.addEventListener('click',renderScopes);

 // Floating Live Pixel Loupe HUD on main canvas
 let loupeOn=false,loupeEl=null;
 function ensureLoupeEl(){
  if(loupeEl)return loupeEl;
  loupeEl=document.createElement('div');
  loupeEl.id='tk-loupe-hud';
  loupeEl.style.cssText='position:fixed;bottom:74px;left:50%;transform:translateX(-50%);z-index:1200;display:flex;align-items:center;gap:10px;padding:7px 12px;border-radius:9px;background:#18191d;border:1px solid rgba(255,255,255,.14);color:#eef0f4;font:12px/1.3 ui-monospace,Consolas,monospace;pointer-events:auto;box-shadow:0 8px 24px rgba(0,0,0,.45)';
  loupeEl.innerHTML='<span id="tk-lp-sw" style="width:20px;height:20px;border-radius:5px;border:1px solid rgba(255,255,255,.25);display:inline-block"></span><span id="tk-lp-txt">Hover canvas to inspect pixels…</span><button type="button" id="tk-lp-off" style="padding:3px 8px;border-radius:6px;border:1px solid rgba(255,255,255,.16);background:#25272e;color:#fff;cursor:pointer">Done</button>';
  document.body.appendChild(loupeEl);
  $('tk-lp-off')?.addEventListener('click',()=>setLoupe(false));
  return loupeEl;
 }
 function onLoupeMove(e){
  const cv=$('c');if(!cv||!loupeEl)return;
  const r=cv.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
  const x=Math.max(0,Math.min(cv.width-1,Math.floor((e.clientX-r.left)*(cv.width/r.width))));
  const y=Math.max(0,Math.min(cv.height-1,Math.floor((e.clientY-r.top)*(cv.height/r.height))));
  const p=cv.getContext('2d').getImageData(x,y,1,1).data;
  const hex=rgbToHex(p[0],p[1],p[2]).toUpperCase();
  const [h,s,l]=rgbToHsl(p[0],p[1],p[2]);
  const luma=Math.round(0.2126*p[0]+0.7152*p[1]+0.0722*p[2]);
  $('tk-lp-sw').style.background=hex;
  $('tk-lp-txt').textContent=`(${x},${y})  ${hex}  RGB(${p[0]},${p[1]},${p[2]})  HSL(${Math.round(h)}°,${Math.round(s*100)}%,${Math.round(l*100)}%)  Y:${luma}`;
 }
 function setLoupe(on){
  loupeOn=!!on;
  if(loupeOn){
   ensureLoupeEl().hidden=false;
   window.addEventListener('pointermove',onLoupeMove,true);
   dlg.close();
   toast('Pixel Inspector Loupe active - hover canvas to read exact RGB/HEX/HSL.');
  }else{
   if(loupeEl)loupeEl.hidden=true;
   window.removeEventListener('pointermove',onLoupeMove,true);
  }
 }
 $('tk-loupe-btn')?.addEventListener('click',()=>setLoupe(!loupeOn));

 // ============================================================
 // 5. SEAMLESS CAROUSEL & WALL POSTER TILER
 // ============================================================
 function getTileGrid(){
  const mode=$('tk-tile-mode')?.value||'carousel-3';
  if(mode==='carousel-2')return {cols:2,rows:1,cropMarks:false,label:'Carousel 2-Slide'};
  if(mode==='carousel-3')return {cols:3,rows:1,cropMarks:false,label:'Carousel 3-Slide'};
  if(mode==='carousel-4')return {cols:4,rows:1,cropMarks:false,label:'Carousel 4-Slide'};
  if(mode==='carousel-5')return {cols:5,rows:1,cropMarks:false,label:'Carousel 5-Slide'};
  if(mode==='poster-2x2')return {cols:2,rows:2,cropMarks:true,label:'Poster 2x2'};
  return {cols:3,rows:3,cropMarks:true,label:'Poster 3x3'};
 }
 function renderTilerPreview(){
  const pv=$('tk-tile-prev'),src=getCompositeCanvas();
  if(!pv||!src)return;
  const g=pv.getContext('2d');
  const W=pv.width,H=pv.height;
  g.fillStyle='#111216';g.fillRect(0,0,W,H);
  const sc=Math.min((W-16)/src.width,(H-16)/src.height);
  const dw=src.width*sc,dh=src.height*sc,ox=(W-dw)/2,oy=(H-dh)/2;
  g.drawImage(src,ox,oy,dw,dh);
  const {cols,rows}=getTileGrid();
  g.strokeStyle='#60a5fa';g.lineWidth=1.5;g.setLineDash([5,4]);
  for(let c=1;c<cols;c++){g.beginPath();g.moveTo(ox+dw*c/cols,oy);g.lineTo(ox+dw*c/cols,oy+dh);g.stroke()}
  for(let r=1;r<rows;r++){g.beginPath();g.moveTo(ox,oy+dh*r/rows);g.lineTo(ox+dw,oy+dh*r/rows);g.stroke()}
  g.setLineDash([]);
  g.fillStyle='rgba(17,18,22,0.75)';g.font='600 11px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  let idx=1;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   const cx=ox+dw*(c+0.5)/cols,cy=oy+dh*(r+0.5)/rows;
   g.fillStyle='rgba(17,18,22,0.75)';g.fillRect(cx-12,cy-10,24,20);
   g.fillStyle='#ffffff';g.fillText(String(idx++),cx,cy);
  }
 }
 $('tk-tile-mode')?.addEventListener('change',renderTilerPreview);
 $('tk-tile-export')?.addEventListener('click',()=>{
  const src=getCompositeCanvas();if(!src)return;
  const {cols,rows,cropMarks}=getTileGrid();
  const addMarks=$('tk-tile-marks')?.checked&&cropMarks;
  const tw=Math.floor(src.width/cols),th=Math.floor(src.height/rows);
  const pad=addMarks?28:0;
  let n=1;
  for(let r=0;r<rows;r++){
   for(let c=0;c<cols;c++){
    const tile=document.createElement('canvas');
    tile.width=tw+pad*2;tile.height=th+pad*2;
    const g=tile.getContext('2d');
    if(addMarks){g.fillStyle='#ffffff';g.fillRect(0,0,tile.width,tile.height)}
    g.drawImage(src,c*tw,r*th,tw,th,pad,pad,tw,th);
    if(addMarks){
     g.strokeStyle='#111';g.lineWidth=1.5;
     const m=14;
     [[pad,pad,-1,-1],[pad+tw,pad,1,-1],[pad,pad+th,-1,1],[pad+tw,pad+th,1,1]].forEach(([x,y,dx,dy])=>{
      g.beginPath();g.moveTo(x+dx*4,y);g.lineTo(x+dx*(4+m),y);g.moveTo(x,y+dy*4);g.lineTo(x,y+dy*(4+m));g.stroke();
     });
     g.fillStyle='#444';g.font='11px ui-monospace,monospace';
     g.fillText(`Tile R${r+1}C${c+1} (#${n})`,pad,tile.height-8);
    }
    const a=document.createElement('a');
    a.download=`totone-tile-${n}-r${r+1}c${c+1}.png`;
    a.href=tile.toDataURL('image/png');
    a.click();
    n++;
   }
  }
  toast(`Exported ${cols*rows} seamless tiles!`);
 });

 // ============================================================
 // 6. IMAGE DIFF & PSNR INSPECTOR
 // ============================================================
 let diffImgB=null;
 $('tk-diff-load')?.addEventListener('click',()=>$('tk-diff-file')?.click());
 $('tk-diff-file')?.addEventListener('change',e=>{
  const f=e.target.files?.[0];if(!f)return;
  const img=new Image();
  img.onload=()=>{diffImgB=img;renderDiffPreview();URL.revokeObjectURL(img.src)};
  img.src=URL.createObjectURL(f);
  e.target.value='';
 });
 function renderDiffPreview(){
  const pv=$('tk-diff-prev'),src=getCompositeCanvas();
  if(!pv||!src)return;
  const g=pv.getContext('2d');
  const W=pv.width,H=pv.height;
  g.fillStyle='#101114';g.fillRect(0,0,W,H);
  if(!diffImgB){
   g.fillStyle='#8c93a0';g.font='12px system-ui,sans-serif';g.textAlign='center';
   g.fillText('Load a 2nd image to compare against your current canvas',W/2,H/2);
   if($('tk-diff-stats'))$('tk-diff-stats').textContent='Waiting for comparison image…';
   return;
  }
  const mode=$('tk-diff-mode')?.value||'heat';
  const param=(+$('tk-diff-param')?.value||50)/100;
  const aCv=document.createElement('canvas');aCv.width=W;aCv.height=H;
  const bCv=document.createElement('canvas');bCv.width=W;bCv.height=H;
  aCv.getContext('2d').drawImage(src,0,0,W,H);
  bCv.getContext('2d').drawImage(diffImgB,0,0,W,H);
  const ad=aCv.getContext('2d').getImageData(0,0,W,H).data;
  const bd=bCv.getContext('2d').getImageData(0,0,W,H).data;

  // Compute MSE, PSNR & % changed pixels
  let mse=0,changed=0;
  const total=W*H;
  for(let i=0;i<ad.length;i+=4){
   const dr=ad[i]-bd[i],dg=ad[i+1]-bd[i+1],db=ad[i+2]-bd[i+2];
   const e2=(dr*dr+dg*dg+db*db)/3;
   mse+=e2;
   if(Math.abs(dr)+Math.abs(dg)+Math.abs(db)>12)changed++;
  }
  mse/=total;
  const psnr=mse<0.0001?'∞ (Identical)':(10*Math.log10((255*255)/mse)).toFixed(2)+' dB';
  if($('tk-diff-stats'))$('tk-diff-stats').textContent=`PSNR: ${psnr} · Changed pixels: ${(changed/total*100).toFixed(1)}%`;

  if(mode==='split'){
   const cut=Math.round(W*param);
   g.drawImage(aCv,0,0);
   g.drawImage(bCv,cut,0,W-cut,H,cut,0,W-cut,H);
   g.strokeStyle='#ffffff';g.lineWidth=2;g.beginPath();g.moveTo(cut,0);g.lineTo(cut,H);g.stroke();
  }else if(mode==='onion'){
   g.drawImage(aCv,0,0);
   g.globalAlpha=param;g.drawImage(bCv,0,0);g.globalAlpha=1;
  }else{
   const gain=1+param*8;
   const out=g.createImageData(W,H);
   const od=out.data;
   for(let i=0;i<ad.length;i+=4){
    const diff=Math.min(255,((Math.abs(ad[i]-bd[i])+Math.abs(ad[i+1]-bd[i+1])+Math.abs(ad[i+2]-bd[i+2]))/3)*gain);
    // Thermal heatmap: dark / blue / magenta / red / yellow
    od[i]=Math.min(255,diff*1.9);
    od[i+1]=Math.max(0,Math.min(255,(diff-110)*1.8));
    od[i+2]=Math.max(0,Math.min(255,220-Math.abs(diff-80)*2.5));
    od[i+3]=255;
   }
   g.putImageData(out,0,0);
  }
 }
 $('tk-diff-mode')?.addEventListener('change',renderDiffPreview);
 $('tk-diff-param')?.addEventListener('input',renderDiffPreview);

 // ============================================================
 // 7. OPEN-SOURCE CLAHE ADAPTIVE CONTRAST & DEHAZE
 // ============================================================
 function computeCLAHE(src,clipLimit,mix){
  const w=src.width,h=src.height,s=src.data;
  const out=new ImageData(new Uint8ClampedArray(s),w,h);
  const d=out.data;
  const gx=6,gy=6,tw=w/gx,th=h/gy;
  // Build clipped CDF per tile
  const cdfs=[];
  for(let ty=0;ty<gy;ty++){
   for(let tx=0;tx<gx;tx++){
    const hist=new Uint32Array(256);
    const x0=Math.floor(tx*tw),x1=Math.min(w,Math.ceil((tx+1)*tw));
    const y0=Math.floor(ty*th),y1=Math.min(h,Math.ceil((ty+1)*th));
    let count=0;
    for(let y=y0;y<y1;y++){
     for(let x=x0;x<x1;x++){
      const i=(y*w+x)*4;
      const lum=Math.round(0.2126*s[i]+0.7152*s[i+1]+0.0722*s[i+2]);
      hist[lum]++;count++;
     }
    }
    const maxBin=Math.max(1,Math.round((count/256)*clipLimit));
    let excess=0;
    for(let k=0;k<256;k++){if(hist[k]>maxBin){excess+=hist[k]-maxBin;hist[k]=maxBin}}
    const add=Math.floor(excess/256);
    for(let k=0;k<256;k++)hist[k]+=add;
    const cdf=new Float32Array(256);
    let acc=0;
    for(let k=0;k<256;k++){acc+=hist[k];cdf[k]=(acc/Math.max(1,count))*255}
    cdfs.push(cdf);
   }
  }
  for(let y=0;y<h;y++){
   const fy=Math.max(0,Math.min(gy-1.001,(y/th)-0.5));
   const ty0=Math.floor(fy),ty1=Math.min(gy-1,ty0+1),wy=fy-ty0;
   for(let x=0;x<w;x++){
    const fx=Math.max(0,Math.min(gx-1.001,(x/tw)-0.5));
    const tx0=Math.floor(fx),tx1=Math.min(gx-1,tx0+1),wx=fx-tx0;
    const i=(y*w+x)*4;
    const lum=Math.round(0.2126*s[i]+0.7152*s[i+1]+0.0722*s[i+2]);
    const v00=cdfs[ty0*gx+tx0][lum],v10=cdfs[ty0*gx+tx1][lum];
    const v01=cdfs[ty1*gx+tx0][lum],v11=cdfs[ty1*gx+tx1][lum];
    const eq=(v00*(1-wx)+v10*wx)*(1-wy)+(v01*(1-wx)+v11*wx)*wy;
    const ratio=lum>2?eq/lum:1;
    const scale=1+(Math.max(0.3,Math.min(2.6,ratio))-1)*mix;
    d[i]=Math.max(0,Math.min(255,Math.round(s[i]*scale)));
    d[i+1]=Math.max(0,Math.min(255,Math.round(s[i+1]*scale)));
    d[i+2]=Math.max(0,Math.min(255,Math.round(s[i+2]*scale)));
   }
  }
  return out;
 }
 $('tk-clahe-clip')?.addEventListener('input',e=>{const o=e.target.nextElementSibling;if(o)o.textContent=e.target.value});
 $('tk-clahe-mix')?.addEventListener('input',e=>{const o=e.target.nextElementSibling;if(o)o.textContent=e.target.value+'%'});
 $('tk-clahe-apply')?.addEventListener('click',()=>{
  if(typeof base==='undefined'||!base)return;
  const clip=parseFloat($('tk-clahe-clip')?.value)||2.5;
  const mix=(+$('tk-clahe-mix')?.value||75)/100;
  commitBaseImageData(computeCLAHE(base,clip,mix),'CLAHE Adaptive Dehaze');
  dlg.close();
 });

 // ============================================================
 // 8. OPEN-SOURCE KUWAHARA OIL PAINT & SOBEL BLUEPRINT ART
 // ============================================================
 function computeKuwahara(src,rad){
  const w=src.width,h=src.height,s=src.data,out=new ImageData(w,h),d=out.data;
  const r=Math.max(1,Math.min(5,rad|0));
  for(let y=0;y<h;y++){
   for(let x=0;x<w;x++){
    let bestVar=1e18,br=0,bg=0,bb=0;
    const quads=[[-r,0,-r,0],[0,r,-r,0],[-r,0,0,r],[0,r,0,r]];
    for(let q=0;q<4;q++){
     const [x0,x1,y0,y1]=quads[q];
     let sr=0,sg=0,sb=0,sl=0,sl2=0,cnt=0;
     for(let dy=y0;dy<=y1;dy++){
      const yy=Math.max(0,Math.min(h-1,y+dy));
      for(let dx=x0;dx<=x1;dx++){
       const xx=Math.max(0,Math.min(w-1,x+dx));
       const idx=(yy*w+xx)*4;
       const cr=s[idx],cg=s[idx+1],cb=s[idx+2];
       const lum=0.299*cr+0.587*cg+0.114*cb;
       sr+=cr;sg+=cg;sb+=cb;sl+=lum;sl2+=lum*lum;cnt++;
      }
     }
     const meanL=sl/cnt,v=(sl2/cnt)-meanL*meanL;
     if(v<bestVar){bestVar=v;br=sr/cnt;bg=sg/cnt;bb=sb/cnt}
    }
    const o=(y*w+x)*4;
    d[o]=br;d[o+1]=bg;d[o+2]=bb;d[o+3]=s[o+3];
   }
  }
  return out;
 }
 function computeSobelBlueprint(src,style){
  const w=src.width,h=src.height,s=src.data,out=new ImageData(w,h),d=out.data;
  const lum=new Float32Array(w*h);
  for(let i=0;i<w*h;i++)lum[i]=0.299*s[i*4]+0.587*s[i*4+1]+0.114*s[i*4+2];
  for(let y=1;y<h-1;y++){
   for(let x=1;x<w-1;x++){
    const gx=-lum[(y-1)*w+x-1]-2*lum[y*w+x-1]-lum[(y+1)*w+x-1]+lum[(y-1)*w+x+1]+2*lum[y*w+x+1]+lum[(y+1)*w+x+1];
    const gy=-lum[(y-1)*w+x-1]-2*lum[(y-1)*w+x]-lum[(y-1)*w+x+1]+lum[(y+1)*w+x-1]+2*lum[(y+1)*w+x]+lum[(y+1)*w+x+1];
    const mag=Math.min(255,Math.hypot(gx,gy)*0.9);
    const o=(y*w+x)*4;
    if(style==='blueprint'){
     d[o]=Math.min(255,14+mag*0.88);d[o+1]=Math.min(255,46+mag*0.86);d[o+2]=Math.min(255,112+mag*0.6);d[o+3]=255;
    }else{
     const inv=255-mag;d[o]=inv;d[o+1]=inv;d[o+2]=inv;d[o+3]=255;
    }
   }
  }
  return out;
 }
 $('tk-kuw-rad')?.addEventListener('input',e=>{const o=e.target.nextElementSibling;if(o)o.textContent=e.target.value+' px'});
 $('tk-kuw-apply')?.addEventListener('click',()=>{
  if(typeof base==='undefined'||!base)return;
  const mode=$('tk-kuw-mode')?.value||'kuwahara';
  const rad=+$('tk-kuw-rad')?.value||3;
  const res=mode==='kuwahara'?computeKuwahara(base,rad):computeSobelBlueprint(base,mode);
  commitBaseImageData(res,mode==='kuwahara'?'Kuwahara Oil Paint':'Sobel Edge Art');
  dlg.close();
 });
})();
