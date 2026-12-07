/* Totone v12.0.0 - ASCII Studio (Complete artkit.cc/asciikit Engine + All PRO Features Free & More)
   - Inputs: Current Canvas, Upload Image, Upload Video (Free!), Live Webcam, Built-in Demo Art
   - 14 Character Sequences (Standard, Blocks, Simple, Binary, Dense, Minimal, Retro, Symbols, Braille 2x4, Dots, Matrix, Code, Box, Custom)
   - 6 Fonts, Font Scale, Cell Size, Character Spacing, Line Height, Bold
   - Contrast, Brightness, Invert, Overlay Original (Opacity, Blur, Blend), Sobel Edge Detection (Threshold + Edge Only/Boost),
     Dithering (Floyd-Steinberg, Ordered Bayer, Atkinson), CRT Glow & Scanlines
   - ALL Color Features Unlocked: Original Color, 19 Vivid Swatches + Custom, Background Color + Transparent BG,
     Char Background Fill, Tone Color Map (10 Ramps + Custom 2-Stop)
   - 10 Built-in Presets + Local Save/Load Custom Presets (no account required)
   - Exports: Apply as Layer, Fill Canvas, High-Res PNG, Vector SVG, Plain TXT, Copy Text, Standalone HTML, WebM Video */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const notify=(m,ms=1500)=>{if(typeof showToast==='function')showToast(m,ms)};
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

const CHAR_SETS={
 standard:' .:-=+*#%@',
 blocks:' ░▒▓█',
 simple:' .:+*#@',
 binary:'01',
 dense:" .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
 minimal:' .:-=',
 retro:' .oO0@#',
 symbols:' ·•°*+×÷=≠≈∞§¶#',
 braille:'braille',
 dots:' ·•●◉',
 matrix:' ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ01',
 code:' {}[]()<>=+-*/;:#',
 box:' ╴╶─│┌┐└┘├┤┬┴┼█'
};

const SWATCHES=[
 '#ffffff','#000000','#00ffff','#00ff7f','#39ff14','#7cfc00','#ffd700','#ff6b00',
 '#ff1493','#ff00ff','#ff4500','#ff003c','#a020f0','#9400d3','#00bfff','#00a8ff',
 '#e6fb04','#fc00ff','#ff66cc'
];

const TONE_RAMPS={
 matrix:['#021a08','#0b6b28','#39ff14','#ccffd8'],
 cyber:['#0b0628','#6d28d9','#ec4899','#22d3ee'],
 amber:['#180900','#92400e','#f59e0b','#fef3c7'],
 thermal:['#09041c','#5b21b6','#dc2626','#facc15','#ffffff'],
 infrared:['#0f0226','#be185d','#fb7185','#ffffff'],
 sunset:['#1c0d2e','#b45309','#f97316','#fde68a'],
 vapor:['#1a0b3d','#8b5cf6','#f472b6','#67e8f9'],
 ice:['#061428','#0284c7','#7dd3fc','#f0f9ff'],
 ink:['#141418','#52525b','#a1a1aa','#f5f3ee'],
 custom:null
};

const BUILTIN_PRESETS=[
 {id:'binary-edge',name:'Binary Edge',cfg:{seq:'binary',font:'monospace',scale:1.0,cell:11,space:1.0,lh:1.2,con:1.0,bri:0,inv:false,ovOn:true,ovOp:100,ovBlur:0,ovBlend:'source-over',edgeOn:true,edgeTh:30,edgeMode:'only',dither:'none',glow:0,scan:0,origCol:false,fg:'#ffffff',bg:'#000000',bgTrans:false,charBgOn:false,toneOn:false}},
 {id:'classic-term',name:'Classic ASCII',cfg:{seq:'standard',font:'monospace',scale:1.0,cell:10,space:1.0,lh:1.15,con:1.15,bri:0,inv:false,ovOn:false,ovOp:0,ovBlur:0,ovBlend:'source-over',edgeOn:false,edgeTh:30,edgeMode:'only',dither:'none',glow:0,scan:0,origCol:false,fg:'#e4e4ea',bg:'#09090b',bgTrans:false,charBgOn:false,toneOn:false}},
 {id:'matrix-rain',name:'Matrix Code',cfg:{seq:'matrix',font:'Consolas,monospace',scale:1.05,cell:11,space:1.0,lh:1.15,con:1.2,bri:0.05,inv:false,ovOn:true,ovOp:22,ovBlur:15,ovBlend:'source-over',edgeOn:false,edgeTh:30,edgeMode:'only',dither:'none',glow:35,scan:28,origCol:false,fg:'#39ff14',bg:'#020a04',bgTrans:false,charBgOn:false,toneOn:true,toneRamp:'matrix'}},
 {id:'braille-fine',name:'Braille Fine',cfg:{seq:'braille',font:'monospace',scale:1.0,cell:10,space:0.9,lh:1.05,con:1.25,bri:0,inv:false,ovOn:false,ovOp:0,ovBlur:0,ovBlend:'source-over',edgeOn:false,edgeTh:30,edgeMode:'only',dither:'floyd',glow:0,scan:0,origCol:false,fg:'#f2f2f5',bg:'#0d0d10',bgTrans:false,charBgOn:false,toneOn:false}},
 {id:'color-blocks',name:'Color Blocks',cfg:{seq:'blocks',font:'monospace',scale:1.05,cell:11,space:0.95,lh:1.0,con:1.1,bri:0.05,inv:false,ovOn:false,ovOp:0,ovBlur:0,ovBlend:'source-over',edgeOn:false,edgeTh:30,edgeMode:'only',dither:'bayer',glow:0,scan:0,origCol:true,fg:'#ffffff',bg:'#0a0a0d',bgTrans:false,charBgOn:true,charBgMode:'source',toneOn:false}},
 {id:'cyber-thermal',name:'Cyber Thermal',cfg:{seq:'dense',font:'Consolas,monospace',scale:0.95,cell:9,space:0.95,lh:1.1,con:1.25,bri:0,inv:false,ovOn:false,ovOp:0,ovBlur:0,ovBlend:'source-over',edgeOn:false,edgeTh:30,edgeMode:'only',dither:'none',glow:20,scan:18,origCol:false,fg:'#00ffff',bg:'#070414',bgTrans:false,charBgOn:false,toneOn:true,toneRamp:'thermal'}},
 {id:'amber-crt',name:'Amber CRT',cfg:{seq:'retro',font:'"Courier New",monospace',scale:1.0,cell:10,space:1.0,lh:1.15,con:1.2,bri:0.05,inv:false,ovOn:false,ovOp:0,ovBlur:0,ovBlend:'source-over',edgeOn:false,edgeTh:30,edgeMode:'only',dither:'atkinson',glow:40,scan:36,origCol:false,fg:'#ffd700',bg:'#120800',bgTrans:false,charBgOn:false,toneOn:true,toneRamp:'amber'}},
 {id:'neon-edges',name:'Neon Wireframe',cfg:{seq:'symbols',font:'monospace',scale:1.05,cell:11,space:1.0,lh:1.15,con:1.15,bri:0,inv:false,ovOn:true,ovOp:30,ovBlur:20,ovBlend:'source-over',edgeOn:true,edgeTh:26,edgeMode:'only',dither:'none',glow:45,scan:16,origCol:false,fg:'#00ffff',bg:'#06050e',bgTrans:false,charBgOn:false,toneOn:true,toneRamp:'cyber'}},
 {id:'editorial-ink',name:'Editorial Ink',cfg:{seq:'dense',font:'"Courier New",monospace',scale:0.95,cell:9,space:0.95,lh:1.1,con:1.25,bri:0.05,inv:true,ovOn:false,ovOp:0,ovBlur:0,ovBlend:'source-over',edgeOn:false,edgeTh:30,edgeMode:'only',dither:'atkinson',glow:0,scan:0,origCol:false,fg:'#141418',bg:'#f3f0e8',bgTrans:false,charBgOn:false,toneOn:false}},
 {id:'trans-overlay',name:'Transparent Art',cfg:{seq:'standard',font:'monospace',scale:1.0,cell:11,space:1.0,lh:1.15,con:1.15,bri:0,inv:false,ovOn:false,ovOp:0,ovBlur:0,ovBlend:'source-over',edgeOn:true,edgeTh:28,edgeMode:'only',dither:'none',glow:0,scan:0,origCol:true,fg:'#ffffff',bg:'#000000',bgTrans:true,charBgOn:false,toneOn:false}}
];

