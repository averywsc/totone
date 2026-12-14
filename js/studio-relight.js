/* ============================================================================
   Totone Relight 3D & Specular Highlights Studio (v16.6.0)
   Adapted from open-source 3D PBR & Depth-Normal Relighting pipelines:
   - Monocular Neural Depth Map via open-source Depth Anything V2 Small
     (onnx-community/depth-anything-v2-small through @huggingface/transformers)
   - Instant 0ms Fast-Relief Depth fallback for zero-latency previewing
   - 3x3 Sobel Depth-to-Normal 3D surface reconstruction + separable smoothing
   - Physically-Based Blinn-Phong / GGX Specular Highlights, Inverse-Square 3D
     Point Light Attenuation, Depth-Gated Volumetric Rim/Backlighting & Bloom
   - Multi-light interactive draggable 3D light orbs directly on the live stage
   ============================================================================ */
(function(){
'use strict';

const $=id=>document.getElementById(id);
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const notify=(m,ms=1600)=>{if(typeof showToast==='function')showToast(m,ms)};

function hexToRgb01(hex){
 const h=String(hex||'#ffffff').replace('#','').trim();
 const n=parseInt(h.length===3?h.split('').map(c=>c+c).join(''):h,16);
 if(Number.isNaN(n))return [1,1,1];
 return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];
}
function makeCv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}

/* ---------- Studio Lighting Presets ---------- */
const RELIGHT_PRESETS=[
 {
  id:'golden-rim',name:'Golden Key & Rim',ambient:52,spec:68,gloss:62,rim:58,bloom:36,relief:65,
  lights:[
   {on:true,x:0.24,y:0.26,z:0.86,color:'#ffb86c',power:115,radius:82},
   {on:true,x:0.82,y:0.30,z:0.42,color:'#6cc2ff',power:78,radius:74},
   {on:false,x:0.50,y:0.80,z:0.75,color:'#ffffff',power:40,radius:65}
  ]
 },
 {
  id:'rembrandt',name:'Moody Rembrandt',ambient:26,spec:76,gloss:70,rim:42,bloom:28,relief:78,
  lights:[
   {on:true,x:0.22,y:0.24,z:0.82,color:'#ffd9a8',power:145,radius:64},
   {on:false,x:0.80,y:0.50,z:0.55,color:'#7098ff',power:35,radius:60},
   {on:false,x:0.50,y:0.85,z:0.50,color:'#ffffff',power:30,radius:60}
  ]
 },
 {
  id:'cyber-neon',name:'Cyber Dual Neon',ambient:30,spec:88,gloss:78,rim:74,bloom:48,relief:72,
  lights:[
   {on:true,x:0.16,y:0.34,z:0.74,color:'#38e8ff',power:135,radius:78},
   {on:true,x:0.86,y:0.38,z:0.68,color:'#ff47a3',power:135,radius:78},
   {on:false,x:0.50,y:0.15,z:0.90,color:'#ffffff',power:40,radius:60}
  ]
 },
 {
  id:'product-gloss',name:'Product Gloss',ambient:62,spec:95,gloss:86,rim:46,bloom:42,relief:60,
  lights:[
   {on:true,x:0.35,y:0.16,z:0.95,color:'#ffffff',power:112,radius:85},
   {on:true,x:0.78,y:0.72,z:0.80,color:'#d8ecff',power:68,radius:75},
   {on:false,x:0.50,y:0.50,z:0.85,color:'#fff4dc',power:40,radius:60}
  ]
 },
 {
  id:'backlight',name:'3D Backlight Halo',ambient:40,spec:72,gloss:64,rim:92,bloom:62,relief:75,
  lights:[
   {on:true,x:0.50,y:0.42,z:0.22,color:'#ffc066',power:155,radius:88},
   {on:true,x:0.25,y:0.25,z:0.88,color:'#d4e6ff',power:55,radius:80},
   {on:false,x:0.80,y:0.75,z:0.70,color:'#ffffff',power:30,radius:60}
  ]
 },
 {
  id:'beauty-fill',name:'Soft Studio Fill',ambient:74,spec:54,gloss:50,rim:34,bloom:24,relief:48,
  lights:[
   {on:true,x:0.50,y:0.32,z:0.98,color:'#fff5e8',power:88,radius:95},
   {on:true,x:0.82,y:0.28,z:0.75,color:'#ffe4c4',power:48,radius:80},
   {on:false,x:0.20,y:0.75,z:0.75,color:'#d8e8ff',power:35,radius:75}
  ]
 }
];

const rl={
 srcCv:null,
 srcPx:null,
 pw:0,ph:0,
 fullDepth:null,      // Uint8Array at full canvas WxH (when neural depth ran)
 fullDepthW:0,fullDepthH:0,
 depthMap:null,       // Float32Array [0..1] at preview resolution pw x ph
 normals:null,        // Float32Array [nx,ny,nz] len = pw*ph*3
 edgeGrad:null,       // Float32Array [0..1] depth discontinuity for crisp 3D rim light!
 depthMode:'fast',    // 'fast' | 'ai'
 viewMode:'lit',      // 'lit' | 'depth' | 'normal'
 activeLight:0,
 draggingIdx:-1,
 busy:false,
 ambient:52,
 spec:68,
 gloss:62,
 edgeHighlights:true,
 rim:58,
 bloom:36,
 relief:65,
 depthStyle:'inferno', // 'inferno' | 'turbo' | 'gray' | 'cyber' | 'acid' | 'normal'
 depthInvert:false,
 depthBlend:'source-over',
 depthOpacity:100,
 autoApply:true,
 liveLayer:null,
 autoTimer:null,
 lights:JSON.parse(JSON.stringify(RELIGHT_PRESETS[0].lights))
};

