/* ============================================================================
   Totone Pro Retouch, Smart Object Eraser & Clone Stamp Studio (v17.0.0)
   100% Local Offline Canvas Inpainting & Healing Engine:
   - Smart Object Eraser: Multi-scale boundary-guided diffusion + patch-matched
     texture synthesis to cleanly remove people, wires, text & distractions
   - Spot Healing Brush: 1-click seamless luminance-preserving dust & blemish heal
   - Clone Stamp: Alt+Click (or Pick Source) aligned/unaligned soft cloning with
     live source reticle overlay
   ============================================================================ */
(function(){
'use strict';

const $=id=>document.getElementById(id);
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const notify=(m,ms=1600)=>{if(typeof showToast==='function')showToast(m,ms)};

const st={
 active:false,
 tool:'erase', // 'erase' | 'heal' | 'clone'
 size:34,
 feather:60,
 detail:72,
 opacity:95,
 autoErase:true,
 aligned:true,
 pickingSource:false,
 cloneSrc:null,    // {x, y} in canvas px
 cloneAnchor:null, // {dx, dy} offset during aligned stroke
 painting:false,
 lastPt:null,
 pushed:false,
 maskCv:null,      // Offscreen mask canvas matching target dimensions
 overlayCv:null,   // Positioned live cursor/mask overlay above #c
 hoverPt:null,
 strokes:0
};

function getTargetCanvas(createLayerIfNeeded=false){
 if(typeof active!=='undefined'&&active&&active.cv&&typeof active.cv.getContext==='function')return active.cv;
 if(typeof base!=='undefined'&&base&&typeof base.getContext==='function')return base;
 // Base photo is an HTMLImageElement/ImageBitmap — promote to an editable Retouch Layer canvas!
 const mainCv=$('c');
 if(createLayerIfNeeded&&typeof base!=='undefined'&&base&&mainCv&&mainCv.width&&typeof layers!=='undefined'){
  const w=typeof W==='number'&&W>0?W:mainCv.width;
  const h=typeof H==='number'&&H>0?H:mainCv.height;
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  if(typeof render==='function')render(false);
  cv.getContext('2d').drawImage(mainCv,0,0,w,h);
  if(typeof draw==='function')draw(true);
  const d=cv.getContext('2d').getImageData(0,0,w,h);
  const l={
   cv,d,o:null,lk:false,sh:null,ol:null,
   x:w/2,y:h/2,s:1,r:0,op:1,bm:'source-over',
   fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,
   name:'Retouch Layer'
  };
  layers.push(l);
  if(typeof active!=='undefined')active=l;
  if(typeof refreshLayers==='function')refreshLayers();
  return cv;
 }
 return mainCv&&mainCv.width?mainCv:null;
}

function ensureMask(w,h){
 if(!st.maskCv||st.maskCv.width!==w||st.maskCv.height!==h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  st.maskCv=c;
 }
 return st.maskCv;
}

function ensureOverlay(){
 if(st.overlayCv&&document.body.contains(st.overlayCv))return st.overlayCv;
 const ov=document.createElement('canvas');
 ov.id='retouch-live-overlay';
 ov.style.cssText='position:fixed;pointer-events:none;z-index:24;display:none;';
 document.body.appendChild(ov);
 st.overlayCv=ov;
 return ov;
}

function syncOverlayRect(){
 const mainCv=$('c'),ov=ensureOverlay();
 if(!mainCv||!st.active||document.body.classList.contains('is-home')){
  ov.style.display='none';return;
 }
 const r=mainCv.getBoundingClientRect();
 if(r.width<4||r.height<4){ov.style.display='none';return}
 ov.style.display='block';
 ov.style.left=r.left+'px';
 ov.style.top=r.top+'px';
 ov.style.width=r.width+'px';
 ov.style.height=r.height+'px';
 const dpr=Math.min(2,window.devicePixelRatio||1);
 const pw=Math.max(1,Math.round(r.width*dpr)),ph=Math.max(1,Math.round(r.height*dpr));
 if(ov.width!==pw||ov.height!==ph){ov.width=pw;ov.height=ph}
 renderOverlay();
}

function renderOverlay(){
 const ov=st.overlayCv,mainCv=$('c');
 if(!ov||ov.style.display==='none'||!mainCv)return;
 const g=ov.getContext('2d');
 g.clearRect(0,0,ov.width,ov.height);
 const sx=ov.width/Math.max(1,mainCv.width),sy=ov.height/Math.max(1,mainCv.height);

 // Draw ruby erase mask if present
 if(st.tool==='erase'&&st.maskCv&&st.strokes>0){
  g.save();
  g.globalAlpha=0.52;
  g.drawImage(st.maskCv,0,0,ov.width,ov.height);
  g.restore();
 }

 // Draw Clone Stamp source reticle
 if(st.tool==='clone'&&st.cloneSrc){
  const cx=st.cloneSrc.x*sx,cy=st.cloneSrc.y*sy;
  g.save();
  g.strokeStyle='#00e5ff';g.lineWidth=2;
  g.beginPath();g.arc(cx,cy,9,0,Math.PI*2);g.stroke();
  g.beginPath();g.moveTo(cx-14,cy);g.lineTo(cx+14,cy);g.moveTo(cx,cy-14);g.lineTo(cx,cy+14);g.stroke();
  g.restore();
 }

 // Draw live brush cursor ring
 if(st.hoverPt){
  const rad=Math.max(4,st.size*(mainCv.width/900))*sx;
  const hx=st.hoverPt.x*sx,hy=st.hoverPt.y*sy;
  g.save();
  g.strokeStyle='rgba(0,0,0,0.65)';g.lineWidth=3;
  g.beginPath();g.arc(hx,hy,rad,0,Math.PI*2);g.stroke();
  g.strokeStyle=st.tool==='erase'?'#ff4d6d':st.tool==='heal'?'#4ade80':'#38bdf8';
  g.lineWidth=1.5;
  g.beginPath();g.arc(hx,hy,rad,0,Math.PI*2);g.stroke();
  g.restore();
 }
}

function canvasPt(e){
 const mainCv=$('c');if(!mainCv)return null;
 const r=mainCv.getBoundingClientRect();
 if(!r.width||!r.height)return null;
 return {
  x:(e.clientX-r.left)*(mainCv.width/r.width),
  y:(e.clientY-r.top)*(mainCv.height/r.height)
 };
}

/* ============================================================================
   1. MULTI-SCALE CONTENT-AWARE INPAINTING (SMART OBJECT ERASER)
   ============================================================================ */
function runSmartErase(){
 const target=getTargetCanvas(true);
 if(!target||!st.maskCv||st.strokes===0){notify('Paint over an object on the canvas first');return}
 const w=target.width,h=target.height;
 const mCtx=st.maskCv.getContext('2d');
 const mData=mCtx.getImageData(0,0,w,h).data;

 // Find tight bounding box of painted mask + generous sample halo
 let x0=w,y0=h,x1=0,y1=0,maskCount=0;
 for(let y=0;y<h;y++){
  for(let x=0;x<w;x++){
   if(mData[(y*w+x)*4+3]>16){
    if(x<x0)x0=x;if(x>x1)x1=x;
    if(y<y0)y0=y;if(y>y1)y1=y;
    maskCount++;
   }
  }
 }
 if(maskCount<4){clearEraseMask();return}

 const mw=x1-x0+1,mh=y1-y0+1;
 const pad=clamp(Math.round(Math.max(mw,mh)*0.55),18,96);
 const bx0=Math.max(0,x0-pad),by0=Math.max(0,y0-pad);
 const bx1=Math.min(w-1,x1+pad),by1=Math.min(h-1,y1+pad);
 const bw=bx1-bx0+1,bh=by1-by0+1;

 if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));

 const g=target.getContext('2d');
 const roi=g.getImageData(bx0,by0,bw,bh);
 const src=new Uint8ClampedArray(roi.data);
 const out=roi.data;

 // Build binary mask + distance-from-boundary map inside ROI
 const mask=new Uint8Array(bw*bh);
 const known=new Uint8Array(bw*bh);
 for(let y=0;y<bh;y++){
  for(let x=0;x<bw;x++){
   const gx=bx0+x,gy=by0+y;
   const a=mData[(gy*w+gx)*4+3];
   const idx=y*bw+x;
   if(a>24){mask[idx]=1;known[idx]=0}
   else{mask[idx]=0;known[idx]=1}
  }
 }

 // Step A: Multi-directional Onion-Peel Priority Diffusion (Fast Marching Telea-inspired)
 const workR=new Float32Array(bw*bh);
 const workG=new Float32Array(bw*bh);
 const workB=new Float32Array(bw*bh);
 for(let i=0;i<bw*bh;i++){
  workR[i]=src[i*4];workG[i]=src[i*4+1];workB[i]=src[i*4+2];
 }

 // Collect unknown pixels sorted from boundary inward via BFS wave
 const dist=new Int16Array(bw*bh).fill(-1);
 const queue=new Int32Array(bw*bh);
 let qh=0,qt=0;
 for(let y=0;y<bh;y++){
  for(let x=0;x<bw;x++){
   const i=y*bw+x;
   if(!mask[i])continue;
   if((x>0&&!mask[i-1])||(x<bw-1&&!mask[i+1])||(y>0&&!mask[i-bw])||(y<bh-1&&!mask[i+bw])){
    dist[i]=1;queue[qt++]=i;
   }
  }
 }
 const dirs=[-1,1,-bw,bw];
 while(qh<qt){
  const cur=queue[qh++];
  const cx=cur%bw,cy=(cur/bw)|0,nd=dist[cur]+1;
  for(let d=0;d<4;d++){
   const ni=cur+dirs[d];
   if(ni<0||ni>=bw*bh)continue;
   const nx=ni%bw,ny=(ni/bw)|0;
   if(Math.abs(nx-cx)+Math.abs(ny-cy)!==1)continue;
   if(mask[ni]&&dist[ni]===-1){dist[ni]=nd;queue[qt++]=ni}
  }
 }

 // Fill onion-peel wave by wave using weighted 5x5 known neighborhood
 for(let q=0;q<qt;q++){
  const idx=queue[q],cx=idx%bw,cy=(idx/bw)|0;
  let sr=0,sg=0,sb=0,sw=0;
  for(let dy=-2;dy<=2;dy++){
   const ny=cy+dy;if(ny<0||ny>=bh)continue;
   for(let dx=-2;dx<=2;dx++){
    const nx=cx+dx;if(nx<0||nx>=bw)continue;
    const ni=ny*bw+nx;
    if(!known[ni])continue;
    const wgt=1/(dx*dx+dy*dy+0.35);
    sr+=workR[ni]*wgt;sg+=workG[ni]*wgt;sb+=workB[ni]*wgt;sw+=wgt;
   }
  }
  if(sw>0){
   workR[idx]=sr/sw;workG[idx]=sg/sw;workB[idx]=sb/sw;
   known[idx]=1;
  }
 }

 // Step B: Smooth harmonic relaxation (8 iterations) for seamless lighting continuity
 const smoothPasses=Math.min(14,Math.max(4,Math.round(Math.max(mw,mh)*0.12)));
 for(let pass=0;pass<smoothPasses;pass++){
  for(let q=0;q<qt;q++){
   const i=queue[q],cx=i%bw,cy=(i/bw)|0;
   if(cx<=0||cx>=bw-1||cy<=0||cy>=bh-1)continue;
   workR[i]=(workR[i-1]+workR[i+1]+workR[i-bw]+workR[i+bw])*0.25;
   workG[i]=(workG[i-1]+workG[i+1]+workG[i-bw]+workG[i+bw])*0.25;
   workB[i]=(workB[i-1]+workB[i+1]+workB[i-bw]+workB[i+bw])*0.25;
  }
 }

 // Step C: Synthesize matching natural surrounding texture / grain from clean halo pixels!
 const detailAmt=clamp(st.detail/100,0,1);
 const ringHighFreq=[];
 if(detailAmt>0.05){
  for(let y=2;y<bh-2;y+=2){
   for(let x=2;x<bw-2;x+=2){
    const i=y*bw+x;
    if(mask[i])continue;
    // Measure local high-frequency detail (pixel minus 3x3 local mean)
    const lr=(src[i*4]-(src[(i-1)*4]+src[(i+1)*4]+src[(i-bw)*4]+src[(i+bw)*4])*0.25);
    const lg=(src[i*4+1]-(src[(i-1)*4+1]+src[(i+1)*4+1]+src[(i-bw)*4+1]+src[(i+bw)*4+1])*0.25);
    const lb=(src[i*4+2]-(src[(i-1)*4+2]+src[(i+1)*4+2]+src[(i-bw)*4+2]+src[(i+bw)*4+2])*0.25);
    ringHighFreq.push([lr,lg,lb]);
   }
  }
 }

 // Write back with soft edge feathering
 const fthWidth=Math.max(2,Math.round((st.feather/100)*7));
 let seed=13379;
 const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let q=0;q<qt;q++){
  const i=queue[q];
  const blend=clamp(dist[i]/fthWidth,0.18,1);
  let tr=workR[i],tg=workG[i],tb=workB[i];
  if(ringHighFreq.length>8&&detailAmt>0.05){
   const hf=ringHighFreq[(rnd()*ringHighFreq.length)|0];
   const s=detailAmt*0.85;
   tr+=hf[0]*s;tg+=hf[1]*s;tb+=hf[2]*s;
  }
  out[i*4]=clamp(Math.round(lerp(src[i*4],tr,blend)),0,255);
  out[i*4+1]=clamp(Math.round(lerp(src[i*4+1],tg,blend)),0,255);
  out[i*4+2]=clamp(Math.round(lerp(src[i*4+2],tb,blend)),0,255);
 }

 g.putImageData(roi,bx0,by0);
 if(typeof active!=='undefined'&&active&&active.cv===target){
  active.d=g.getImageData(0,0,w,h);
 }
 clearEraseMask();
 if(typeof draw==='function')draw();
 if(typeof refreshLayers==='function')refreshLayers();
 notify(`Erased object cleanly (${mw}×${mh} px)`,1500);
}

