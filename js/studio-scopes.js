/* ============================================================================
   Totone Pro Cinema Scopes & 3D .cube LUT Engine (v17.0.0)
   100% Local Offline Broadcast Scopes & Iridas .cube 3D LUT Studio:
   - Live RGB Parade, Luma Waveform (0-100 IRE), Rec.709 Vectorscope (with
     Skin-Tone I-Line & R/Mg/B/Cy/G/Yl targets), and RGB Clipping Histogram
   - Full Iridas / DaVinci Resolve .cube 3D LUT Parser (17^3 / 33^3 / 65^3)
     with Trilinear Interpolation
   - 8 Built-in Cinema 3D LUTs + Strength Blending + 1-Click Apply Layer
   - Export Current Look / Active LUT as standard 33^3 .cube file for
     DaVinci Resolve, Premiere Pro, Final Cut & Lightroom
   ============================================================================ */
(function(){
'use strict';

const $=id=>document.getElementById(id);
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const notify=(m,ms=1600)=>{if(typeof showToast==='function')showToast(m,ms)};

const state={
 scope:'parade', // 'parade' | 'wave' | 'vector' | 'hist'
 activeLutId:'kodak2383',
 customLut:null, // {title, size, data: Float32Array (size^3 * 3)}
 strength:85,
 clipShadow:0,
 clipHigh:0
};

/* ============================================================================
   1. REAL-TIME BROADCAST SCOPES RENDERER
   ============================================================================ */
function sampleMainCanvas(maxW=240){
 const mainCv=$('c');
 if(!mainCv||!mainCv.width||!mainCv.height)return null;
 const scale=Math.min(1,maxW/Math.max(mainCv.width,mainCv.height));
 const w=Math.max(32,Math.round(mainCv.width*scale));
 const h=Math.max(32,Math.round(mainCv.height*scale));
 const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;
 tmp.getContext('2d').drawImage(mainCv,0,0,w,h);
 return {w,h,data:tmp.getContext('2d').getImageData(0,0,w,h).data};
}

function drawGraticule(g,w,h){
 g.strokeStyle='rgba(255,255,255,0.10)';
 g.lineWidth=1;
 g.font='600 9px "JetBrains Mono",monospace';
 g.fillStyle='rgba(255,255,255,0.42)';
 [0,25,50,75,100].forEach(ire=>{
  const y=Math.round(h-10-(ire/100)*(h-20))+0.5;
  g.beginPath();g.moveTo(22,y);g.lineTo(w-4,y);g.stroke();
  g.fillText(String(ire),3,y+3);
 });
}

function renderScopes(){
 const cv=$('scope-lut-canvas');
 if(!cv)return;
 const g=cv.getContext('2d');
 const w=cv.width,h=cv.height;
 g.fillStyle='#090a0e';
 g.fillRect(0,0,w,h);

 const smp=sampleMainCanvas(220);
 if(!smp){
  g.fillStyle='rgba(255,255,255,0.45)';
  g.font='500 12px "Satoshi",system-ui,sans-serif';
  g.textAlign='center';g.textBaseline='middle';
  g.fillText('Open a photo to view live cinema scopes',w/2,h/2);
  g.textAlign='left';g.textBaseline='alphabetic';
  return;
 }

 const {w:sw,h:sh,data:d}=smp;
 const total=sw*sh;
 let shClip=0,hiClip=0;
 for(let i=0;i<d.length;i+=4){
  const l=0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2];
  if(l<=4)shClip++;
  else if(l>=251)hiClip++;
 }
 state.clipShadow=(shClip/total)*100;
 state.clipHigh=(hiClip/total)*100;
 const stat=$('sc-clip-stats');
 if(stat)stat.textContent=`Shadows Clip: ${state.clipShadow.toFixed(1)}% · Highlights Clip: ${state.clipHigh.toFixed(1)}%`;

 if(state.scope==='parade'){
  drawGraticule(g,w,h);
  const padL=24,plotW=w-padL-6,segW=Math.floor(plotW/3)-3;
  const cols=['#ff4d5a','#34d399','#4da3ff'];
  const im=g.getImageData(0,0,w,h),out=im.data;
  const acc=new Float32Array(w*h*3);
  const boost=Math.max(12,Math.round(1200/sh));

  for(let y=0;y<sh;y++){
   for(let x=0;x<sw;x++){
    const p=(y*sw+x)*4;
    const u=x/sw;
    for(let ch=0;ch<3;ch++){
     const px=padL+ch*(segW+4)+Math.floor(u*segW);
     const py=Math.round((h-10)-(d[p+ch]/255)*(h-20));
     if(px>=0&&px<w&&py>=0&&py<h){
      acc[(py*w+px)*3+ch]+=boost;
     }
    }
   }
  }
  for(let i=0;i<w*h;i++){
   const r=acc[i*3],gr=acc[i*3+1],b=acc[i*3+2];
   if(r||gr||b){
    out[i*4]=clamp(Math.round(out[i*4]+r*1.1+gr*0.18+b*0.24),0,255);
    out[i*4+1]=clamp(Math.round(out[i*4+1]+r*0.24+gr*1.05+b*0.58),0,255);
    out[i*4+2]=clamp(Math.round(out[i*4+2]+r*0.30+gr*0.55+b*1.25),0,255);
    out[i*4+3]=255;
   }
  }
  g.putImageData(im,0,0);
  // Crisp channel labels
  ['R','G','B'].forEach((lbl,i)=>{
   g.fillStyle=cols[i];g.font='700 10px "JetBrains Mono",monospace';
   g.fillText(lbl,padL+i*(segW+4)+4,13);
  });
 }else if(state.scope==='wave'){
  drawGraticule(g,w,h);
  const padL=24,plotW=w-padL-6;
  const im=g.getImageData(0,0,w,h),out=im.data;
  const acc=new Float32Array(w*h);
  const boost=Math.max(10,Math.round(900/sh));
  for(let y=0;y<sh;y++){
   for(let x=0;x<sw;x++){
    const p=(y*sw+x)*4;
    const luma=0.2126*d[p]+0.7152*d[p+1]+0.0722*d[p+2];
    const px=padL+Math.floor((x/sw)*plotW);
    const py=Math.round((h-10)-(luma/255)*(h-20));
    if(px>=0&&px<w&&py>=0&&py<h)acc[py*w+px]+=boost;
   }
  }
  for(let i=0;i<w*h;i++){
   const v=acc[i];
   if(v>0){
    out[i*4]=clamp(Math.round(out[i*4]+v*0.55),0,255);
    out[i*4+1]=clamp(Math.round(out[i*4+1]+v*1.15),0,255);
    out[i*4+2]=clamp(Math.round(out[i*4+2]+v*0.95),0,255);
    out[i*4+3]=255;
   }
  }
  g.putImageData(im,0,0);
 }else if(state.scope==='vector'){
  const cx=w/2,cy=h/2,rad=Math.min(w,h)*0.43;
  // Circular graticule + crosshairs
  g.strokeStyle='rgba(255,255,255,0.12)';g.lineWidth=1;
  [0.33,0.66,1].forEach(f=>{g.beginPath();g.arc(cx,cy,rad*f,0,Math.PI*2);g.stroke()});
  g.beginPath();g.moveTo(cx-rad,cy);g.lineTo(cx+rad,cy);g.moveTo(cx,cy-rad);g.lineTo(cx,cy+rad);g.stroke();

  // Filmmaker Skin-Tone I-Line (123 deg in Cb/Cr space)
  const iAng=-123*Math.PI/180;
  g.strokeStyle='rgba(255,196,130,0.45)';g.setLineDash([4,3]);
  g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(iAng)*rad,cy+Math.sin(iAng)*rad);g.stroke();
  g.setLineDash([]);

  // Rec.709 color target boxes (R, Mg, B, Cy, G, Yl)
  const targets=[
   {lbl:'R', rgb:[255,0,0],   col:'#ff5964'},
   {lbl:'Mg',rgb:[255,0,255], col:'#e879f9'},
   {lbl:'B', rgb:[0,0,255],   col:'#60a5fa'},
   {lbl:'Cy',rgb:[0,255,255], col:'#22d3ee'},
   {lbl:'G', rgb:[0,255,0],   col:'#4ade80'},
   {lbl:'Yl',rgb:[255,255,0], col:'#facc15'}
  ];
  targets.forEach(t=>{
   const r=t.rgb[0]/255,gr=t.rgb[1]/255,b=t.rgb[2]/255;
   const cb=-0.1146*r-0.3854*gr+0.5*b;
   const cr=0.5*r-0.4542*gr-0.0458*b;
   const tx=cx+cb*rad*1.72,ty=cy-cr*rad*1.72;
   g.strokeStyle=t.col;g.strokeRect(tx-4,ty-4,8,8);
   g.fillStyle=t.col;g.font='700 8.5px "JetBrains Mono",monospace';
   g.fillText(t.lbl,tx+6,ty+3);
  });

  // Plot actual Cb/Cr chroma cloud
  const im=g.getImageData(0,0,w,h),out=im.data;
  for(let i=0;i<d.length;i+=4){
   const r=d[i]/255,gr=d[i+1]/255,b=d[i+2]/255;
   const cb=-0.1146*r-0.3854*gr+0.5*b;
   const cr=0.5*r-0.4542*gr-0.0458*b;
   const px=Math.round(cx+cb*rad*1.72);
   const py=Math.round(cy-cr*rad*1.72);
   if(px>=0&&px<w&&py>=0&&py<h){
    const idx=(py*w+px)*4;
    out[idx]=clamp(out[idx]+Math.round(d[i]*0.32+18),0,255);
    out[idx+1]=clamp(out[idx+1]+Math.round(d[i+1]*0.32+18),0,255);
    out[idx+2]=clamp(out[idx+2]+Math.round(d[i+2]*0.32+18),0,255);
    out[idx+3]=255;
   }
  }
  g.putImageData(im,0,0);
 }else{
  // Smooth RGB Overlay Histogram
  const binsR=new Uint32Array(128),binsG=new Uint32Array(128),binsB=new Uint32Array(128);
  for(let i=0;i<d.length;i+=4){
   binsR[d[i]>>1]++;binsG[d[i+1]>>1]++;binsB[d[i+2]>>1]++;
  }
  let mx=1;
  for(let i=1;i<127;i++){mx=Math.max(mx,binsR[i],binsG[i],binsB[i])}
  g.globalCompositeOperation='screen';
  [[binsR,'rgba(255,77,90,0.75)'],[binsG,'rgba(52,211,153,0.75)'],[binsB,'rgba(77,163,255,0.75)']].forEach(([bins,col])=>{
   g.fillStyle=col;
   g.beginPath();g.moveTo(0,h);
   for(let i=0;i<128;i++){
    const x=(i/127)*w;
    const bh=Math.min(1,bins[i]/mx)*(h-14);
    g.lineTo(x,h-bh);
   }
   g.lineTo(w,h);g.closePath();g.fill();
  });
  g.globalCompositeOperation='source-over';
 }
}