const DEPTH_PALETTES={
 inferno:[[10,7,28],[82,16,110],[182,54,121],[247,128,42],[252,248,164]],
 turbo:  [[38,24,112],[42,138,238],[44,224,158],[242,216,48],[216,44,32]],
 gray:   [[8,8,10],[72,72,78],[146,146,154],[212,212,218],[252,252,254]],
 cyber:  [[7,10,24],[12,52,96],[14,148,196],[64,236,255],[228,252,255]],
 acid:   [[18,8,38],[108,22,148],[236,44,146],[198,248,68],[244,255,196]]
};

function sampleDepthPalette(style,t){
 const stops=DEPTH_PALETTES[style]||DEPTH_PALETTES.inferno;
 const u=clamp(t,0,1)*(stops.length-1);
 const i=Math.min(stops.length-2,u|0);
 const f=u-i;
 const a=stops[i],b=stops[i+1];
 return [
  Math.round(lerp(a[0],b[0],f)),
  Math.round(lerp(a[1],b[1],f)),
  Math.round(lerp(a[2],b[2],f))
 ];
}

/* ============================================================================
   1. FAST 0ms DEPTH + DEPTH-TO-NORMAL 3D GEOMETRY RECONSTRUCTION
   ============================================================================ */
function separableBlurFloat(src,w,h,radius){
 const tmp=new Float32Array(w*h),out=new Float32Array(w*h);
 const r=Math.max(1,radius|0);
 // Horizontal box pass
 for(let y=0;y<h;y++){
  const row=y*w;
  let sum=0,cnt=0;
  for(let k=0;k<=r&&k<w;k++){sum+=src[row+k];cnt++}
  for(let x=0;x<w;x++){
   tmp[row+x]=sum/cnt;
   const add=x+r+1,rem=x-r;
   if(add<w){sum+=src[row+add];cnt++}
   if(rem>=0){sum-=src[row+rem];cnt--}
  }
 }
 // Vertical box pass
 for(let x=0;x<w;x++){
  let sum=0,cnt=0;
  for(let k=0;k<=r&&k<h;k++){sum+=tmp[k*w+x];cnt++}
  for(let y=0;y<h;y++){
   out[y*w+x]=sum/cnt;
   const add=y+r+1,rem=y-r;
   if(add<h){sum+=tmp[add*w+x];cnt++}
   if(rem>=0){sum-=tmp[rem*w+x];cnt--}
  }
 }
 return out;
}

function buildFastDepthMap(px,w,h){
 // Combines local luminance relief + smooth foreground radial depth prior
 const raw=new Float32Array(w*h);
 for(let y=0;y<h;y++){
  const ny=(y/Math.max(1,h-1))*2-1;
  for(let x=0;x<w;x++){
   const nx=(x/Math.max(1,w-1))*2-1;
   const i=y*w+x,j=i*4;
   const lum=(px[j]*0.299+px[j+1]*0.587+px[j+2]*0.114)/255;
   const radial=clamp(1-Math.hypot(nx*0.85,ny*0.75)*0.68,0.12,1);
   raw[i]=clamp(lum*0.62+radial*0.38,0,1);
  }
 }
 // 2-pass blur approximates smooth Gaussian 3D depth surface
 const b1=separableBlurFloat(raw,w,h,Math.max(2,Math.round(w*0.012)));
 return separableBlurFloat(b1,w,h,Math.max(2,Math.round(w*0.012)));
}

function rebuildNormalsFromDepth(depth,w,h,reliefPct){
 const smooth=separableBlurFloat(depth,w,h,Math.max(1,Math.round(w*0.006)));
 const normals=new Float32Array(w*h*3);
 const edgeGrad=new Float32Array(w*h);
 const scale=lerp(1.4,11.5,clamp(reliefPct/100,0,1));

 for(let y=0;y<h;y++){
  const ym=y>0?y-1:0,yp=y<h-1?y+1:h-1;
  for(let x=0;x<w;x++){
   const xm=x>0?x-1:0,xp=x<w-1?x+1:w-1;
   // 3x3 Sobel depth derivatives (standard open-source height-to-normal shader)
   const tl=smooth[ym*w+xm],tc=smooth[ym*w+x],tr=smooth[ym*w+xp];
   const ml=smooth[y*w+xm],                 mr=smooth[y*w+xp];
   const bl=smooth[yp*w+xm],bc=smooth[yp*w+x],br=smooth[yp*w+xp];
   const dx=(tr+2*mr+br)-(tl+2*ml+bl);
   const dy=(bl+2*bc+br)-(tl+2*tc+tr);
   let nx=-dx*scale,ny=-dy*scale,nz=1.0;
   const inv=1/Math.hypot(nx,ny,nz);
   const o=(y*w+x)*3;
   normals[o]=nx*inv;normals[o+1]=ny*inv;normals[o+2]=nz*inv;
   edgeGrad[y*w+x]=clamp(Math.hypot(dx,dy)*4.5,0,1);
  }
 }
 return {normals,edgeGrad};
}