const USER_PRESET_KEY='totone_ascii_presets_v1';
let savedPresets=[];
try{savedPresets=JSON.parse(localStorage.getItem(USER_PRESET_KEY)||'[]')||[]}catch{savedPresets=[]}
function persistPresets(){try{localStorage.setItem(USER_PRESET_KEY,JSON.stringify(savedPresets))}catch{}}

const state={
 sourceMode:'canvas', // 'canvas' | 'image' | 'video' | 'webcam'
 fitMode:'cover', // 'cover' | 'contain'
 seq:'binary',
 customSeq:'.:-=+*#%@',
 font:'monospace',
 scale:1.0,
 cell:11,
 space:1.0,
 lh:1.2,
 bold:false,
 con:1.0,
 bri:0.0,
 inv:false,
 ovOn:true,
 ovOp:100,
 ovBlur:0,
 ovBlend:'source-over',
 edgeOn:true,
 edgeTh:30,
 edgeMode:'only', // 'only' | 'boost'
 dither:'none', // 'none' | 'floyd' | 'bayer' | 'atkinson'
 glow:0,
 scan:0,
 origCol:false,
 fg:'#ffffff',
 bg:'#000000',
 bgTrans:false,
 charBgOn:false,
 charBgMode:'solid', // 'solid' | 'source'
 charBgCol:'#1a1a22',
 toneOn:false,
 toneRamp:'cyber',
 toneC1:'#3b82f6',
 toneC2:'#f472b6'
};
const INITIAL_STATE={...state};

let uploadedImg=null;
let videoEl=null;
let videoUrl=null;
let webcamStream=null;
let demoCanvas=null;
let loopRAF=0;
let renderTimer=0;
let lastPlainText='';
let lastRenderCols=0,lastRenderRows=0;
let mediaRecorder=null;
let isRecording=false;
let overlayVisible=false;

// Offscreen scratch canvases reused every frame (zero GC thrash!)
const sampleCv=document.createElement('canvas');
const sampleCtx=sampleCv.getContext('2d',{willReadFrequently:true});
const ovBlurCv=document.createElement('canvas');
const ovBlurCtx=ovBlurCv.getContext('2d');

const BAYER4=[
 [0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]
];

function hexToRgb(h){
 if(!h||h[0]!=='#')return [255,255,255];
 let s=h.slice(1);
 if(s.length===3)s=s[0]+s[0]+s[1]+s[1]+s[2]+s[2];
 return [parseInt(s.slice(0,2),16)||0,parseInt(s.slice(2,4),16)||0,parseInt(s.slice(4,6),16)||0];
}

function sampleRamp(t,stops){
 const cl=Math.max(0,Math.min(1,t));
 const f=cl*(stops.length-1),i=Math.min(stops.length-2,Math.floor(f)),u=f-i;
 const a=stops[i],b=stops[i+1];
 return [Math.round(a[0]+(b[0]-a[0])*u),Math.round(a[1]+(b[1]-a[1])*u),Math.round(a[2]+(b[2]-a[2])*u)];
}