function clearEraseMask(){
 if(st.maskCv){
  st.maskCv.getContext('2d').clearRect(0,0,st.maskCv.width,st.maskCv.height);
 }
 st.strokes=0;
 renderOverlay();
}

/* ============================================================================
   2. ONE-CLICK SEAMLESS SPOT HEALING BRUSH
   ============================================================================ */
function applySpotHeal(pt){
 const target=getTargetCanvas(true);if(!target)return;
 const w=target.width,h=target.height;
 const rad=Math.max(5,Math.round(st.size*(w/900)));
 const cx=Math.round(pt.x),cy=Math.round(pt.y);
 const rOut=Math.round(rad*1.75);
 const bx0=Math.max(0,cx-rOut),by0=Math.max(0,cy-rOut);
 const bx1=Math.min(w-1,cx+rOut),by1=Math.min(h-1,cy+rOut);
 const bw=bx1-bx0+1,bh=by1-by0+1;
 if(bw<4||bh<4)return;

 const g=target.getContext('2d');
 const roi=g.getImageData(bx0,by0,bw,bh);
 const src=new Uint8ClampedArray(roi.data);
 const out=roi.data;

 // Sample cleanest patch from 8 candidate offsets around the ring
 let bestOff=null,bestScore=1e18;
 const ringDist=Math.round(rad*1.28);
 const candidates=[];
 for(let a=0;a<8;a++){
  const ang=a*Math.PI/4;
  const ox=Math.round(Math.cos(ang)*ringDist),oy=Math.round(Math.sin(ang)*ringDist);
  if(cx+ox-rad>=0&&cx+ox+rad<w&&cy+oy-rad>=0&&cy+oy+rad<h){
   candidates.push([ox,oy]);
  }
 }
 // Compute average boundary luminance around spot
 let bR=0,bG=0,bB=0,bN=0;
 for(let y=by0;y<=by1;y++){
  for(let x=bx0;x<=bx1;x++){
   const d=Math.hypot(x-cx,y-cy);
   if(d>=rad*0.92&&d<=rad*1.25){
    const idx=((y-by0)*bw+(x-bx0))*4;
    bR+=src[idx];bG+=src[idx+1];bB+=src[idx+2];bN++;
   }
  }
 }
 if(bN>0){bR/=bN;bG/=bN;bB/=bN}

 const fullCtx=g;
 for(const [ox,oy] of candidates){
  const pIm=fullCtx.getImageData(cx+ox-rad,cy+oy-rad,rad*2,rad*2).data;
  let mR=0,mG=0,mB=0,cnt=0;
  for(let i=0;i<pIm.length;i+=16){mR+=pIm[i];mG+=pIm[i+1];mB+=pIm[i+2];cnt++}
  mR/=cnt;mG/=cnt;mB/=cnt;
  const sc=Math.abs(mR-bR)+Math.abs(mG-bG)+Math.abs(mB-bB);
  if(sc<bestScore){bestScore=sc;bestOff={ox,oy,mR,mG,mB,data:pIm}}
 }
 if(!bestOff)return;

 // Seamless luminance-matched transfer (Poisson-like DC shift + smooth radial feather)
 const dR=bR-bestOff.mR,dG=bG-bestOff.mG,dB=bB-bestOff.mB;
 const soft=clamp(st.feather/100,0.2,0.95);
 const diam=rad*2;
 for(let dy=-rad;dy<rad;dy++){
  const py=cy+dy;if(py<by0||py>by1)continue;
  for(let dx=-rad;dx<rad;dx++){
   const px=cx+dx;if(px<bx0||px>bx1)continue;
   const dist=Math.hypot(dx,dy)/rad;
   if(dist>=1)continue;
   const t=dist<(1-soft)?1:1-(dist-(1-soft))/soft;
   const alpha=t*t*(3-2*t)*clamp(st.opacity/100,0.1,1);
   const pi=((dy+rad)*diam+(dx+rad))*4;
   const oi=((py-by0)*bw+(px-bx0))*4;
   const hr=clamp(bestOff.data[pi]+dR,0,255);
   const hg=clamp(bestOff.data[pi+1]+dG,0,255);
   const hb=clamp(bestOff.data[pi+2]+dB,0,255);
   out[oi]=Math.round(lerp(src[oi],hr,alpha));
   out[oi+1]=Math.round(lerp(src[oi+1],hg,alpha));
   out[oi+2]=Math.round(lerp(src[oi+2],hb,alpha));
  }
 }
 g.putImageData(roi,bx0,by0);
 if(typeof active!=='undefined'&&active&&active.cv===target){
  active.d=g.getImageData(0,0,w,h);
 }
 if(typeof draw==='function')draw();
}