/* ============================================================================
   2. STANDARD IRIDAS .CUBE 3D LUT PARSER, BUILT-IN LUTS & TRILINEAR ENGINE
   ============================================================================ */
function parseCubeText(text,fallbackName='Custom LUT'){
 const lines=text.split(/\r?\n/);
 let size=0,title=fallbackName;
 let domMin=[0,0,0],domMax=[1,1,1];
 const vals=[];
 for(const raw of lines){
  const ln=raw.trim();
  if(!ln||ln.startsWith('#'))continue;
  if(/^TITLE\s+/i.test(ln)){title=ln.replace(/^TITLE\s+/i,'').replace(/^"|"$/g,'');continue}
  if(/^LUT_3D_SIZE\s+/i.test(ln)){size=parseInt(ln.split(/\s+/)[1],10);continue}
  if(/^DOMAIN_MIN\s+/i.test(ln)){domMin=ln.split(/\s+/).slice(1,4).map(Number);continue}
  if(/^DOMAIN_MAX\s+/i.test(ln)){domMax=ln.split(/\s+/).slice(1,4).map(Number);continue}
  if(/^[A-Za-z_]/.test(ln))continue;
  const p=ln.split(/\s+/);
  if(p.length>=3){
   const r=parseFloat(p[0]),g=parseFloat(p[1]),b=parseFloat(p[2]);
   if(!Number.isNaN(r)&&!Number.isNaN(g)&&!Number.isNaN(b)){
    vals.push(r,g,b);
   }
  }
 }
 if(!size){
  const cubeRoot=Math.round(Math.cbrt(vals.length/3));
  if(cubeRoot*cubeRoot*cubeRoot*3===vals.length)size=cubeRoot;
 }
 if(!size||vals.length<size*size*size*3)return null;
 return {title,size,domMin,domMax,data:new Float32Array(vals.slice(0,size*size*size*3))};
}