function getDemoCanvas(){
 if(demoCanvas)return demoCanvas;
 const cv=document.createElement('canvas');
 cv.width=960;cv.height=720;
 const g=cv.getContext('2d');
 // Rich high-contrast editorial portrait-sculpture + sky + halo composition so edge detection & ASCII shine immediately!
 const sky=g.createLinearGradient(0,0,0,720);
 sky.addColorStop(0,'#273957');sky.addColorStop(0.55,'#7fa1b8');sky.addColorStop(1,'#e2c499');
 g.fillStyle=sky;g.fillRect(0,0,960,720);
 // Golden sun halo
 g.strokeStyle='rgba(255,243,210,0.9)';g.lineWidth=6;
 g.beginPath();g.arc(480,260,175,0,Math.PI*2);g.stroke();
 // Dramatic mountain / cloud ridges
 g.fillStyle='#3b4a5e';
 g.beginPath();g.moveTo(0,540);g.quadraticCurveTo(220,410,440,510);g.quadraticCurveTo(720,400,960,520);g.lineTo(960,720);g.lineTo(0,720);g.closePath();g.fill();
 // Sculptural silhouette + sunlit highlights
 const orb=g.createRadialGradient(435,235,24,480,280,150);
 orb.addColorStop(0,'#fff7e6');orb.addColorStop(0.45,'#d49b6a');orb.addColorStop(0.82,'#5e3424');orb.addColorStop(1,'#1e1318');
 g.fillStyle=orb;g.beginPath();g.arc(480,280,145,0,Math.PI*2);g.fill();
 // Drapery shoulders
 const body=g.createLinearGradient(250,410,710,720);
 body.addColorStop(0,'#1b2130');body.addColorStop(0.5,'#c69362');body.addColorStop(1,'#181820');
 g.fillStyle=body;
 g.beginPath();g.moveTo(210,720);g.quadraticCurveTo(320,430,480,430);g.quadraticCurveTo(640,430,750,720);g.closePath();g.fill();
 // Crisp botanical fronds on right for intricate Sobel edges
 g.strokeStyle='#f7ead2';g.lineWidth=5;
 for(let i=0;i<7;i++){
  g.beginPath();g.moveTo(640,580-i*26);g.quadraticCurveTo(730,520-i*34,820-i*12,420-i*28);g.stroke();
 }
 demoCanvas=cv;
 return cv;
}

function getActiveSource(){
 if(state.sourceMode==='webcam'&&videoEl&&videoEl.readyState>=2)return {el:videoEl,w:videoEl.videoWidth||640,h:videoEl.videoHeight||480,live:true};
 if(state.sourceMode==='video'&&videoEl&&videoEl.readyState>=2)return {el:videoEl,w:videoEl.videoWidth||640,h:videoEl.videoHeight||360,live:true};
 if(state.sourceMode==='image'&&uploadedImg)return {el:uploadedImg,w:uploadedImg.naturalWidth||uploadedImg.width,h:uploadedImg.naturalHeight||uploadedImg.height,live:false};
 if(typeof base!=='undefined'&&base&&typeof c!=='undefined'&&c.width&&c.height)return {el:c,w:c.width,h:c.height,live:false};
 const d=getDemoCanvas();
 return {el:d,w:d.width,h:d.height,live:false};
}

function drawSourceFitted(ctx,src,outW,outH){
 const sw=src.w,sh=src.h;
 if(!sw||!sh)return;
 const scale=state.fitMode==='contain'?Math.min(outW/sw,outH/sh):Math.max(outW/sw,outH/sh);
 const dw=sw*scale,dh=sh*scale,dx=(outW-dw)/2,dy=(outH-dh)/2;
 ctx.drawImage(src.el,dx,dy,dw,dh);
}

/* =====================================================================
   CORE ASCII RENDERER (60FPS CANVAS + SOBEL EDGES + BRAILLE + DITHERING)
   ===================================================================== */