function captureCleanBaseCanvas(w,h){
 const mainCv=$('c');
 if(!mainCv)return null;
 // Temporarily hide our own live layer while capturing clean underlying photo so auto-apply never compounds onto itself!
 const prevVis=rl.liveLayer?rl.liveLayer.vis:null;
 if(rl.liveLayer)rl.liveLayer.vis=false;
 const src=makeCv(w,h);
 if(typeof render==='function')render(false);
 src.getContext('2d').drawImage(mainCv,0,0,w,h);
 if(rl.liveLayer&&prevVis!==null)rl.liveLayer.vis=prevVis;
 if(typeof draw==='function')draw(true);
 return src;
}

function capturePreviewSource(){
 const mainCv=$('c');
 if(!mainCv||!mainCv.width||typeof base==='undefined'||!base)return false;
 const maxD=340;
 const sc=Math.min(1,maxD/Math.max(mainCv.width,mainCv.height));
 const pw=Math.max(48,Math.round(mainCv.width*sc));
 const ph=Math.max(48,Math.round(mainCv.height*sc));
 const prevVis=rl.liveLayer?rl.liveLayer.vis:null;
 if(rl.liveLayer)rl.liveLayer.vis=false;
 if(typeof render==='function')render(false);
 const cv=makeCv(pw,ph);
 cv.getContext('2d').drawImage(mainCv,0,0,pw,ph);
 if(rl.liveLayer&&prevVis!==null)rl.liveLayer.vis=prevVis;
 if(typeof draw==='function')draw(true);
 rl.srcCv=cv;
 rl.srcPx=cv.getContext('2d').getImageData(0,0,pw,ph).data;
 rl.pw=pw;rl.ph=ph;

 if(rl.depthMode==='ai'&&rl.fullDepth&&rl.fullDepthW>0){
  // Resample cached neural depth map to preview size
  const dm=new Float32Array(pw*ph);
  for(let y=0;y<ph;y++){
   const sy=Math.min(rl.fullDepthH-1,Math.floor(y*(rl.fullDepthH/ph)));
   for(let x=0;x<pw;x++){
    const sx=Math.min(rl.fullDepthW-1,Math.floor(x*(rl.fullDepthW/pw)));
    dm[y*pw+x]=rl.fullDepth[sy*rl.fullDepthW+sx]/255;
   }
  }
  rl.depthMap=dm;
 }else{
  rl.depthMode='fast';
  rl.depthMap=buildFastDepthMap(rl.srcPx,pw,ph);
 }
 const geo=rebuildNormalsFromDepth(rl.depthMap,pw,ph,rl.relief);
 rl.normals=geo.normals;
 rl.edgeGrad=geo.edgeGrad;
 return true;
}

/* ============================================================================
   2. PHYSICALLY-BASED 3D RELIGHTING + BLINN-PHONG/GGX SPECULAR SHADER
   ============================================================================ */