// Built-in Cinema 3D LUT Generators (true analytical 17^3 color transforms)
const BUILTIN_LUTS=[
 {id:'kodak2383', name:'Kodak 2383 Print', sub:'Cinema Film', fn:(r,g,b)=>{
  // Classic 2383 S-curve + warm highlights + cyan-teal shadows
  const sc=v=>v*v*(3-2*v);
  let nr=lerp(r,sc(r),0.45),ng=lerp(g,sc(g),0.42),nb=lerp(b,sc(b),0.48);
  const lum=0.299*nr+0.587*ng+0.114*nb;
  const sh=clamp(1-lum*1.6,0,1),hi=clamp((lum-0.45)*1.7,0,1);
  nr=clamp(nr-sh*0.045+hi*0.055,0,1);
  ng=clamp(ng+sh*0.015+hi*0.025,0,1);
  nb=clamp(nb+sh*0.055-hi*0.045,0,1);
  return [nr,ng,nb];
 }},
 {id:'fuji3513', name:'Fuji 3513 Teal/Org', sub:'Blockbuster', fn:(r,g,b)=>{
  const lum=0.299*r+0.587*g+0.114*b;
  const sh=clamp(1-lum*1.45,0,1),hi=clamp((lum-0.35)*1.5,0,1);
  const nr=clamp(Math.pow(r,0.94)-sh*0.07+hi*0.08,0,1);
  const ng=clamp(Math.pow(g,0.98)+sh*0.03+hi*0.02,0,1);
  const nb=clamp(Math.pow(b,1.04)+sh*0.09-hi*0.08,0,1);
  return [nr,ng,nb];
 }},
 {id:'arri709', name:'Arri Alexa 709', sub:'Filmic DR', fn:(r,g,b)=>{
  const roll=v=>clamp(v/(0.18+v*0.92)*1.08,0,1);
  const nr=lerp(r,roll(r),0.55),ng=lerp(g,roll(g),0.55),nb=lerp(b,roll(b),0.55);
  return [clamp(nr*1.03,0,1),clamp(ng*1.01,0,1),clamp(nb*0.98,0,1)];
 }},
 {id:'bleach', name:'Bleach Bypass', sub:'Silver Retention', fn:(r,g,b)=>{
  const l=0.299*r+0.587*g+0.114*b;
  const c=v=>clamp((v-0.5)*1.38+0.5,0,1);
  return [c(lerp(r,l,0.52)),c(lerp(g,l,0.54)),c(lerp(b,l,0.48)+0.015)];
 }},
 {id:'tokyo', name:'Tokyo Night Neon', sub:'Cyber Indigo', fn:(r,g,b)=>{
  const lum=0.299*r+0.587*g+0.114*b;
  const sh=clamp(1-lum*1.5,0,1);
  return [
   clamp(r*1.06+sh*0.04,0,1),
   clamp(g*0.95+sh*0.02,0,1),
   clamp(b*1.12+sh*0.10,0,1)
  ];
 }},
 {id:'editorial', name:'Warm Editorial', sub:'Magazine Matte', fn:(r,g,b)=>{
  const lift=v=>0.045+v*0.92;
  return [clamp(lift(r)*1.05,0,1),clamp(lift(g)*1.01,0,1),clamp(lift(b)*0.92,0,1)];
 }},
 {id:'trix', name:'Tri-X 400 Silver', sub:'Classic B&W', fn:(r,g,b)=>{
  const l=clamp(0.35*r+0.52*g+0.13*b,0,1);
  const s=clamp(0.03+Math.pow(l,1.12)*0.95,0,1);
  return [s,s*0.995,s*0.98];
 }},
 {id:'golden', name:'Golden Kodak', sub:'Sunset Glow', fn:(r,g,b)=>{
  return [clamp(Math.pow(r,0.88)*1.06,0,1),clamp(Math.pow(g,0.95)*1.02,0,1),clamp(Math.pow(b,1.12)*0.90,0,1)];
 }}
];