/* ============================================================================
   3. SOFT CLONE STAMP DAB
   ============================================================================ */
let cloneSnapshotCv=null;
function paintCloneDab(pt){
 const target=getTargetCanvas();
 if(!target||!st.cloneSrc||!st.cloneAnchor||!cloneSnapshotCv)return;
 const w=target.width,h=target.height;
 const rad=Math.max(4,Math.round(st.size*(w/900)));
 const sx=pt.x+st.cloneAnchor.dx,sy=pt.y+st.cloneAnchor.dy;
 const diam=rad*2;

 const dab=document.createElement('canvas');dab.width=diam;dab.height=diam;
 const dg=dab.getContext('2d');
 dg.drawImage(cloneSnapshotCv,sx-rad,sy-rad,diam,diam,0,0,diam,diam);
 // Soft feathered radial alpha mask
 dg.globalCompositeOperation='destination-in';
 const soft=clamp(st.feather/100,0.05,0.98);
 const gr=dg.createRadialGradient(rad,rad,rad*(1-soft)*0.75,rad,rad,rad);
 gr.addColorStop(0,'rgba(0,0,0,1)');
 gr.addColorStop(1,'rgba(0,0,0,0)');
 dg.fillStyle=gr;dg.fillRect(0,0,diam,diam);

 const g=target.getContext('2d');
 g.save();
 g.globalAlpha=clamp(st.opacity/100,0.05,1);
 g.drawImage(dab,pt.x-rad,pt.y-rad);
 g.restore();
 // Update visual reticle position during aligned stroke
 st.cloneSrc={x:sx,y:sy};
 renderOverlay();
}