function shadeImage(srcPx,depthMap,normals,edgeGrad,w,h,viewMode='lit'){
 const outCv=makeCv(w,h),og=outCv.getContext('2d');
 const im=og.createImageData(w,h),od=im.data;

 if(viewMode==='depth'||viewMode==='normal'){
  const useNormal=(viewMode==='normal'||rl.depthStyle==='normal');
  for(let i=0;i<w*h;i++){
   const j=i*4;
   if(useNormal){
    const o=i*3;
    od[j]=clamp(Math.round((normals[o]*0.5+0.5)*255),0,255);
    od[j+1]=clamp(Math.round((normals[o+1]*0.5+0.5)*255),0,255);
    od[j+2]=clamp(Math.round((normals[o+2]*0.5+0.5)*255),0,255);
   }else{
    const d=rl.depthInvert?1-clamp(depthMap[i],0,1):clamp(depthMap[i],0,1);
    const [dr,dg,db]=sampleDepthPalette(rl.depthStyle,d);
    od[j]=dr;od[j+1]=dg;od[j+2]=db;
   }
   od[j+3]=srcPx[j+3];
  }
  og.putImageData(im,0,0);
  // If user chose a blend mode or <100% opacity, composite the depth filter live over the source photo!
  if(rl.depthBlend!=='source-over'||rl.depthOpacity<100){
   const baseCv=makeCv(w,h),bg=baseCv.getContext('2d');
   const bIm=bg.createImageData(w,h);
   bIm.data.set(srcPx);
   bg.putImageData(bIm,0,0);
   bg.save();
   bg.globalCompositeOperation=rl.depthBlend;
   bg.globalAlpha=clamp(rl.depthOpacity/100,0.05,1);
   bg.drawImage(outCv,0,0);
   bg.restore();
   return baseCv;
  }
  return outCv;
 }

 const activeLights=rl.lights.filter(l=>l.on).map(l=>{
  const rgb=hexToRgb01(l.color);
  return {
   x:l.x,y:l.y,z:l.z,
   r:rgb[0],g:rgb[1],b:rgb[2],
   pwr:l.power/100,
   rad:Math.max(0.18,l.radius/100)
  };
 });

 const amb=clamp(rl.ambient/100,0.06,1.15);
 const specAmt=(rl.spec/100)*1.35;
 // Gloss maps smoothly to Blinn-Phong specular exponent (8 -> 128)
 const shininess=Math.pow(2,lerp(2.8,7.2,clamp(rl.gloss/100,0,1)));
 const rimAmt=rl.edgeHighlights?(rl.rim/100)*1.15:0;
 const aspect=w/Math.max(1,h);

 for(let y=0;y<h;y++){
  const py=y/Math.max(1,h-1);
  for(let x=0;x<w;x++){
   const px=x/Math.max(1,w-1);
   const i=y*w+x,j=i*4,o=i*3;
   const a=srcPx[j+3];
   if(a===0){od[j+3]=0;continue}

   const sr=srcPx[j]/255,sg=srcPx[j+1]/255,sb=srcPx[j+2]/255;
   const lum=sr*0.299+sg*0.587+sb*0.114;
   const pz=depthMap[i]; // 0 = far background, 1 = close foreground
   const nx=normals[o],ny=normals[o+1],nz=normals[o+2];
   const rimEdge=edgeGrad[i];

   let diffR=amb,diffG=amb,diffB=amb;
   let spR=0,spG=0,spB=0;

   for(let k=0;k<activeLights.length;k++){
    const L=activeLights[k];
    const lx=(L.x-px)*aspect;
    const ly=(L.y-py);
    const lz=(L.z-pz)*1.15;
    const dist2=lx*lx+ly*ly+lz*lz+0.035;
    const dist=Math.sqrt(dist2);
    const invD=1/dist;
    const ux=lx*invD,uy=ly*invD,uz=lz*invD;

    // Smooth inverse-square 3D distance attenuation controlled by Radius
    const atten=(L.pwr)/(1+(dist2/(L.rad*L.rad*0.72)));

    // Depth-aware occlusion: if light is behind this surface (lz < -0.08), attenuate front diffuse & boost rim glow!
    const frontFace=clamp((lz+0.32)/0.42,0.08,1.0);
    const ndotl=Math.max(0,nx*ux+ny*uy+nz*uz);
    // Soft wrapped Lambertian diffuse for natural photographic skin & fabric falloff
    const wrapDiff=clamp((ndotl+0.22)/1.22,0,1)*frontFace;

    const dW=wrapDiff*atten;
    diffR+=L.r*dW;diffG+=L.g*dW;diffB+=L.b*dW;

    // Blinn-Phong Half-Vector Specular Highlight (View V = (0,0,1))
    if(specAmt>0.01&&ndotl>0){
     const hx=ux,hy=uy,hz=uz+1.0;
     const hInv=1/Math.hypot(hx,hy,hz);
     const ndoth=Math.max(0,(nx*hx+ny*hy+nz*hz)*hInv);
     // Microfacet Fresnel-like boost + luminance preservation so dark surfaces don't wash chalky
     const specVal=Math.pow(ndoth,shininess)*specAmt*atten*frontFace*(0.35+lum*0.65);
     spR+=L.r*specVal;spG+=L.g*specVal;spB+=L.b*specVal;
    }

    // 3D Depth-Edge Rim / Backlight Highlight
    if(rimAmt>0.01){
     const grazing=Math.pow(clamp(1-nz,0,1),1.4);
     const backBoost=lz<0.15?1.55:0.75;
     const rimVal=(rimEdge*0.65+grazing*0.55)*rimAmt*atten*backBoost*(0.4+pz*0.6);
     spR+=L.r*rimVal*0.65;spG+=L.g*rimVal*0.65;spB+=L.b*rimVal*0.65;
    }
   }

   // Filmic soft-shoulder highlight rolloff (prevents harsh digital clipping!)
   const rr=sr*diffR+spR;
   const gg=sg*diffG+spG;
   const bb=sb*diffB+spB;
   const tonemap=v=>v<=0.85?v:0.85+(1-Math.exp(-(v-0.85)*2.4))*0.15;

   od[j]=clamp(Math.round(tonemap(rr)*255),0,255);
   od[j+1]=clamp(Math.round(tonemap(gg)*255),0,255);
   od[j+2]=clamp(Math.round(tonemap(bb)*255),0,255);
   od[j+3]=a;
  }
 }
 og.putImageData(im,0,0);

 // Optional Optical Specular Bloom / Halation Pass
 if(rl.bloom>2&&viewMode==='lit'){
  const bl=makeCv(w,h),bg=bl.getContext('2d');
  bg.filter=`blur(${Math.max(3,Math.round(Math.min(w,h)*0.028))}px) brightness(1.15) contrast(1.45)`;
  bg.drawImage(outCv,0,0);
  og.save();
  og.globalCompositeOperation='screen';
  og.globalAlpha=clamp((rl.bloom/100)*0.48,0,0.5);
  og.drawImage(bl,0,0);
  og.restore();
 }
 return outCv;
}

function updateRelightPreview(){
 const prev=$('rl-preview');
 if(!prev)return;
 if(!rl.srcPx&&!capturePreviewSource()){
  const g=prev.getContext('2d');
  g.fillStyle='#14151a';g.fillRect(0,0,prev.width,prev.height);
  g.fillStyle='rgba(255,255,255,0.5)';g.font='600 16px "Satoshi",system-ui,sans-serif';
  g.textAlign='center';g.textBaseline='middle';
  g.fillText('Open a photo to relight in 3D',prev.width/2,prev.height/2);
  return;
 }

 const shaded=shadeImage(rl.srcPx,rl.depthMap,rl.normals,rl.edgeGrad,rl.pw,rl.ph,rl.viewMode);
 prev.width=rl.pw;prev.height=rl.ph;
 const g=prev.getContext('2d');
 g.drawImage(shaded,0,0);

 // Draw Interactive Draggable 3D Light Orbs on top in Lit 3D mode (clean unobstructed preview in Depth/Normals!)
 if(rl.viewMode==='lit'){
  rl.lights.forEach((L,idx)=>{
   if(!L.on)return;
   const lx=L.x*rl.pw,ly=L.y*rl.ph;
   const isSel=idx===rl.activeLight;
   const r=isSel?13:10;
   g.save();
   // Soft glow halo sized by Z-depth (bigger = closer, dashed = behind subject!)
   const halo=g.createRadialGradient(lx,ly,2,lx,ly,r*2.8);
   halo.addColorStop(0,L.color);halo.addColorStop(1,'rgba(0,0,0,0)');
   g.globalAlpha=0.65;g.fillStyle=halo;g.beginPath();g.arc(lx,ly,r*2.8,0,Math.PI*2);g.fill();
   g.globalAlpha=1;
   g.fillStyle=L.color;
   g.beginPath();g.arc(lx,ly,r,0,Math.PI*2);g.fill();
   g.strokeStyle=isSel?'#ffffff':'rgba(255,255,255,0.72)';
   g.lineWidth=isSel?2.5:1.5;
   if(L.z<0.45)g.setLineDash([4,3]); // Dashed ring visually indicates backlight behind subject!
   g.stroke();
   g.setLineDash([]);
   g.fillStyle='#101216';g.font='700 10px "JetBrains Mono",monospace';
   g.textAlign='center';g.textBaseline='middle';
   g.fillText(String(idx+1),lx,ly+0.5);
   g.restore();
  });
 }
}