const builtLutCache=new Map();
function getBuiltinCube(id,size=17){
 const key=id+'_'+size;
 if(builtLutCache.has(key))return builtLutCache.get(key);
 const def=BUILTIN_LUTS.find(x=>x.id===id)||BUILTIN_LUTS[0];
 const data=new Float32Array(size*size*size*3);
 let p=0;
 // Standard Iridas .cube order: R fastest, then G, then B
 for(let bi=0;bi<size;bi++){
  const b=bi/(size-1);
  for(let gi=0;gi<size;gi++){
   const g=gi/(size-1);
   for(let ri=0;ri<size;ri++){
    const r=ri/(size-1);
    const [or,og,ob]=def.fn(r,g,b);
    data[p++]=or;data[p++]=og;data[p++]=ob;
   }
  }
 }
 const lut={title:def.name,size,domMin:[0,0,0],domMax:[1,1,1],data};
 builtLutCache.set(key,lut);
 return lut;
}

function getActiveLut(){
 if(state.activeLutId==='custom'&&state.customLut)return state.customLut;
 return getBuiltinCube(state.activeLutId,17);
}

function sampleLutTrilinear(lut,r,g,b){
 const S=lut.size,maxI=S-1,d=lut.data;
 const x=clamp(r,0,1)*maxI,y=clamp(g,0,1)*maxI,z=clamp(b,0,1)*maxI;
 const x0=x|0,y0=y|0,z0=z|0;
 const x1=x0<maxI?x0+1:maxI,y1=y0<maxI?y0+1:maxI,z1=z0<maxI?z0+1:maxI;
 const fx=x-x0,fy=y-y0,fz=z-z0;
 const idx=(ri,gi,bi)=>((bi*S+gi)*S+ri)*3;

 const i000=idx(x0,y0,z0),i100=idx(x1,y0,z0),i010=idx(x0,y1,z0),i110=idx(x1,y1,z0);
 const i001=idx(x0,y0,z1),i101=idx(x1,y0,z1),i011=idx(x0,y1,z1),i111=idx(x1,y1,z1);

 const out=[0,0,0];
 for(let c=0;c<3;c++){
  const c00=d[i000+c]*(1-fx)+d[i100+c]*fx;
  const c10=d[i010+c]*(1-fx)+d[i110+c]*fx;
  const c01=d[i001+c]*(1-fx)+d[i101+c]*fx;
  const c11=d[i011+c]*(1-fx)+d[i111+c]*fx;
  const c0=c00*(1-fy)+c10*fy;
  const c1=c01*(1-fy)+c11*fy;
  out[c]=c0*(1-fz)+c1*fz;
 }
 return out;
}