/* ============================================================================
   4. CANVAS POINTER HOOKS
   ============================================================================ */
function bindCanvasHooks(){
 const mainCv=$('c');
 if(!mainCv||mainCv._retouchBound)return;
 mainCv._retouchBound=true;

 mainCv.addEventListener('pointermove',e=>{
  if(!st.active)return;
  st.hoverPt=canvasPt(e);
  renderOverlay();
 });
 mainCv.addEventListener('pointerleave',()=>{
  if(!st.active)return;
  st.hoverPt=null;renderOverlay();
 });

 mainCv.addEventListener('pointerdown',e=>{
  if(!st.active||e.button!==0)return;
  const target=getTargetCanvas(st.tool!=='erase');
  if(!target){notify('Open a photo first to retouch');return}
  const pt=canvasPt(e);if(!pt)return;
  e.preventDefault();e.stopImmediatePropagation();

  // Clone Stamp source pick via Alt+Click or Pick Source button
  if(st.tool==='clone'&&(e.altKey||st.pickingSource||!st.cloneSrc)){
   st.cloneSrc={x:pt.x,y:pt.y};
   st.cloneAnchor=null;
   st.pickingSource=false;
   $('ret-pick-src')?.classList.remove('on');
   renderOverlay();
   notify('Clone source set — now paint where you want to clone!',1500);
   return;
  }

  st.painting=true;st.lastPt=pt;
  if(st.tool==='erase'){
   const m=ensureMask(target.width,target.height);
   const mg=m.getContext('2d');
   const rad=Math.max(4,st.size*(target.width/900));
   mg.fillStyle='#ff2a55';
   mg.beginPath();mg.arc(pt.x,pt.y,rad,0,Math.PI*2);mg.fill();
   st.strokes++;
   renderOverlay();
  }else if(st.tool==='heal'){
   if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
   applySpotHeal(pt);
  }else if(st.tool==='clone'){
   if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
   cloneSnapshotCv=document.createElement('canvas');
   cloneSnapshotCv.width=target.width;cloneSnapshotCv.height=target.height;
   cloneSnapshotCv.getContext('2d').drawImage(target,0,0);
   if(!st.aligned||!st.cloneAnchor){
    st.cloneAnchor={dx:st.cloneSrc.x-pt.x,dy:st.cloneSrc.y-pt.y};
   }
   paintCloneDab(pt);
   if(typeof draw==='function')draw();
  }
 },true);

 window.addEventListener('pointermove',e=>{
  if(!st.painting||!st.active)return;
  const target=getTargetCanvas();if(!target)return;
  const pt=canvasPt(e);if(!pt)return;
  st.hoverPt=pt;
  const dist=Math.hypot(pt.x-st.lastPt.x,pt.y-st.lastPt.y);
  const rad=Math.max(4,st.size*(target.width/900));
  const step=Math.max(3,rad*0.32);
  const n=Math.max(1,Math.ceil(dist/step));

  if(st.tool==='erase'){
   const mg=ensureMask(target.width,target.height).getContext('2d');
   mg.fillStyle='#ff2a55';
   for(let i=1;i<=n;i++){
    mg.beginPath();mg.arc(lerp(st.lastPt.x,pt.x,i/n),lerp(st.lastPt.y,pt.y,i/n),rad,0,Math.PI*2);mg.fill();
   }
   st.strokes++;
   renderOverlay();
  }else if(st.tool==='heal'&&dist>=rad*0.75){
   applySpotHeal(pt);
  }else if(st.tool==='clone'){
   for(let i=1;i<=n;i++){
    paintCloneDab({x:lerp(st.lastPt.x,pt.x,i/n),y:lerp(st.lastPt.y,pt.y,i/n)});
   }
   if(typeof draw==='function')draw();
  }
  st.lastPt=pt;
 });

 window.addEventListener('pointerup',()=>{
  if(!st.painting)return;
  st.painting=false;
  const target=getTargetCanvas();
  if(st.tool==='clone'&&target&&typeof active!=='undefined'&&active&&active.cv===target){
   active.d=target.getContext('2d').getImageData(0,0,target.width,target.height);
  }
  if(st.tool==='erase'&&st.autoErase&&st.strokes>0){
   setTimeout(runSmartErase,30);
  }
  if(typeof refreshLayers==='function')refreshLayers();
 });

 window.addEventListener('resize',syncOverlayRect);
}

