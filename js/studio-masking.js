/* Totone v8.0.0 - Dedicated Pro Masking Studio (Radial Gradient, Linear Gradient, Luminance Range, Color Range, Live Red Ruby Overlay, Local Masked Grading & Layer Mask Export) */
(function(){
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const clamp8=v=>v<0?0:v>255?255:v|0;

let maskType='radial'; // radial | linear | luma | color
let maskOverlayOn=true;
let maskGradeSrc=null;
let maskGradeActive=false;
let maskDrag=false;

// Clear non-destructive grade snapshot on new photo or reset look
$('file')?.addEventListener('change',()=>{maskGradeSrc=null;maskGradeActive=false});
$('rlook')?.addEventListener('click',()=>{maskGradeSrc=null;maskGradeActive=false});

/* Build a Float32Array (0..1 per pixel) for the active mask type */
function computeMaskAlpha(srcData,w,h){
 const out=new Float32Array(w*h);
 const inv=!!$('msk-inv')?.checked;
 const feath=clamp(+$('msk-feath')?.value||45,1,100)/100;

 if(maskType==='radial'){
  const cx=(+$('msk-cx')?.value||50)/100*w;
  const cy=(+$('msk-cy')?.value||50)/100*h;
  const rx=Math.max(8,(+$('msk-rx')?.value||35)/100*w);
  const ry=Math.max(8,(+$('msk-ry')?.value||35)/100*h);
  const inner=Math.max(0,1-feath);
  for(let y=0;y<h;y++){
   const dy=(y-cy)/ry,dy2=dy*dy;
   for(let x=0;x<w;x++){
    const dx=(x-cx)/rx;
    const d=Math.sqrt(dx*dx+dy2);
    let a=d<=inner?1:d>=1?0:1-(d-inner)/Math.max(0.001,1-inner);
    a=a*a*(3-2*a); // smoothstep
    out[y*w+x]=inv?1-a:a;
   }
  }
 }else if(maskType==='linear'){
  const ang=(+$('msk-ang')?.value||0)*Math.PI/180;
  const pos=((+$('msk-pos')?.value||50)-50)/100;
  const dx=Math.sin(ang),dy=-Math.cos(ang);
  const span=Math.max(0.04,feath*0.9);
  for(let y=0;y<h;y++){
   const ny=(y/h)-0.5;
   for(let x=0;x<w;x++){
    const nx=(x/w)-0.5;
    const proj=nx*dx+ny*dy-pos;
    const t=clamp((proj+span/2)/span,0,1);
    const a=t*t*(3-2*t);
    out[y*w+x]=inv?1-a:a;
   }
  }
 }else if(maskType==='luma'){
  const lo=clamp(+$('msk-llo')?.value||0,0,255);
  const hi=clamp(+$('msk-lhi')?.value||120,0,255);
  const soft=Math.max(4,feath*85);
  for(let i=0;i<w*h;i++){
   const j=i*4;
   const lum=0.299*srcData[j]+0.587*srcData[j+1]+0.114*srcData[j+2];
   let a=1;
   if(lum<lo)a=clamp(1-(lo-lum)/soft,0,1);
   else if(lum>hi)a=clamp(1-(lum-hi)/soft,0,1);
   a=a*a*(3-2*a);
   out[i]=inv?1-a:a;
  }
 }else if(maskType==='color'){
  const hex=$('msk-col')?.value||'#3b82f6';
  const m=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  const tr=m?parseInt(m[1],16):59,tg=m?parseInt(m[2],16):130,tb=m?parseInt(m[3],16):246;
  const tol=Math.max(8,clamp(+$('msk-tol')?.value||42,5,160)*1.8);
  const soft=Math.max(6,feath*90);
  for(let i=0;i<w*h;i++){
   const j=i*4;
   const dist=Math.hypot(srcData[j]-tr,srcData[j+1]-tg,srcData[j+2]-tb);
   let a=dist<=tol?1:dist>=tol+soft?0:1-(dist-tol)/soft;
   a=a*a*(3-2*a);
   out[i]=inv?1-a:a;
  }
 }
 return out;
}

/* Draw classic Lightroom/Photoshop translucent ruby red mask overlay on #stage-guides */
function drawMaskRubyOverlay(){
 const gcv=$('stage-guides');
 if(!gcv||!base||tab!=='masking'||!maskOverlayOn){
  if(gcv&&tab==='masking'&&!maskOverlayOn)gcv.style.display='none';
  return;
 }
 const cr=c.getBoundingClientRect();
 if(!cr.width||!cr.height)return;
 const sw=Math.min(320,Math.round(cr.width)),sh=Math.max(1,Math.round(sw*(H/W)));
 const srcCv=bc(sw,sh),sg=srcCv.getContext('2d',{willReadFrequently:true});
 sg.drawImage(c,0,0,sw,sh);
 const sd=sg.getImageData(0,0,sw,sh).data;
 const alpha=computeMaskAlpha(sd,sw,sh);
 const ovIm=sg.createImageData(sw,sh),od=ovIm.data;
 for(let i=0;i<sw*sh;i++){
  const a=alpha[i];if(a<0.01)continue;
  const j=i*4;
  od[j]=239;od[j+1]=48;od[j+2]=64;od[j+3]=Math.round(a*118);
 }
 sg.putImageData(ovIm,0,0);

 gcv.width=Math.round(cr.width);gcv.height=Math.round(cr.height);
 gcv.style.left=cr.left+'px';gcv.style.top=cr.top+'px';
 gcv.style.width=cr.width+'px';gcv.style.height=cr.height+'px';
 gcv.style.display='block';
 const g=gcv.getContext('2d');
 g.clearRect(0,0,gcv.width,gcv.height);
 g.drawImage(srcCv,0,0,gcv.width,gcv.height);

 // Draw crisp Lightroom-style handles for Radial & Linear masks
 if(maskType==='radial'){
  const cx=(+$('msk-cx')?.value||50)/100*gcv.width;
  const cy=(+$('msk-cy')?.value||50)/100*gcv.height;
  const rx=(+$('msk-rx')?.value||35)/100*gcv.width;
  const ry=(+$('msk-ry')?.value||35)/100*gcv.height;
  g.strokeStyle='rgba(255,255,255,0.85)';g.lineWidth=1.5;g.setLineDash([4,4]);
  g.beginPath();g.ellipse(cx,cy,Math.max(4,rx),Math.max(4,ry),0,0,Math.PI*2);g.stroke();
  g.setLineDash([]);
  g.fillStyle='#ffffff';g.strokeStyle='#141416';g.lineWidth=1.5;
  g.beginPath();g.arc(cx,cy,5,0,Math.PI*2);g.fill();g.stroke();
 }else if(maskType==='linear'){
  const ang=(+$('msk-ang')?.value||0)*Math.PI/180;
  const pos=((+$('msk-pos')?.value||50)-50)/100;
  const feath=clamp(+$('msk-feath')?.value||45,1,100)/100;
  const dx=Math.sin(ang),dy=-Math.cos(ang);
  const mx=gcv.width*(0.5+dx*pos),my=gcv.height*(0.5+dy*pos);
  const halfSpan=feath*0.45*Math.min(gcv.width,gcv.height);
  const x0=mx-dx*halfSpan,y0=my-dy*halfSpan,x1=mx+dx*halfSpan,y1=my+dy*halfSpan;
  g.strokeStyle='rgba(255,255,255,0.85)';g.lineWidth=1.5;
  g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
  g.fillStyle='#ffffff';g.strokeStyle='#141416';g.lineWidth=1.5;
  [[x0,y0,4],[mx,my,5.5],[x1,y1,4]].forEach(([px,py,rr])=>{g.beginPath();g.arc(px,py,rr,0,Math.PI*2);g.fill();g.stroke()});
 }
}

/* Apply Local Masked Grade (Exposure, Contrast, Warmth, Saturation, Blur, Tint) ONLY inside the mask! */
function applyMaskedLocalGrade(commit=false){
 if(!base){showToast('Open an image first',1400);return}
 const exp=+( $('msk-exp')?.value||0);
 const con=+( $('msk-con')?.value||0);
 const sat=+( $('msk-sat')?.value||0);
 const warm=+( $('msk-warm')?.value||0);
 const blur=+( $('msk-blur')?.value||0);
 const tintAmt=(+( $('msk-tint-amt')?.value||0))/100;
 const tintHex=$('msk-tint-col')?.value||'#3b82f6';
 const tm=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(tintHex);
 const tr=tm?parseInt(tm[1],16):59,tg=tm?parseInt(tm[2],16):130,tb=tm?parseInt(tm[3],16):246;

 if(!maskGradeSrc){
  pushU(mkSnap('base'));
  maskGradeSrc=new ImageData(new Uint8ClampedArray(base.data),W,H);
 }
 maskGradeActive=true;
 const src=maskGradeSrc.data;
 const alpha=computeMaskAlpha(src,W,H);

 // Optional blurred copy for masked depth/soften blur
 let blurData=null;
 if(blur>0){
  const bcv=bc(W,H),bg=bcv.getContext('2d',{willReadFrequently:true});
  const scv=bc(W,H);scv.getContext('2d').putImageData(maskGradeSrc,0,0);
  bg.filter=`blur(${blur}px)`;bg.drawImage(scv,0,0);
  blurData=bg.getImageData(0,0,W,H).data;
 }

 const out=base.data;
 const expMul=Math.pow(2,exp*0.65);
 const conMul=1+(con/100)*0.85;
 const satMul=1+(sat/100);

 for(let i=0;i<W*H;i++){
  const a=alpha[i],j=i*4;
  const r0=src[j],g0=src[j+1],b0=src[j+2];
  if(a<0.002){out[j]=r0;out[j+1]=g0;out[j+2]=b0;continue}
  let r=blurData?blurData[j]:r0;
  let g=blurData?blurData[j+1]:g0;
  let b=blurData?blurData[j+2]:b0;
  r*=expMul;g*=expMul;b*=expMul;
  r=(r-128)*conMul+128;g=(g-128)*conMul+128;b=(b-128)*conMul+128;
  const lum=0.299*r+0.587*g+0.114*b;
  r=lum+(r-lum)*satMul;g=lum+(g-lum)*satMul;b=lum+(b-lum)*satMul;
  if(warm){r+=warm*0.65;b-=warm*0.65}
  if(tintAmt>0){r=r*(1-tintAmt)+tr*tintAmt;g=g*(1-tintAmt)+tg*tintAmt;b=b*(1-tintAmt)+tb*tintAmt}
  out[j]=clamp8(r0+(r-r0)*a);
  out[j+1]=clamp8(g0+(g-g0)*a);
  out[j+2]=clamp8(b0+(b-b0)*a);
 }
 outIm=null;fcache=null;cdirty=true;draw();
 if(commit){
  orig.data.set(base.data);
  maskGradeSrc=null;maskGradeActive=false;
  ['msk-exp','msk-con','msk-sat','msk-warm','msk-blur','msk-tint-amt'].forEach(id=>{const el=$(id);if(el)el.value='0'});
  if(typeof syncAutoOutputs==='function')syncAutoOutputs();
  showToast('Committed local masked adjustment!',1600);
 }
}

/* Export Current Mask directly as a Layer Mask on Active Layer (or Base Photo) */
function applyAsLayerMask(){
 if(!base){showToast('Open an image first',1400);return}
 if(!active){
  pushU(mkSnap('all'));
  const cv=bc(W,H),d=new ImageData(new Uint8ClampedArray(base.data),W,H);
  cv.getContext('2d').putImageData(d,0,0);
  active={name:'Masked Photo',cv,d,x:W/2,y:H/2,s:1,r:0,op:1,bm:'source-over',vis:true,fl:false,lk:false,ct:0,cb:0,cl:0,cr:0};
  layers.unshift(active);base.data.fill(0);
 }
 const lw=active.cv.width,lh=active.cv.height;
 const alpha=computeMaskAlpha(active.d.data,lw,lh);
 const mcv=bc(lw,lh),mg=mcv.getContext('2d');
 const mim=mg.createImageData(lw,lh),md=mim.data;
 for(let i=0;i<lw*lh;i++){
  const j=i*4;md[j]=255;md[j+1]=255;md[j+2]=255;md[j+3]=Math.round(alpha[i]*255);
 }
 mg.putImageData(mim,0,0);
 if(typeof replaceMask==='function')replaceMask(mcv);
 else{active.mask=mcv;active.maskEnabled=true;refreshLayers();draw()}
 maskOverlayOn=false;
 if($('msk-overlay-on'))$('msk-overlay-on').checked=false;
 drawMaskRubyOverlay();
 showToast(`Applied ${maskType} gradient as Layer Mask!`,1700);
}

/* Cut out masked region into a brand new layer */
function liftMaskedLayer(){
 if(!base){showToast('Open an image first',1400);return}
 const alpha=computeMaskAlpha(base.data,W,H);
 const cv=bc(W,H),g=cv.getContext('2d');
 const im=new ImageData(new Uint8ClampedArray(base.data),W,H),d=im.data;
 for(let i=0;i<W*H;i++)d[i*4+3]=Math.round(d[i*4+3]*alpha[i]);
 g.putImageData(im,0,0);
 pushU(mkSnap('p'));
 const l={cv,d:im,o:null,lk:false,sh:null,ol:null,x:W/2,y:H/2,s:1,r:0,op:1,bm:'source-over',fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,name:`Masked (${maskType})`};
 layers.push(l);active=l;refreshLayers();draw();
 showToast('Created new layer from masked area!',1600);
}

/* Interactive Drag on Canvas for BOTH Radial (move center / Shift+drag resize) & Linear (drag start end gradient vector!) */
let maskLinStart=null;
c.addEventListener('pointerdown',e=>{
 if(tab!=='masking'||(maskType!=='radial'&&maskType!=='linear')||!base||e.button!==0||spaceDown)return;
 maskDrag=true;c.setPointerCapture(e.pointerId);
 const cr=c.getBoundingClientRect();
 const px=clamp(((e.clientX-cr.left)/cr.width)*100,0,100);
 const py=clamp(((e.clientY-cr.top)/cr.height)*100,0,100);
 if(maskType==='radial'){
  if(!e.shiftKey){
   if($('msk-cx'))$('msk-cx').value=Math.round(px);
   if($('msk-cy'))$('msk-cy').value=Math.round(py);
  }
 }else{
  maskLinStart=[px,py];
 }
 drawMaskRubyOverlay();
 if(maskGradeActive)applyMaskedLocalGrade(false);
},true);
c.addEventListener('pointermove',e=>{
 if(!maskDrag||tab!=='masking')return;
 const cr=c.getBoundingClientRect();
 const px=clamp(((e.clientX-cr.left)/cr.width)*100,0,100);
 const py=clamp(((e.clientY-cr.top)/cr.height)*100,0,100);
 if(maskType==='radial'){
  if(e.shiftKey){
   const cx=+$('msk-cx')?.value||50,cy=+$('msk-cy')?.value||50;
   if($('msk-rx'))$('msk-rx').value=clamp(Math.round(Math.abs(px-cx)),5,100);
   if($('msk-ry'))$('msk-ry').value=clamp(Math.round(Math.abs(py-cy)),5,100);
  }else{
   if($('msk-cx'))$('msk-cx').value=Math.round(px);
   if($('msk-cy'))$('msk-cy').value=Math.round(py);
  }
 }else if(maskType==='linear'&&maskLinStart){
  const dx=px-maskLinStart[0],dy=py-maskLinStart[1],dist=Math.hypot(dx,dy);
  if(dist>2){
   const deg=(Math.atan2(dx,-dy)*180/Math.PI+360)%360;
   const mx=(px+maskLinStart[0])/2-50,my=(py+maskLinStart[1])/2-50;
   const rad=deg*Math.PI/180;
   const proj=mx*Math.sin(rad)-my*Math.cos(rad);
   if($('msk-ang'))$('msk-ang').value=Math.round(deg);
   if($('msk-pos'))$('msk-pos').value=clamp(Math.round(50+proj),0,100);
   if($('msk-feath'))$('msk-feath').value=clamp(Math.round(dist*1.35),4,100);
  }
 }
 if(typeof syncAutoOutputs==='function')syncAutoOutputs();
 drawMaskRubyOverlay();
 if(maskGradeActive)applyMaskedLocalGrade(false);
},true);
window.addEventListener('pointerup',()=>{maskDrag=false;maskLinStart=null});

/* Wire Masking Studio UI */
function setMaskType(t){
 maskType=t;
 $('msk-type-bar')?.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.mt===t));
 ['radial','linear','luma','color'].forEach(k=>{const el=$('msk-opt-'+k);if(el)el.hidden=k!==t});
 drawMaskRubyOverlay();
 if(maskGradeActive)applyMaskedLocalGrade(false);
}
$('msk-type-bar')?.addEventListener('click',e=>{
 const b=e.target.closest('[data-mt]');if(b)setMaskType(b.dataset.mt);
});
$('msk-overlay-on')?.addEventListener('change',e=>{maskOverlayOn=!!e.target.checked;drawMaskRubyOverlay()});
['msk-cx','msk-cy','msk-rx','msk-ry','msk-ang','msk-pos','msk-llo','msk-lhi','msk-col','msk-tol','msk-feath','msk-inv'].forEach(id=>{
 $(id)?.addEventListener('input',()=>{drawMaskRubyOverlay();if(maskGradeActive)applyMaskedLocalGrade(false)});
 $(id)?.addEventListener('change',()=>{drawMaskRubyOverlay();if(maskGradeActive)applyMaskedLocalGrade(false)});
});
['msk-exp','msk-con','msk-sat','msk-warm','msk-blur','msk-tint-amt','msk-tint-col'].forEach(id=>{
 $(id)?.addEventListener('input',()=>applyMaskedLocalGrade(false));
});
$('msk-commit')?.addEventListener('click',()=>applyMaskedLocalGrade(true));
$('msk-to-layer')?.addEventListener('click',applyAsLayerMask);
$('msk-lift-layer')?.addEventListener('click',liftMaskedLayer);
$('msk-reset-grade')?.addEventListener('click',()=>{
 if(maskGradeSrc&&base){base.data.set(maskGradeSrc.data);outIm=null;fcache=null;cdirty=true;draw()}
 maskGradeSrc=null;maskGradeActive=false;
 ['msk-exp','msk-con','msk-sat','msk-warm','msk-blur','msk-tint-amt'].forEach(id=>{const el=$(id);if(el)el.value='0'});
 if(typeof syncAutoOutputs==='function')syncAutoOutputs();
 showToast('Reset masked grade',1200);
});
$('msk-ai-sub')?.addEventListener('click',()=>{
 document.querySelector('#cat-tabs button[data-cat="ai"]')?.click();
 $('rmbg-smart')?.click();
});
document.querySelectorAll('.tabs button, #cat-tabs button').forEach(b=>{
 b.addEventListener('click',()=>setTimeout(()=>{
  if(tab==='masking')drawMaskRubyOverlay();
  else{const gcv=$('stage-guides');if(gcv&&$('grid-toggle')?.getAttribute('aria-pressed')!=='true'&&window.totoneSettings?.safezone==='off')gcv.style.display='none'}
 },40));
});
})();