function applyLutToCanvas(lut,strengthPct){
 const mainCv=$('c');
 if(typeof base==='undefined'||!base||!mainCv||!mainCv.width){notify('Open a photo first to apply a 3D LUT');return}
 const st=clamp(strengthPct/100,0,1);
 if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));

 // Always work on a real HTMLCanvasElement (active layer if present, otherwise promote a clean LUT layer from #c)
 const useActive=!!(typeof active!=='undefined'&&active&&active.cv&&typeof active.cv.getContext==='function');
 const target=useActive?active.cv:(()=>{
  const cv=document.createElement('canvas');
  cv.width=typeof W==='number'&&W>0?W:mainCv.width;
  cv.height=typeof H==='number'&&H>0?H:mainCv.height;
  if(typeof render==='function')render(false);
  cv.getContext('2d').drawImage(mainCv,0,0,cv.width,cv.height);
  if(typeof draw==='function')draw(true);
  return cv;
 })();

 const g=target.getContext('2d');
 const im=g.getImageData(0,0,target.width,target.height),d=im.data;
 for(let i=0;i<d.length;i+=4){
  if(d[i+3]===0)continue;
  const r=d[i]/255,gr=d[i+1]/255,b=d[i+2]/255;
  const [lr,lg,lb]=sampleLutTrilinear(lut,r,gr,b);
  d[i]=clamp(Math.round(lerp(r,lr,st)*255),0,255);
  d[i+1]=clamp(Math.round(lerp(gr,lg,st)*255),0,255);
  d[i+2]=clamp(Math.round(lerp(b,lb,st)*255),0,255);
 }
 g.putImageData(im,0,0);

 if(useActive){
  active.d=g.getImageData(0,0,target.width,target.height);
 }else if(typeof layers!=='undefined'){
  const l={
   cv:target,d:g.getImageData(0,0,target.width,target.height),o:null,lk:false,sh:null,ol:null,
   x:target.width/2,y:target.height/2,s:1,r:0,op:1,bm:'source-over',
   fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,
   name:`3D LUT · ${lut.title}`
  };
  layers.push(l);
  if(typeof active!=='undefined')active=l;
 }
 if(typeof refreshLayers==='function')refreshLayers();
 if(typeof draw==='function')draw();
 setTimeout(renderScopes,60);
 notify(`Applied 3D LUT "${lut.title}" (${Math.round(strengthPct)}%)`,1600);
}