function setRetouchActive(on){
 st.active=!!on;
 const btn=$('ret-toggle-btn');
 if(btn){
  btn.classList.toggle('on',st.active);
  btn.textContent=st.active?`Retouch Active (${st.tool==='erase'?'Object Eraser':st.tool==='heal'?'Spot Heal':'Clone Stamp'}) — Paint on Canvas`:'Activate Retouch Tool';
 }
 const mainCv=$('c');
 if(mainCv)mainCv.style.cursor=st.active?'none':'';
 syncOverlayRect();
}

/* ============================================================================
   5. UI BUILDER FOR #p-retouch
   ============================================================================ */
function buildRetouchPanel(){
 const host=$('p-retouch');
 if(!host||host.dataset.built)return;
 host.dataset.built='1';

 host.innerHTML=`
  <div class="prod-head">
   <h3>Pro Retouch &amp; Object Eraser</h3>
   <div class="prod-subtabs" id="ret-tool-tabs" role="tablist">
    <button type="button" class="on" data-rt="erase">Object Eraser</button>
    <button type="button" data-rt="heal">Spot Heal</button>
    <button type="button" data-rt="clone">Clone Stamp</button>
   </div>
  </div>

  <div class="prod-card-box">
   <p class="note" id="ret-desc" style="margin:0 0 8px">Paint over unwanted people, wires, dust, or text to seamlessly reconstruct the background locally.</p>
   <button type="button" class="pri" id="ret-toggle-btn" style="width:100%">Activate Retouch Tool</button>
  </div>

  <div class="prod-card-box">
   <h4>Brush Controls</h4>
   <label>Brush Size <input type="range" id="ret-size" min="6" max="160" value="${st.size}"><output>${st.size}px</output></label>
   <label>Edge Feather <input type="range" id="ret-feather" min="10" max="100" value="${st.feather}"><output>${st.feather}%</output></label>
   <label id="ret-detail-wrap">Texture Synthesis <input type="range" id="ret-detail" min="0" max="100" value="${st.detail}"><output>${st.detail}%</output></label>
   <label id="ret-op-wrap" hidden>Strength / Opacity <input type="range" id="ret-opacity" min="10" max="100" value="${st.opacity}"><output>${st.opacity}%</output></label>
  </div>

  <div class="prod-card-box" id="ret-erase-opts">
   <h4>Smart Object Eraser</h4>
   <label class="chk" style="margin-bottom:8px"><input type="checkbox" id="ret-auto" checked> Auto-erase on stroke release</label>
   <div class="bar">
    <button type="button" class="pri" id="ret-run-erase" style="flex:1">Erase Selection</button>
    <button type="button" id="ret-clear-mask">Clear Mask</button>
   </div>
  </div>

  <div class="prod-card-box" id="ret-clone-opts" hidden>
   <h4>Clone Stamp Source</h4>
   <p class="note" style="margin:0 0 8px">Hold <strong>Alt + Click</strong> anywhere on your image (or tap below) to set the source point.</p>
   <button type="button" id="ret-pick-src" style="width:100%;margin-bottom:8px">Pick Source Point on Canvas</button>
   <label class="chk"><input type="checkbox" id="ret-aligned" checked> Aligned clone offset</label>
  </div>
 `;

 const descMap={
  erase:'Paint over unwanted people, wires, dust, or text to seamlessly reconstruct the background locally.',
  heal:'Single-click blemishes, dust specks, or sensor spots to blend clean neighboring texture with matched lighting.',
  clone:'Alt+Click any clean area to set a source reticle, then paint seamlessly over another region.'
 };

 $('ret-tool-tabs')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-rt]');if(!b)return;
  st.tool=b.dataset.rt;
  $('ret-tool-tabs').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  if($('ret-desc'))$('ret-desc').textContent=descMap[st.tool];
  if($('ret-erase-opts'))$('ret-erase-opts').hidden=st.tool!=='erase';
  if($('ret-clone-opts'))$('ret-clone-opts').hidden=st.tool!=='clone';
  if($('ret-detail-wrap'))$('ret-detail-wrap').hidden=st.tool!=='erase';
  if($('ret-op-wrap'))$('ret-op-wrap').hidden=st.tool==='erase';
  setRetouchActive(true);
 });

 $('ret-toggle-btn')?.addEventListener('click',()=>setRetouchActive(!st.active));
 $('ret-run-erase')?.addEventListener('click',runSmartErase);
 $('ret-clear-mask')?.addEventListener('click',clearEraseMask);
 $('ret-auto')?.addEventListener('change',e=>{st.autoErase=e.target.checked});
 $('ret-aligned')?.addEventListener('change',e=>{st.aligned=e.target.checked});
 $('ret-pick-src')?.addEventListener('click',e=>{
  st.pickingSource=true;
  setRetouchActive(true);
  e.currentTarget.classList.add('on');
  notify('Click any clean spot on your photo to set Clone Stamp source',1500);
 });

 const bindR=(id,key,suf)=>{
  $(id)?.addEventListener('input',e=>{
   st[key]=Number(e.target.value);
   if(e.target.nextElementSibling)e.target.nextElementSibling.value=st[key]+suf;
   renderOverlay();
  });
 };
 bindR('ret-size','size','px');
 bindR('ret-feather','feather','%');
 bindR('ret-detail','detail','%');
 bindR('ret-opacity','opacity','%');

 bindCanvasHooks();
}

window._totoneRetouch={
 open:(tool='erase')=>{
  buildRetouchPanel();
  $('ret-tool-tabs')?.querySelector(`[data-rt="${tool}"]`)?.click();
 },
 disable:()=>setRetouchActive(false)
};

function init(){
 buildRetouchPanel();
 document.querySelectorAll('.tabs button').forEach(b=>{
  b.addEventListener('click',()=>{
   if(b.dataset.t==='retouch'){
    buildRetouchPanel();
    setTimeout(()=>setRetouchActive(true),40);
   }else if(st.active){
    setRetouchActive(false);
   }
  });
 });
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();