function renderAsciiToCanvas(outCv,targetW,targetH,captureText=false){
 const src=getActiveSource();
 if(!src||!outCv)return;
 const outW=Math.max(160,Math.round(targetW));
 const outH=Math.max(120,Math.round(targetH));
 if(outCv.width!==outW||outCv.height!==outH){outCv.width=outW;outCv.height=outH}
 const g=outCv.getContext('2d');
 g.clearRect(0,0,outW,outH);

 // 1. Background fill (unless Transparent BG is checked)
 if(!state.bgTrans){
  g.fillStyle=state.bg;
  g.fillRect(0,0,outW,outH);
 }

 // 2. Overlay Original behind ASCII characters (iconic ASCIIKit signature feature!)
 if(state.ovOn&&state.ovOp>0){
  g.save();
  g.globalAlpha=Math.max(0,Math.min(1,state.ovOp/100));
  if(state.ovBlur>0){
   if(ovBlurCv.width!==outW||ovBlurCv.height!==outH){ovBlurCv.width=outW;ovBlurCv.height=outH}
   ovBlurCtx.clearRect(0,0,outW,outH);
   ovBlurCtx.filter=`blur(${(state.ovBlur*0.24).toFixed(1)}px)`;
   drawSourceFitted(ovBlurCtx,src,outW,outH);
   ovBlurCtx.filter='none';
   g.drawImage(ovBlurCv,0,0);
  }else{
   drawSourceFitted(g,src,outW,outH);
  }
  g.restore();
 }

 // 3. Compute character grid geometry
 const baseCell=Math.max(4,Math.min(32,state.cell));
 const fontPx=Math.max(5,baseCell*state.scale);
 const stepX=Math.max(4,fontPx*0.62*state.space);
 const stepY=Math.max(4,fontPx*state.lh);
 const cols=Math.max(8,Math.min(260,Math.floor(outW/stepX)));
 const rows=Math.max(6,Math.min(200,Math.floor(outH/stepY)));
 lastRenderCols=cols;lastRenderRows=rows;

 const isBraille=state.seq==='braille';
 const smpW=isBraille?cols*2:cols;
 const smpH=isBraille?rows*4:rows;
 if(sampleCv.width!==smpW||sampleCv.height!==smpH){sampleCv.width=smpW;sampleCv.height=smpH}
 sampleCtx.clearRect(0,0,smpW,smpH);
 drawSourceFitted(sampleCtx,src,smpW,smpH);
 const imgData=sampleCtx.getImageData(0,0,smpW,smpH).data;

 // 4. Compute luminance buffer with Contrast, Brightness & Invert
 const lum=new Float32Array(smpW*smpH);
 const briOff=state.bri*255;
 for(let i=0,p=0;i<lum.length;i++,p+=4){
  let l=imgData[p]*0.299+imgData[p+1]*0.587+imgData[p+2]*0.114;
  l=(l-128)*state.con+128+briOff;
  if(state.inv)l=255-l;
  lum[i]=l<0?0:l>255?255:l;
 }

 // 5. Optional Dithering (Floyd-Steinberg / Ordered Bayer / Atkinson)
 if(state.dither==='bayer'){
  for(let y=0;y<smpH;y++)for(let x=0;x<smpW;x++){
   const idx=y*smpW+x;
   const t=(BAYER4[y&3][x&3]/16-0.5)*76;
   lum[idx]=Math.max(0,Math.min(255,lum[idx]+t));
  }
 }else if(state.dither==='floyd'||state.dither==='atkinson'){
  const levels=isBraille?2:Math.max(2,getActiveRamp().length);
  const step=255/(levels-1);
  for(let y=0;y<smpH;y++)for(let x=0;x<smpW;x++){
   const idx=y*smpW+x,old=lum[idx];
   const q=Math.round(old/step)*step,err=old-q;
   lum[idx]=q;
   if(state.dither==='floyd'){
    if(x+1<smpW)lum[idx+1]+=err*7/16;
    if(y+1<smpH){
     if(x>0)lum[idx+smpW-1]+=err*3/16;
     lum[idx+smpW]+=err*5/16;
     if(x+1<smpW)lum[idx+smpW+1]+=err/16;
    }
   }else{
    const e=err/8;
    if(x+1<smpW)lum[idx+1]+=e;
    if(x+2<smpW)lum[idx+2]+=e;
    if(y+1<smpH){
     if(x>0)lum[idx+smpW-1]+=e;
     lum[idx+smpW]+=e;
     if(x+1<smpW)lum[idx+smpW+1]+=e;
    }
    if(y+2<smpH)lum[idx+smpW*2]+=e;
   }
  }
 }

 // 6. Optional Sobel Edge Detection (iconic ASCIIKit edge art!)
 let edges=null;
 if(state.edgeOn){
  edges=new Float32Array(smpW*smpH);
  for(let y=1;y<smpH-1;y++)for(let x=1;x<smpW-1;x++){
   const tl=lum[(y-1)*smpW+x-1],tc=lum[(y-1)*smpW+x],tr=lum[(y-1)*smpW+x+1];
   const ml=lum[y*smpW+x-1],mr=lum[y*smpW+x+1];
   const bl=lum[(y+1)*smpW+x-1],bc0=lum[(y+1)*smpW+x],br=lum[(y+1)*smpW+x+1];
   const gx=-tl-2*ml-bl+tr+2*mr+br;
   const gy=-tl-2*tc-tr+bl+2*bc0+br;
   edges[y*smpW+x]=Math.min(255,Math.hypot(gx,gy)*0.45);
  }
 }

 const ramp=getActiveRamp();
 const rampLen=ramp.length;
 const toneStops=state.toneOn?(state.toneRamp==='custom'?[hexToRgb(state.toneC1),hexToRgb(state.toneC2)]:(TONE_RAMPS[state.toneRamp]||TONE_RAMPS.cyber).map(hexToRgb)):null;
 const edgeCutoff=(100-state.edgeTh)*1.8; // Higher threshold slider -> shows more edge detail cleanly (0..100%)

 g.save();
 g.globalCompositeOperation=state.ovBlend||'source-over';
 g.font=`${state.bold?'700 ':'500 '}${fontPx.toFixed(1)}px ${state.font}`;
 g.textBaseline='top';
 g.textAlign='left';
 if(state.glow>0){
  g.shadowColor=state.origCol?'rgba(255,255,255,0.65)':state.fg;
  g.shadowBlur=Math.round(state.glow*0.24);
 }

 const offX=(outW-cols*stepX)/2;
 const offY=(outH-rows*stepY)/2;
 const textLines=captureText?[]:null;

 for(let r=0;r<rows;r++){
  let line='';
  const py=offY+r*stepY;
  for(let col=0;col<cols;col++){
   const px=offX+col*stepX;
   let ch=' ';
   let cellLum=0,sr=255,sg=255,sb=255,sa=255;

   if(isBraille){
    // Real 2x4 dot-matrix Unicode Braille (U+2800..U+28FF)
    const dotBits=[[0,0,1],[0,1,2],[0,2,4],[1,0,8],[1,1,16],[1,2,32],[0,3,64],[1,3,128]];
    let mask=0,sumL=0,sumR=0,sumG=0,sumB=0,maxE=0;
    for(const [dx,dy,bit] of dotBits){
     const sx=col*2+dx,sy=r*4+dy,si=sy*smpW+sx,pi=si*4;
     const lv=lum[si];
     sumL+=lv;sumR+=imgData[pi];sumG+=imgData[pi+1];sumB+=imgData[pi+2];
     if(edges&&edges[si]>maxE)maxE=edges[si];
     const activeDot=state.edgeOn&&state.edgeMode==='only'?(edges&&edges[si]>=edgeCutoff):(lv>=122);
     if(activeDot)mask|=bit;
    }
    cellLum=sumL/8;sr=sumR/8;sg=sumG/8;sb=sumB/8;
    if(state.edgeOn&&state.edgeMode==='only'&&maxE<edgeCutoff){if(captureText)line+=' ';continue}
    ch=String.fromCharCode(0x2800+mask);
    if(mask===0){if(captureText)line+=' ';continue}
   }else{
    const si=r*smpW+col,pi=si*4;
    cellLum=lum[si];sr=imgData[pi];sg=imgData[pi+1];sb=imgData[pi+2];sa=imgData[pi+3];
    if(sa<12){if(captureText)line+=' ';continue}
    let val=cellLum;
    if(edges){
     const ev=edges[si];
     if(state.edgeMode==='only'){
      if(ev<edgeCutoff){if(captureText)line+=' ';continue}
      val=Math.min(255,cellLum*0.65+ev*0.55);
     }else{
      val=Math.min(255,cellLum+ev*0.65);
     }
    }
    const ci=Math.min(rampLen-1,Math.max(0,Math.floor((val/255)*rampLen)));
    ch=ramp[ci];
    if(ch===' '&&!state.charBgOn){if(captureText)line+=' ';continue}
   }

   if(captureText)line+=ch;

   // Optional Char Background fill (PRO feature in ASCIIKit, 100% free in Totone!)
   if(state.charBgOn){
    g.fillStyle=state.charBgMode==='source'?`rgb(${sr|0},${sg|0},${sb|0})`:state.charBgCol;
    g.fillRect(px,py,Math.ceil(stepX)+0.5,Math.ceil(stepY)+0.5);
   }

   // Character Color: Tone Color Map > Original Source Color > Selected Swatch Color
   if(toneStops){
    const rgb=sampleRamp(cellLum/255,toneStops);
    g.fillStyle=`rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
   }else if(state.origCol){
    g.fillStyle=`rgb(${sr|0},${sg|0},${sb|0})`;
   }else{
    g.fillStyle=state.fg;
   }
   g.fillText(ch,px,py);
  }
  if(captureText)textLines.push(line);
 }
 g.restore();

 // 7. Optional CRT Scanlines finish
 if(state.scan>0){
  g.save();
  g.fillStyle=`rgba(0,0,0,${(state.scan/100*0.48).toFixed(2)})`;
  for(let y=0;y<outH;y+=3)g.fillRect(0,y,outW,1);
  g.restore();
 }

 if(captureText)lastPlainText=textLines.join('\n');
}

function getActiveRamp(){
 if(state.seq==='custom'){
  const s=state.customSeq||' .:-=+*#%@';
  return s.length?s:' .:-=+*#%@';
 }
 return CHAR_SETS[state.seq]||CHAR_SETS.binary;
}

/* =====================================================================
   STAGE PREVIEW OVERLAY & LIVE VIDEO / WEBCAM LOOP
   ===================================================================== */
function getPreviewTargetSize(){
 const src=getActiveSource();
 const maxW=1080,maxH=820;
 const r=src.w/Math.max(1,src.h);
 let w=Math.min(maxW,Math.max(540,src.w));
 let h=Math.round(w/r);
 if(h>maxH){h=maxH;w=Math.round(h*r)}
 return [w,h];
}

function renderPreviewNow(captureText=false){
 const cv=$('asc-preview');
 if(!cv)return;
 const [w,h]=getPreviewTargetSize();
 renderAsciiToCanvas(cv,w,h,captureText);
 const st=$('asc-stage-stats');
 if(st)st.textContent=`${lastRenderCols} x ${lastRenderRows} chars / ${state.seq.toUpperCase()}`;
}

function schedulePreview(){
 if(!overlayVisible)return;
 clearTimeout(renderTimer);
 renderTimer=setTimeout(()=>renderPreviewNow(false),16);
}

function startLiveLoop(){
 stopLiveLoop();
 const tick=()=>{
  if(!overlayVisible||(state.sourceMode!=='video'&&state.sourceMode!=='webcam')){loopRAF=0;return}
  renderPreviewNow(false);
  loopRAF=requestAnimationFrame(tick);
 };
 loopRAF=requestAnimationFrame(tick);
}
function stopLiveLoop(){
 if(loopRAF){cancelAnimationFrame(loopRAF);loopRAF=0}
}
function stopWebcam(){
 if(webcamStream){webcamStream.getTracks().forEach(t=>t.stop());webcamStream=null}
}

function showAsciiStage(show=true){
 const ov=$('asc-stage-overlay');if(!ov)return;
 overlayVisible=!!show;
 ov.hidden=!overlayVisible;
 if(overlayVisible){
  // Hide mosaic overlay if open so they don't stack
  const mos=$('mos-stage-overlay');if(mos)mos.hidden=true;
  renderPreviewNow(true);
  if(state.sourceMode==='video'||state.sourceMode==='webcam')startLiveLoop();
 }else{
  stopLiveLoop();
 }
}
window._totoneOpenAsciiStudio=(launchStage=true)=>{
 document.querySelector('#cat-tabs [data-cat="fx"]')?.click();
 document.querySelector('.tabs [data-t="ascii"]')?.click();
 if(launchStage)showAsciiStage(true);
};

/* =====================================================================
   EXPORTS (APPLY TO CANVAS, PNG, SVG, TXT, COPY, HTML, WEBM VIDEO)
   ===================================================================== */
function renderFullResCanvas(captureText=false){
 const src=getActiveSource();
 const scale=Math.min(1,1600/Math.max(src.w,src.h));
 const outW=Math.max(400,Math.round(src.w*scale));
 const outH=Math.max(300,Math.round(src.h*scale));
 const cv=document.createElement('canvas');
 renderAsciiToCanvas(cv,outW,outH,captureText);
 return cv;
}

function applyAsciiToMainCanvas(asBase=false){
 const outCv=renderFullResCanvas(false);
 if(typeof base==='undefined'||!base||asBase){
  const im=outCv.getContext('2d').getImageData(0,0,outCv.width,outCv.height);
  if(typeof loadImageData==='function')loadImageData(im,'ASCII Art');
  else if(typeof c!=='undefined'){
   if(typeof pushU==='function'&&base)pushU(documentUndo());
   W=outCv.width;H=outCv.height;c.width=W;c.height=H;
   base=im;orig=new ImageData(new Uint8ClampedArray(im.data),W,H);
   c.style.display='block';if($('empty'))$('empty').style.display='none';
   if(typeof draw==='function')draw();
  }
  showAsciiStage(false);
  notify('Applied ASCII art to main canvas');
  return;
 }
 if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
 const d=outCv.getContext('2d').getImageData(0,0,outCv.width,outCv.height);
 const s=Math.min(W/outCv.width,H/outCv.height);
 const l={cv:outCv,d,o:null,lk:false,sh:null,ol:null,x:W/2,y:H/2,s,r:0,op:1,bm:'source-over',fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,name:'ASCII Art'};
 layers.push(l);active=l;
 if(typeof refreshLayers==='function')refreshLayers();
 if(typeof draw==='function')draw();
 showAsciiStage(false);
 notify('Added ASCII Art as a new layer');
}

function downloadBlobFile(blob,filename){
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download=filename;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),4000);
}

function exportAsciiPng(){
 const cv=renderFullResCanvas(false);
 cv.toBlob(b=>{if(b){downloadBlobFile(b,'totone-ascii.png');notify('Downloaded totone-ascii.png')}},'image/png');
}

function exportAsciiTxt(copyOnly=false){
 renderPreviewNow(true);
 if(copyOnly){
  navigator.clipboard?.writeText(lastPlainText).then(()=>notify('Copied ASCII text to clipboard')).catch(()=>notify('Clipboard copy blocked'));
  return;
 }
 downloadBlobFile(new Blob([lastPlainText],{type:'text/plain;charset=utf-8'}),'totone-ascii.txt');
 notify('Downloaded totone-ascii.txt');
}

function exportAsciiSvg(){
 renderPreviewNow(true);
 const lines=lastPlainText.split('\n');
 const fontPx=Math.max(8,Math.round(state.cell*state.scale));
 const lineH=Math.round(fontPx*state.lh);
 const charW=fontPx*0.62*state.space;
 const w=Math.max(200,Math.round((lines[0]?.length||40)*charW+24));
 const h=Math.max(120,lines.length*lineH+24);
 const bgRect=state.bgTrans?'':`<rect width="100%" height="100%" fill="${esc(state.bg)}"/>`;
 const tspans=lines.map((ln,i)=>`<tspan x="12" y="${12+(i+1)*lineH}">${esc(ln)}</tspan>`).join('');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bgRect}<text font-family="${esc(state.font)}" font-size="${fontPx}" font-weight="${state.bold?700:500}" fill="${esc(state.fg)}" xml:space="preserve">${tspans}</text></svg>`;
 downloadBlobFile(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),'totone-ascii.svg');
 notify('Downloaded vector totone-ascii.svg');
}

function exportAsciiHtml(){
 renderPreviewNow(true);
 const html=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Totone ASCII Art</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:${state.bgTrans?'#111113':state.bg};color:${state.fg};font-family:${state.font};}pre{margin:24px;font-size:${Math.round(state.cell*state.scale)}px;line-height:${state.lh};letter-spacing:${((state.space-1)*0.4).toFixed(2)}em;font-weight:${state.bold?700:500};}</style></head><body><pre>${esc(lastPlainText)}</pre></body></html>`;
 downloadBlobFile(new Blob([html],{type:'text/html;charset=utf-8'}),'totone-ascii.html');
 notify('Downloaded totone-ascii.html');
}

function toggleAsciiVideoRecord(){
 const btn=$('asc-rec-btn');
 if(isRecording&&mediaRecorder){
  mediaRecorder.stop();
  isRecording=false;
  if(btn){btn.textContent='Record Video';btn.classList.remove('on')}
  return;
 }
 const cv=$('asc-preview');
 if(!cv||!cv.captureStream||typeof MediaRecorder==='undefined'){notify('Video recording not supported in this browser');return}
 const chunks=[];
 const mime=MediaRecorder.isTypeSupported('video/webm;codecs=vp9')?'video/webm;codecs=vp9':'video/webm';
 mediaRecorder=new MediaRecorder(cv.captureStream(30),{mimeType:mime});
 mediaRecorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
 mediaRecorder.onstop=()=>{
  const blob=new Blob(chunks,{type:'video/webm'});
  downloadBlobFile(blob,'totone-ascii-video.webm');
  notify('Downloaded totone-ascii-video.webm');
 };
 mediaRecorder.start();
 isRecording=true;
 if(btn){btn.textContent='Stop & Save';btn.classList.add('on')}
 notify('Recording live ASCII video… click Stop & Save when done',2200);
}

/* =====================================================================
   UI WIRING & PRESET SYNC
   ===================================================================== */
function syncControlsFromState(){
 document.querySelectorAll('#asc-seq-grid [data-aseq]').forEach(b=>b.classList.toggle('on',b.dataset.aseq===state.seq));
 if($('asc-custom-wrap'))$('asc-custom-wrap').hidden=state.seq!=='custom';
 if($('asc-custom-seq'))$('asc-custom-seq').value=state.customSeq;
 document.querySelectorAll('#asc-font-grid [data-afont]').forEach(b=>b.classList.toggle('on',b.dataset.afont===state.font));
 document.querySelectorAll('#asc-src-tabs [data-asrc]').forEach(b=>b.classList.toggle('on',b.dataset.asrc===state.sourceMode));
 const setR=(id,v,fmt)=>{const el=$(id);if(el){el.value=String(v);const o=el.nextElementSibling;if(o&&o.tagName==='OUTPUT')o.textContent=fmt(v)}};
 setR('asc-scale',state.scale,v=>Number(v).toFixed(2)+'x');
 setR('asc-cell',state.cell,v=>v+' px');
 setR('asc-space',state.space,v=>Number(v).toFixed(1));
 setR('asc-lh',state.lh,v=>Number(v).toFixed(1));
 setR('asc-con',state.con,v=>Number(v).toFixed(1));
 setR('asc-bri',state.bri,v=>Number(v).toFixed(1));
 setR('asc-ov-op',state.ovOp,v=>v+'%');
 setR('asc-ov-blur',state.ovBlur,v=>v+'%');
 setR('asc-edge-th',state.edgeTh,v=>v+'%');
 setR('asc-glow',state.glow,v=>v+'%');
 setR('asc-scan',state.scan,v=>v+'%');
 const setC=(id,v)=>{const el=$(id);if(el)el.checked=!!v};
 setC('asc-bold',state.bold);
 setC('asc-inv',state.inv);
 setC('asc-ov-on',state.ovOn);
 setC('asc-edge-on',state.edgeOn);
 setC('asc-orig-col',state.origCol);
 setC('asc-bg-trans',state.bgTrans);
 setC('asc-charbg-on',state.charBgOn);
 setC('asc-tone-on',state.toneOn);
 if($('asc-ov-blend'))$('asc-ov-blend').value=state.ovBlend;
 if($('asc-edge-mode'))$('asc-edge-mode').value=state.edgeMode;
 if($('asc-dither'))$('asc-dither').value=state.dither;
 if($('asc-fg-pick'))$('asc-fg-pick').value=state.fg;
 if($('asc-bg-pick'))$('asc-bg-pick').value=state.bg;
 if($('asc-charbg-mode'))$('asc-charbg-mode').value=state.charBgMode;
 if($('asc-charbg-col'))$('asc-charbg-col').value=state.charBgCol;
 if($('asc-tone-ramp'))$('asc-tone-ramp').value=state.toneRamp;
 if($('asc-tone-c1'))$('asc-tone-c1').value=state.toneC1;
 if($('asc-tone-c2'))$('asc-tone-c2').value=state.toneC2;
 if($('asc-tone-custom-row'))$('asc-tone-custom-row').hidden=state.toneRamp!=='custom';
 if($('asc-ov-body'))$('asc-ov-body').hidden=!state.ovOn;
 if($('asc-edge-body'))$('asc-edge-body').hidden=!state.edgeOn;
 if($('asc-charbg-body'))$('asc-charbg-body').hidden=!state.charBgOn;
 if($('asc-tone-body'))$('asc-tone-body').hidden=!state.toneOn;
 document.querySelectorAll('#asc-fg-swatches [data-col]').forEach(b=>b.classList.toggle('on',!state.origCol&&b.dataset.col===state.fg));
 document.querySelectorAll('#asc-bg-swatches [data-col]').forEach(b=>b.classList.toggle('on',!state.bgTrans&&b.dataset.col===state.bg));
 const recBtn=$('asc-rec-btn');
 if(recBtn)recBtn.hidden=!(state.sourceMode==='video'||state.sourceMode==='webcam');
 const fitBtn=$('asc-stage-fit');
 if(fitBtn)fitBtn.textContent=state.fitMode==='cover'?'Fit: Cover':'Fit: Contain';
}

function buildSwatchRow(containerId,onPick){
 const el=$(containerId);if(!el)return;
 el.innerHTML=SWATCHES.map(col=>`<button type="button" class="asc-sw" data-col="${col}" style="background:${col}" title="${col}"></button>`).join('');
 el.addEventListener('click',e=>{
  const b=e.target.closest('[data-col]');if(!b)return;
  onPick(b.dataset.col);
 });
}

function renderPresetChips(){
 const wrap=$('asc-presets-grid');if(!wrap)return;
 const all=[...BUILTIN_PRESETS,...savedPresets.map((p,i)=>({id:'u-'+i,name:p.name,cfg:p.cfg,userIdx:i}))];
 wrap.innerHTML=all.map(p=>`<button type="button" data-apre="${esc(p.id)}">${esc(p.name)}</button>`).join('');
 wrap.querySelectorAll('[data-apre]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const hit=all.find(x=>x.id===btn.dataset.apre);if(!hit)return;
   Object.assign(state,hit.cfg);
   syncControlsFromState();
   showAsciiStage(true);
   schedulePreview();
   notify(`ASCII preset: ${hit.name}`,1100);
  });
 });
}

function initAsciiStudio(){
 if(!$('p-ascii'))return;

 buildSwatchRow('asc-fg-swatches',col=>{state.origCol=false;state.fg=col;syncControlsFromState();schedulePreview()});
 buildSwatchRow('asc-bg-swatches',col=>{state.bgTrans=false;state.bg=col;syncControlsFromState();schedulePreview()});
 renderPresetChips();

 // Source Tabs: Canvas / Image / Video / Webcam
 $('asc-src-tabs')?.addEventListener('click',async e=>{
  const b=e.target.closest('[data-asrc]');if(!b)return;
  const mode=b.dataset.asrc;
  if(mode!=='webcam')stopWebcam();
  if(mode!=='video'&&videoEl&&!webcamStream){try{videoEl.pause()}catch{}}
  state.sourceMode=mode;
  if(mode==='image'&&!uploadedImg)$('asc-img-file')?.click();
  else if(mode==='video'&&(!videoEl||webcamStream))$('asc-vid-file')?.click();
  else if(mode==='webcam'){
   try{
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640}},audio:false});
    webcamStream=stream;
    if(!videoEl){videoEl=document.createElement('video');videoEl.muted=true;videoEl.playsInline=true}
    videoEl.srcObject=stream;
    await videoEl.play();
    showAsciiStage(true);
    startLiveLoop();
   }catch{
    notify('Camera permission denied or unavailable',1800);
    state.sourceMode='canvas';
   }
  }
  syncControlsFromState();
  showAsciiStage(true);
  if(mode==='video'&&videoEl&&!webcamStream){videoEl.play().catch(()=>{});startLiveLoop()}
  else if(mode!=='webcam')schedulePreview();
 });

 $('asc-upload-img-btn')?.addEventListener('click',()=>$('asc-img-file')?.click());
 $('asc-img-file')?.addEventListener('change',e=>{
  const f=e.target.files?.[0];e.target.value='';if(!f)return;
  const url=URL.createObjectURL(f);
  const img=new Image();
  img.onload=()=>{
   URL.revokeObjectURL(url);
   uploadedImg=img;state.sourceMode='image';
   syncControlsFromState();showAsciiStage(true);renderPreviewNow(true);
   notify('Loaded image into ASCII Studio');
  };
  img.src=url;
 });

 $('asc-upload-vid-btn')?.addEventListener('click',()=>$('asc-vid-file')?.click());
 $('asc-vid-file')?.addEventListener('change',e=>{
  const f=e.target.files?.[0];e.target.value='';if(!f)return;
  stopWebcam();
  if(videoUrl)URL.revokeObjectURL(videoUrl);
  videoUrl=URL.createObjectURL(f);
  if(!videoEl){videoEl=document.createElement('video');videoEl.muted=true;videoEl.loop=true;videoEl.playsInline=true}
  videoEl.srcObject=null;videoEl.src=videoUrl;
  videoEl.onloadeddata=()=>{
   state.sourceMode='video';
   videoEl.play().catch(()=>{});
   syncControlsFromState();showAsciiStage(true);startLiveLoop();
   notify('Playing live ASCII video!');
  };
 });

 $('asc-demo-btn')?.addEventListener('click',()=>{
  uploadedImg=getDemoCanvas();state.sourceMode='image';
  syncControlsFromState();showAsciiStage(true);renderPreviewNow(true);
 });

 // Character Sequence & Font Grids
 $('asc-seq-grid')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-aseq]');if(!b)return;
  state.seq=b.dataset.aseq;syncControlsFromState();showAsciiStage(true);schedulePreview();
 });
 $('asc-custom-seq')?.addEventListener('input',e=>{state.customSeq=e.target.value;schedulePreview()});
 $('asc-font-grid')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-afont]');if(!b)return;
  state.font=b.dataset.afont;syncControlsFromState();schedulePreview();
 });

 // Sliders
 const bindRange=(id,key,parse=Number)=>{
  $(id)?.addEventListener('input',e=>{
   state[key]=parse(e.target.value);
   syncControlsFromState();showAsciiStage(true);schedulePreview();
  });
 };
 bindRange('asc-scale','scale',parseFloat);
 bindRange('asc-cell','cell',Number);
 bindRange('asc-space','space',parseFloat);
 bindRange('asc-lh','lh',parseFloat);
 bindRange('asc-con','con',parseFloat);
 bindRange('asc-bri','bri',parseFloat);
 bindRange('asc-ov-op','ovOp',Number);
 bindRange('asc-ov-blur','ovBlur',Number);
 bindRange('asc-edge-th','edgeTh',Number);
 bindRange('asc-glow','glow',Number);
 bindRange('asc-scan','scan',Number);

 // Checkboxes & Selects
 const bindChk=(id,key)=>{$(id)?.addEventListener('change',e=>{state[key]=!!e.target.checked;syncControlsFromState();showAsciiStage(true);schedulePreview()})};
 bindChk('asc-bold','bold');
 bindChk('asc-inv','inv');
 bindChk('asc-ov-on','ovOn');
 bindChk('asc-edge-on','edgeOn');
 bindChk('asc-orig-col','origCol');
 bindChk('asc-bg-trans','bgTrans');
 bindChk('asc-charbg-on','charBgOn');
 bindChk('asc-tone-on','toneOn');

 const bindSel=(id,key)=>{$(id)?.addEventListener('change',e=>{state[key]=e.target.value;syncControlsFromState();schedulePreview()})};
 bindSel('asc-ov-blend','ovBlend');
 bindSel('asc-edge-mode','edgeMode');
 bindSel('asc-dither','dither');
 bindSel('asc-charbg-mode','charBgMode');
 bindSel('asc-tone-ramp','toneRamp');

 $('asc-fg-pick')?.addEventListener('input',e=>{state.origCol=false;state.fg=e.target.value;syncControlsFromState();schedulePreview()});
 $('asc-bg-pick')?.addEventListener('input',e=>{state.bgTrans=false;state.bg=e.target.value;syncControlsFromState();schedulePreview()});
 $('asc-charbg-col')?.addEventListener('input',e=>{state.charBgCol=e.target.value;schedulePreview()});
 $('asc-tone-c1')?.addEventListener('input',e=>{state.toneC1=e.target.value;schedulePreview()});
 $('asc-tone-c2')?.addEventListener('input',e=>{state.toneC2=e.target.value;schedulePreview()});

 // Save Custom Preset
 $('asc-save-preset')?.addEventListener('click',()=>{
  const name=prompt('Save current ASCII setup as preset:','My ASCII '+(savedPresets.length+1));
  if(!name||!name.trim())return;
  savedPresets.unshift({name:name.trim().slice(0,28),cfg:{...state}});
  persistPresets();renderPresetChips();
  notify(`Saved ASCII preset "${name.trim()}"`);
 });

 // Stage Bar & Export Actions
 $('asc-show-preview')?.addEventListener('click',()=>showAsciiStage(!overlayVisible));
 $('asc-stage-hide')?.addEventListener('click',()=>showAsciiStage(false));
 $('asc-stage-fit')?.addEventListener('click',()=>{
  state.fitMode=state.fitMode==='cover'?'contain':'cover';
  syncControlsFromState();schedulePreview();
 });
 $('asc-stage-apply')?.addEventListener('click',()=>applyAsciiToMainCanvas(false));
 $('asc-stage-fill')?.addEventListener('click',()=>applyAsciiToMainCanvas(true));
 $('asc-exp-png')?.addEventListener('click',exportAsciiPng);
 $('asc-exp-svg')?.addEventListener('click',exportAsciiSvg);
 $('asc-exp-txt')?.addEventListener('click',()=>exportAsciiTxt(false));
 $('asc-exp-copy')?.addEventListener('click',()=>exportAsciiTxt(true));
 $('asc-exp-html')?.addEventListener('click',exportAsciiHtml);
 $('asc-rec-btn')?.addEventListener('click',toggleAsciiVideoRecord);
 $('asc-side-apply')?.addEventListener('click',()=>applyAsciiToMainCanvas(false));
 $('asc-side-png')?.addEventListener('click',exportAsciiPng);
 $('asc-reset-btn')?.addEventListener('click',()=>{
  const keepSrc=state.sourceMode;
  Object.assign(state,INITIAL_STATE,{sourceMode:keepSrc});
  syncControlsFromState();showAsciiStage(true);schedulePreview();
  notify('ASCII Studio reset to default',1200);
 });

 // Auto-open ASCII Stage Preview when switching to the ASCII tab, and hide cleanly when switching away!
 document.querySelectorAll('.tabs button, #cat-tabs button').forEach(btn=>{
  btn.addEventListener('click',()=>{
   setTimeout(()=>{
    const activeAscii=document.querySelector('#p-ascii.on');
    if(activeAscii){showAsciiStage(true)}
    else if(overlayVisible){showAsciiStage(false)}
   },25);
  });
 });

 syncControlsFromState();
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initAsciiStudio);
else initAsciiStudio();
})();