function exportActiveCubeFile(){
 const size=33;
 const lut=state.activeLutId==='custom'&&state.customLut?state.customLut:getBuiltinCube(state.activeLutId,size);
 const st=clamp(state.strength/100,0,1);
 const lines=[
  `# Created by Totone Studio v17.0.0`,
  `TITLE "${(lut.title||'Totone Look').replace(/"/g,'')}"`,
  `LUT_3D_SIZE ${size}`,
  `DOMAIN_MIN 0.0 0.0 0.0`,
  `DOMAIN_MAX 1.0 1.0 1.0`,
  ``
 ];
 for(let bi=0;bi<size;bi++){
  const b=bi/(size-1);
  for(let gi=0;gi<size;gi++){
   const g=gi/(size-1);
   for(let ri=0;ri<size;ri++){
    const r=ri/(size-1);
    const [lr,lg,lb]=sampleLutTrilinear(lut,r,g,b);
    const or=clamp(lerp(r,lr,st),0,1);
    const og=clamp(lerp(g,lg,st),0,1);
    const ob=clamp(lerp(b,lb,st),0,1);
    lines.push(`${or.toFixed(6)} ${og.toFixed(6)} ${ob.toFixed(6)}`);
   }
  }
 }
 const blob=new Blob([lines.join('\n')],{type:'text/plain'});
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);
 const slug=(lut.title||'totone-look').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 a.download=`${slug}-33.cube`;
 a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 notify(`Exported ${slug}-33.cube (DaVinci / Premiere / Lightroom ready!)`,1800);
}

/* ============================================================================
   3. UI BUILDER FOR #p-scopes
   ============================================================================ */