/* ============================================================================
   3. FULL-RES DEPTH ANYTHING V2 DETECTION & APPLY TO CANVAS
   ============================================================================ */
async function detectNeuralDepth(){
 if(rl.busy)return;
 if(typeof base==='undefined'||!base){notify('Open a photo first');return}
 if(typeof window._totoneComputeNeuralDepth!=='function'){
  notify('AI Depth module unavailable — using fast relief depth');return;
 }
 rl.busy=true;
 const btn=$('rl-ai-depth'),st=$('rl-status');
 if(btn)btn.disabled=true;
 try{
  const src=makeCv(W,H);
  if(typeof render==='function')render(false);
  src.getContext('2d').drawImage($('c'),0,0);
  if(typeof draw==='function')draw(true);

  const depthU8=await window._totoneComputeNeuralDepth(src,(msg)=>{if(st)st.textContent=msg});
  rl.fullDepth=depthU8;rl.fullDepthW=W;rl.fullDepthH=H;
  rl.depthMode='ai';
  capturePreviewSource();
  updateRelightPreview();
  if(st)st.textContent='AI 3D Depth active (Depth Anything V2) — drag lights anywhere!';
  notify('3D Depth Map detected with Depth Anything V2!',1800);
 }catch(err){
  if(st)st.textContent='Depth Anything V2 failed ('+(err?.message||err)+') — using fast depth';
  notify('Could not load AI depth — fast depth remains active',2200);
 }finally{
  rl.busy=false;
  if(btn)btn.disabled=false;
 }
}

function scheduleLiveCanvasSync(modeOverride){
 if(!rl.autoApply)return;
 if(!$('p-relight')?.classList.contains('on'))return;
 clearTimeout(rl.autoTimer);
 rl.autoTimer=setTimeout(()=>applyRelightToCanvas(modeOverride||rl.viewMode,true),85);
}

function applyRelightToCanvas(modeOverride='lit',isLiveUpdate=false){
 if(typeof base==='undefined'||!base){if(!isLiveUpdate)notify('Open a photo first');return}
 const mode=(modeOverride==='depth'||modeOverride==='normal')?(rl.depthStyle==='normal'||modeOverride==='normal'?'normal':'depth'):'lit';
 const st=$('rl-status');
 if(st&&!isLiveUpdate)st.textContent=mode==='lit'?'Rendering full-resolution 3D relight…':'Rendering full-resolution Depth Map filter…';

 const run=()=>{
  const cw=typeof W==='number'&&W>0?W:($('c')?.width||0);
  const ch=typeof H==='number'&&H>0?H:($('c')?.height||0);
  if(!cw||!ch)return;
  const src=captureCleanBaseCanvas(cw,ch);
  if(!src)return;
  const sPx=src.getContext('2d').getImageData(0,0,cw,ch).data;

  let dm;
  if(rl.depthMode==='ai'&&rl.fullDepth&&rl.fullDepthW===cw&&rl.fullDepthH===ch){
   dm=new Float32Array(cw*ch);
   for(let i=0;i<cw*ch;i++)dm[i]=rl.fullDepth[i]/255;
  }else{
   dm=buildFastDepthMap(sPx,cw,ch);
  }
  const geo=rebuildNormalsFromDepth(dm,cw,ch,rl.relief);
  const fullOut=shadeImage(sPx,dm,geo.normals,geo.edgeGrad,cw,ch,mode);
  const d=fullOut.getContext('2d').getImageData(0,0,cw,ch);

  const styleLbl={inferno:'Thermal',turbo:'Turbo',gray:'Z-Depth',cyber:'Cyber Cyan',acid:'Neon Acid',normal:'3D Normals'}[rl.depthStyle]||'Depth';
  const layerName=mode==='lit'
   ?(rl.depthMode==='ai'?'3D Depth Relight (AI)':'3D Studio Relight')
   :`Depth Map · ${styleLbl}`;

  if(typeof layers!=='undefined'){
   const canReuse=isLiveUpdate&&rl.liveLayer&&layers.includes(rl.liveLayer);
   if(canReuse){
    rl.liveLayer.cv=fullOut;
    rl.liveLayer.d=d;
    rl.liveLayer.name=layerName;
    rl.liveLayer.vis=true;
   }else{
    if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
    const l={
     cv:fullOut,d,o:null,lk:false,sh:null,ol:null,
     x:cw/2,y:ch/2,s:1,r:0,op:1,bm:'source-over',
     fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,
     name:layerName
    };
    layers.push(l);
    if(typeof active!=='undefined')active=l;
    if(isLiveUpdate)rl.liveLayer=l;
    else rl.liveLayer=null; // Explicit manual bake creates a fresh independent layer!
   }
   if(typeof refreshLayers==='function')refreshLayers();
   if(typeof draw==='function')draw();
  }
  if(st)st.textContent=isLiveUpdate
   ?`Live on canvas: ${layerName}`
   :(mode==='lit'?'Baked 3D Relight as new layer!':`Baked ${styleLbl} Depth Map Filter layer!`);
  if(!isLiveUpdate){
   notify(mode==='lit'?'Applied 3D Depth Relight!':`Applied ${styleLbl} Depth Map Filter!`,1500);
  }
 };

 if(isLiveUpdate)run();
 else setTimeout(run,16);
}