function buildScopesPanel(){
 const host=$('p-scopes');
 if(!host||host.dataset.built)return;
 host.dataset.built='1';

 host.innerHTML=`
  <div class="studio-sticky-bar">
   <div class="bar">
    <button type="button" class="pri" id="sc-apply-lut" style="flex:1">Apply 3D LUT</button>
    <button type="button" id="sc-export-cube">Export .cube</button>
   </div>
  </div>
  <div class="prod-head">
   <h3>Cinema Scopes &amp; 3D LUTs</h3>
   <div class="prod-subtabs" id="sc-mode-tabs" role="tablist">
    <button type="button" class="on" data-sc="parade">Parade</button>
    <button type="button" data-sc="wave">Wave</button>
    <button type="button" data-sc="vector">Vector</button>
    <button type="button" data-sc="hist">Hist</button>
   </div>
  </div>

  <div class="prod-stage-wrap" style="background:#090a0e">
   <canvas id="scope-lut-canvas" width="320" height="196" style="display:block;width:100%;height:auto"></canvas>
  </div>
  <div class="prod-row-lbl" style="margin:-2px 2px 8px">
   <span class="note" id="sc-clip-stats" style="margin:0;font-size:11px">Shadows Clip: 0.0% · Highlights Clip: 0.0%</span>
   <button type="button" id="sc-refresh" style="min-height:24px!important;padding:2px 8px!important;font-size:11px!important">Sync</button>
  </div>

  <div class="prod-card-box">
   <h4>3D .cube Cinema LUTs</h4>
   <div class="prod-grid" id="sc-lut-grid">
    ${BUILTIN_LUTS.map(l=>`<button type="button" class="prod-item${l.id===state.activeLutId?' on':''}" data-lut="${l.id}"><strong>${l.name}</strong><small>${l.sub}</small></button>`).join('')}
   </div>
   <div class="bar" style="margin:8px 0 4px">
    <button type="button" id="sc-import-cube" style="flex:1">Import Custom .cube LUT</button>
    <input type="file" id="sc-cube-file" accept=".cube,.CUBE,text/plain" hidden>
   </div>
   <p class="note" id="sc-custom-status" style="margin:4px 0 6px" hidden></p>
   <label>LUT Intensity <input type="range" id="sc-strength" min="5" max="100" value="${state.strength}"><output>${state.strength}%</output></label>
  </div>
 `;

 $('sc-mode-tabs')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-sc]');if(!b)return;
  state.scope=b.dataset.sc;
  $('sc-mode-tabs').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  renderScopes();
 });

 $('sc-refresh')?.addEventListener('click',()=>{renderScopes();notify('Synced live scopes',1000)});

 $('sc-lut-grid')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-lut]');if(!b)return;
  state.activeLutId=b.dataset.lut;
  $('sc-lut-grid').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
 });

 $('sc-strength')?.addEventListener('input',e=>{
  state.strength=Number(e.target.value);
  if(e.target.nextElementSibling)e.target.nextElementSibling.value=state.strength+'%';
 });

 $('sc-apply-lut')?.addEventListener('click',()=>applyLutToCanvas(getActiveLut(),state.strength));
 $('sc-export-cube')?.addEventListener('click',exportActiveCubeFile);
 $('sc-import-cube')?.addEventListener('click',()=>$('sc-cube-file')?.click());

 $('sc-cube-file')?.addEventListener('change',async e=>{
  const f=e.target.files?.[0];if(!f)return;
  const txt=await f.text();
  const parsed=parseCubeText(txt,f.name.replace(/\.cube$/i,''));
  if(!parsed){notify('Could not parse .cube LUT file — check 3D LUT format',2200);return}
  state.customLut=parsed;
  state.activeLutId='custom';
  $('sc-lut-grid')?.querySelectorAll('button').forEach(x=>x.classList.remove('on'));
  const st=$('sc-custom-status');
  if(st){st.hidden=false;st.textContent=`Loaded custom ${parsed.size}³ LUT: "${parsed.title}"`}
  notify(`Imported ${parsed.size}³ .cube LUT "${parsed.title}"`,1700);
  e.target.value='';
 });

 renderScopes();
}

// Auto-sync scopes when user clicks Scopes tab or after edits
let scopeTimer=null;
function scheduleScopeSync(){
 if(!$('p-scopes')?.classList.contains('on'))return;
 clearTimeout(scopeTimer);
 scopeTimer=setTimeout(renderScopes,140);
}

window._totoneScopes={
 refresh:renderScopes,
 applyLut:applyLutToCanvas,
 importCubeText:(txt,name)=>{
  const p=parseCubeText(txt,name);
  if(p){state.customLut=p;state.activeLutId='custom';notify(`Loaded ${p.size}³ LUT: ${p.title}`,1600)}
  return p;
 },
 getBuiltinCube
};

function init(){
 buildScopesPanel();
 document.querySelectorAll('.tabs button[data-t="scopes"]').forEach(btn=>{
  btn.addEventListener('click',()=>{buildScopesPanel();setTimeout(renderScopes,50)});
 });
 window.addEventListener('totone:rendered',scheduleScopeSync);
 // Hook into global draw lightly if present
 setTimeout(()=>{
  if(typeof window.draw==='function'&&!window.draw._scopesWrapped){
   const orig=window.draw;
   window.draw=function(...args){
    const r=orig.apply(this,args);
    scheduleScopeSync();
    return r;
   };
   window.draw._scopesWrapped=true;
  }
 },600);
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();