/* ============================================================================
   4. UI BUILDER FOR #p-relight
   ============================================================================ */
function syncSelectedLightUI(){
 const L=rl.lights[rl.activeLight];
 if(!L)return;
 $('rl-light-tabs')?.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('on',i===rl.activeLight));
 if($('rl-l-on'))$('rl-l-on').checked=L.on;
 if($('rl-l-col'))$('rl-l-col').value=L.color;
 const setR=(id,v,suf)=>{if($(id)){$(id).value=v;if($(id).nextElementSibling)$(id).nextElementSibling.value=v+suf}};
 setR('rl-l-pwr',Math.round(L.power),'%');
 setR('rl-l-z',Math.round(L.z*100),'%');
 setR('rl-l-rad',Math.round(L.radius),'%');
}

function syncGlobalSlidersUI(){
 const setR=(id,v,suf)=>{if($(id)){$(id).value=v;if($(id).nextElementSibling)$(id).nextElementSibling.value=v+suf}};
 setR('rl-ambient',rl.ambient,'%');
 setR('rl-spec',rl.spec,'%');
 setR('rl-gloss',rl.gloss,'%');
 setR('rl-rim',rl.rim,'%');
 setR('rl-bloom',rl.bloom,'%');
 setR('rl-relief',rl.relief,'%');
}

function buildRelightPanel(){
 const host=$('p-relight');
 if(!host||host.dataset.built)return;
 host.dataset.built='1';

 host.innerHTML=`
  <div class="studio-sticky-bar">
   <div class="bar" style="margin:0 0 6px">
    <button type="button" class="pri" id="r3d-apply" style="flex:1">Apply Relight</button>
    <button type="button" id="r3d-apply-depth" style="flex:1">Apply Depth Filter</button>
   </div>
   <div class="prod-row-lbl" style="font-size:11.5px">
    <label class="chk" style="margin:0"><input type="checkbox" id="rl-auto-apply" checked> Auto-apply live to canvas</label>
    <button type="button" id="rl-refresh" style="min-height:24px!important;padding:2px 8px!important;font-size:11px!important" title="Refresh from current canvas">Sync</button>
   </div>
  </div>
  <div class="prod-head">
   <h3>3D Relight &amp; Depth Filter</h3>
   <div class="prod-subtabs" id="rl-view-tabs">
    <button type="button" class="on" data-rv="lit">Lit 3D</button>
    <button type="button" data-rv="depth">Depth Map</button>
    <button type="button" data-rv="normal">Normals</button>
   </div>
  </div>
  <div class="prod-stage-wrap">
   <canvas id="rl-preview" width="320" height="240" title="Drag numbered light orbs directly over your photo"></canvas>
   <span class="prod-stage-hint">Drag light orbs · Live auto-applied to canvas</span>
  </div>
  <div class="bar" style="margin:6px 0">
   <button type="button" id="rl-ai-depth" style="flex:1">Detect AI Depth (V2)</button>
  </div>
  <p class="note" id="rl-status" role="status">Live Auto-Apply ON — drag lights, toggle Edge Highlights, or switch Depth Map styles.</p>

  <div class="prod-card-box">
   <h4>Lighting Presets</h4>
   <div class="prod-grid" id="rl-presets">
    ${RELIGHT_PRESETS.map((p,i)=>`<button type="button" class="prod-item${i===0?' on':''}" data-rlp="${p.id}"><strong>${p.name}</strong></button>`).join('')}
   </div>
  </div>

  <div class="prod-card-box">
   <div class="prod-row-lbl" style="margin-bottom:6px">
    <h4 style="margin:0">3D Point Lights</h4>
    <div class="rl-ltabs" id="rl-light-tabs">
     <button type="button" class="on" data-li="0">Light 1</button>
     <button type="button" data-li="1">Light 2</button>
     <button type="button" data-li="2">Light 3</button>
    </div>
   </div>
   <div class="prod-row-lbl" style="margin-bottom:6px">
    <label class="chk" style="margin:0"><input type="checkbox" id="rl-l-on" checked> Enabled</label>
    <input type="color" id="rl-l-col" value="#ffb86c">
   </div>
   <div class="prod-swatches" id="rl-gel-swatches">
    ${[['#fff6e8','Warm White'],['#ffb86c','Golden Amber'],['#ff7d3b','Sunset Orange'],['#4ae3ff','Cyber Cyan'],['#ff47a3','Neon Magenta'],['#7aa8ff','Cool Sky'],['#b7ff66','Acid Lime']].map(([hx,nm])=>`<button type="button" class="prod-sw${hx==='#ffb86c'?' on':''}" data-ghex="${hx}" title="${nm}" aria-label="Light gel ${nm}" style="--sw:${hx};background:${hx}"></button>`).join('')}
   </div>
   <label>Light Intensity <input type="range" id="rl-l-pwr" min="0" max="200" value="115"><output>115%</output></label>
   <label>Light Z-Depth (Back ↔ Front) <input type="range" id="rl-l-z" min="5" max="100" value="86"><output>86%</output></label>
   <label>Falloff Radius <input type="range" id="rl-l-rad" min="20" max="120" value="82"><output>82%</output></label>
  </div>

  <div class="prod-card-box">
   <h4>Specular Highlights &amp; Depth</h4>
   <label>Ambient Fill <input type="range" id="rl-ambient" min="8" max="110" value="${rl.ambient}"><output>${rl.ambient}%</output></label>
   <label>Specular Highlights <input type="range" id="rl-spec" min="0" max="100" value="${rl.spec}"><output>${rl.spec}%</output></label>
   <label>Highlight Tightness (Gloss) <input type="range" id="rl-gloss" min="5" max="100" value="${rl.gloss}"><output>${rl.gloss}%</output></label>
   <label class="chk" style="margin:6px 0 4px"><input type="checkbox" id="rl-edge-on" checked> Edge Highlights (3D Rim Light)</label>
   <label id="rl-rim-wrap">3D Edge Rim Strength <input type="range" id="rl-rim" min="0" max="100" value="${rl.rim}"><output>${rl.rim}%</output></label>
   <label>Highlight Bloom <input type="range" id="rl-bloom" min="0" max="100" value="${rl.bloom}"><output>${rl.bloom}%</output></label>
   <label>3D Surface Relief <input type="range" id="rl-relief" min="10" max="100" value="${rl.relief}"><output>${rl.relief}%</output></label>
  </div>

  <div class="prod-card-box">
   <h4>Depth Map Filter</h4>
   <div class="up-grid" style="margin-bottom:6px">
    <label>Depth Style <select id="rl-depth-style">
     <option value="inferno" selected>Thermal / Inferno</option>
     <option value="turbo">Turbo Spectral</option>
     <option value="gray">Studio Z-Depth (B&amp;W)</option>
     <option value="cyber">Cyber Cyan</option>
     <option value="acid">Neon Acid</option>
     <option value="normal">3D Normals (RGB)</option>
    </select></label>
    <label>Blend Mode <select id="rl-depth-blend">
     <option value="source-over" selected>Replace (Full Map)</option>
     <option value="overlay">Overlay on Photo</option>
     <option value="screen">Screen Glow</option>
     <option value="soft-light">Soft Light</option>
     <option value="color">Color Tint</option>
     <option value="multiply">Multiply</option>
    </select></label>
   </div>
   <label class="chk" style="margin:4px 0"><input type="checkbox" id="rl-depth-inv"> Invert Depth (Near ↔ Far)</label>
   <label>Filter Strength <input type="range" id="rl-depth-op" min="10" max="100" value="${rl.depthOpacity}"><output>${rl.depthOpacity}%</output></label>
  </div>
 `;

 // Auto-apply toggle & helper so every change reflects live on canvas!
 $('rl-auto-apply')?.addEventListener('change',e=>{
  rl.autoApply=e.target.checked;
  if(rl.autoApply)scheduleLiveCanvasSync(rl.viewMode);
 });
 const refreshAndLive=(mode)=>{updateRelightPreview();scheduleLiveCanvasSync(mode||rl.viewMode)};

 // View mode tabs
 $('rl-view-tabs')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-rv]');if(!b)return;
  rl.viewMode=b.dataset.rv;
  $('rl-view-tabs').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  refreshAndLive(rl.viewMode);
 });

 // Presets
 $('rl-presets')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-rlp]');if(!b)return;
  const p=RELIGHT_PRESETS.find(x=>x.id===b.dataset.rlp);if(!p)return;
  $('rl-presets').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  rl.ambient=p.ambient;rl.spec=p.spec;rl.gloss=p.gloss;rl.rim=p.rim;rl.bloom=p.bloom;rl.relief=p.relief;
  rl.lights=JSON.parse(JSON.stringify(p.lights));
  if(rl.depthMap){
   const geo=rebuildNormalsFromDepth(rl.depthMap,rl.pw,rl.ph,rl.relief);
   rl.normals=geo.normals;rl.edgeGrad=geo.edgeGrad;
  }
  syncGlobalSlidersUI();syncSelectedLightUI();refreshAndLive('lit');
 });

 // Light selector & controls
 $('rl-light-tabs')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-li]');if(!b)return;
  rl.activeLight=Number(b.dataset.li);
  syncSelectedLightUI();updateRelightPreview();
 });
 $('rl-l-on')?.addEventListener('change',e=>{rl.lights[rl.activeLight].on=e.target.checked;refreshAndLive('lit')});
 $('rl-l-col')?.addEventListener('input',e=>{rl.lights[rl.activeLight].color=e.target.value;refreshAndLive('lit')});
 $('rl-gel-swatches')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-ghex]');if(!b)return;
  rl.lights[rl.activeLight].color=b.dataset.ghex;
  if($('rl-l-col'))$('rl-l-col').value=b.dataset.ghex;
  $('rl-gel-swatches').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  refreshAndLive('lit');
 });
 $('rl-l-pwr')?.addEventListener('input',e=>{rl.lights[rl.activeLight].power=Number(e.target.value);if(e.target.nextElementSibling)e.target.nextElementSibling.value=e.target.value+'%';refreshAndLive('lit')});
 $('rl-l-z')?.addEventListener('input',e=>{rl.lights[rl.activeLight].z=Number(e.target.value)/100;if(e.target.nextElementSibling)e.target.nextElementSibling.value=e.target.value+'%';refreshAndLive('lit')});
 $('rl-l-rad')?.addEventListener('input',e=>{rl.lights[rl.activeLight].radius=Number(e.target.value);if(e.target.nextElementSibling)e.target.nextElementSibling.value=e.target.value+'%';refreshAndLive('lit')});

 // Edge Highlights ON/OFF toggle
 $('rl-edge-on')?.addEventListener('change',e=>{
  rl.edgeHighlights=e.target.checked;
  const wrap=$('rl-rim-wrap');
  if(wrap)wrap.style.opacity=rl.edgeHighlights?'1':'0.42';
  refreshAndLive('lit');
 });

 // Depth Map Filter controls (auto-switches preview AND live-applies onto canvas!)
 const showDepthPreview=()=>{
  rl.viewMode=rl.depthStyle==='normal'?'normal':'depth';
  $('rl-view-tabs')?.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.rv===rl.viewMode));
  refreshAndLive(rl.viewMode);
 };
 $('rl-depth-style')?.addEventListener('change',e=>{rl.depthStyle=e.target.value;showDepthPreview()});
 $('rl-depth-blend')?.addEventListener('change',e=>{rl.depthBlend=e.target.value;showDepthPreview()});
 $('rl-depth-inv')?.addEventListener('change',e=>{rl.depthInvert=e.target.checked;showDepthPreview()});
 $('rl-depth-op')?.addEventListener('input',e=>{
  rl.depthOpacity=Number(e.target.value);
  if(e.target.nextElementSibling)e.target.nextElementSibling.value=rl.depthOpacity+'%';
  showDepthPreview();
 });

 // Global specular / depth sliders
 ['ambient','spec','gloss','rim','bloom'].forEach(k=>{
  $('rl-'+k)?.addEventListener('input',e=>{
   rl[k]=Number(e.target.value);
   if(e.target.nextElementSibling)e.target.nextElementSibling.value=e.target.value+'%';
   refreshAndLive('lit');
  });
 });
 $('rl-relief')?.addEventListener('input',e=>{
  rl.relief=Number(e.target.value);
  if(e.target.nextElementSibling)e.target.nextElementSibling.value=e.target.value+'%';
  if(rl.depthMap){
   const geo=rebuildNormalsFromDepth(rl.depthMap,rl.pw,rl.ph,rl.relief);
   rl.normals=geo.normals;rl.edgeGrad=geo.edgeGrad;
  }
  refreshAndLive(rl.viewMode);
 });

 // Interactive dragging of 3D light orbs directly on #rl-preview!
 const prev=$('rl-preview');
 if(prev){
  prev.addEventListener('pointerdown',e=>{
   const r=prev.getBoundingClientRect();
   const nx=(e.clientX-r.left)/r.width,ny=(e.clientY-r.top)/r.height;
   let best=-1,bestD=0.14;
   rl.lights.forEach((L,i)=>{
    if(!L.on)return;
    const d=Math.hypot(L.x-nx,L.y-ny);
    if(d<bestD){bestD=d;best=i}
   });
   rl.draggingIdx=best>=0?best:rl.activeLight;
   rl.activeLight=rl.draggingIdx;
   rl.lights[rl.activeLight].on=true;
   rl.lights[rl.activeLight].x=clamp(nx,0.02,0.98);
   rl.lights[rl.activeLight].y=clamp(ny,0.02,0.98);
   prev.setPointerCapture?.(e.pointerId);
   syncSelectedLightUI();updateRelightPreview();
  });
  prev.addEventListener('pointermove',e=>{
   if(rl.draggingIdx<0)return;
   const r=prev.getBoundingClientRect();
   rl.lights[rl.draggingIdx].x=clamp((e.clientX-r.left)/r.width,0.02,0.98);
   rl.lights[rl.draggingIdx].y=clamp((e.clientY-r.top)/r.height,0.02,0.98);
   updateRelightPreview();
   scheduleLiveCanvasSync('lit');
  });
  prev.addEventListener('pointerup',()=>{if(rl.draggingIdx>=0){rl.draggingIdx=-1;scheduleLiveCanvasSync('lit')}});
 }

 $('rl-ai-depth')?.addEventListener('click',detectNeuralDepth);
 $('rl-refresh')?.addEventListener('click',()=>{capturePreviewSource();updateRelightPreview();notify('Synced photo into 3D Relight',1200)});
 $('r3d-apply')?.addEventListener('click',()=>applyRelightToCanvas('lit',false));
 $('r3d-apply-depth')?.addEventListener('click',()=>applyRelightToCanvas('depth',false));

 syncSelectedLightUI();
}

window._totoneRelight={
 refresh:()=>{buildRelightPanel();capturePreviewSource();updateRelightPreview()},
 detectDepth:detectNeuralDepth
};

function init(){
 buildRelightPanel();
 document.querySelectorAll('.tabs button[data-t="relight"], #cat-tabs button[data-cat="color"]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   buildRelightPanel();
   setTimeout(()=>{
    capturePreviewSource();
    updateRelightPreview();
   },60);
  });
 });
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();
