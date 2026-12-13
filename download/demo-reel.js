/* Totone Studio Download Page — 60fps Live Interactive Demo Video Reel,
   Before/After RAW+Polaroid Compare Widget, OS Detection, Theme Sync & PWA Installer */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;

/* ============================================================================
   1. LIVE THEME SYNC (Matches Totone 2.0 Settings 100%)
   ============================================================================ */
const THEMES=[
 {id:'obsidian-v2',name:'Obsidian',bg:'#0b0b0e',panel:'#15151b',ink:'#f4f4f6',acc:'#ffffff'},
 {id:'paper',name:'Paper Light',bg:'#eceff4',panel:'#ffffff',ink:'#111827',acc:'#1d4ed8'},
 {id:'aero',name:'Frutiger Aero',bg:'#071a2c',panel:'#0e2944',ink:'#f0f9ff',acc:'#38bdf8'},
 {id:'sakura',name:'Sakura Dusk',bg:'#140b14',panel:'#211321',ink:'#fdf2f8',acc:'#f472b6'},
 {id:'amber',name:'Warm Film',bg:'#120f0c',panel:'#1d1813',ink:'#faf5ee',acc:'#f59e0b'},
 {id:'cyber',name:'Cybercore Lime',bg:'#07110b',panel:'#0f1f15',ink:'#ecfdf5',acc:'#34d399'},
 {id:'navy',name:'Totone Navy',bg:'#070f24',panel:'#0e1a3a',ink:'#eef2ff',acc:'#60a5fa'}
];

function hexToRgb(h){
 const m=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec((h||'').trim());
 return m?[parseInt(m[1],16),parseInt(m[2],16),parseInt(m[3],16)]:[15,15,20];
}
function rgbToHex(r,g,b){return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('')}
function mixHex(a,b,t){const A=hexToRgb(a),B=hexToRgb(b);return rgbToHex(A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t)}
function lumaHex(h){const [r,g,b]=hexToRgb(h);return (0.299*r+0.587*g+0.114*b)/255}

let themeIdx=0;
function applyTheme(t,persist=false){
 const r=document.documentElement.style;
 const isLight=lumaHex(t.panel)>0.55;
 const accInk=lumaHex(t.acc)>0.54?'#0a0b0f':'#ffffff';
 const [pr,pg,pb]=hexToRgb(t.panel);
 const side=isLight?mixHex(t.panel,t.bg,0.32):mixHex(t.bg,t.panel,0.58);
 const card=isLight?mixHex(t.panel,t.bg,0.72):mixHex(t.panel,t.ink,0.06);
 const cardH=isLight?mixHex(t.panel,t.bg,1.0):mixHex(t.panel,t.ink,0.115);
 const well=isLight?mixHex(t.panel,t.bg,0.88):mixHex(t.bg,t.panel,0.36);
 const ctrl=isLight?mixHex(t.panel,t.bg,0.78):mixHex(t.panel,t.ink,0.09);
 const ctrlH=isLight?mixHex(t.bg,t.ink,0.08):mixHex(t.panel,t.ink,0.155);
 const mute=mixHex(t.ink,t.panel,isLight?0.40:0.42);
 const ink2=mixHex(t.ink,t.panel,isLight?0.20:0.18);
 r.setProperty('--v2-void',t.bg);
 r.setProperty('--v2-side',side);
 r.setProperty('--v2-glass-solid',t.panel);
 r.setProperty('--v2-glass',`rgba(${pr},${pg},${pb},${isLight?0.92:0.90})`);
 r.setProperty('--v2-glass-strong',`rgba(${pr},${pg},${pb},${isLight?0.97:0.96})`);
 r.setProperty('--v2-card',card);
 r.setProperty('--v2-card-h',cardH);
 r.setProperty('--v2-well',well);
 r.setProperty('--v2-ctrl',ctrl);
 r.setProperty('--v2-ctrl-h',ctrlH);
 r.setProperty('--v2-hover',isLight?'rgba(15,23,42,0.065)':'rgba(255,255,255,0.075)');
 r.setProperty('--v2-hover-2',isLight?'rgba(15,23,42,0.12)':'rgba(255,255,255,0.13)');
 r.setProperty('--v2-track',isLight?'rgba(15,23,42,0.16)':'rgba(255,255,255,0.14)');
 r.setProperty('--v2-ring',isLight?'rgba(15,23,42,0.14)':'rgba(255,255,255,0.10)');
 r.setProperty('--v2-ink',t.ink);
 r.setProperty('--v2-ink-2',ink2);
 r.setProperty('--v2-mute',mute);
 r.setProperty('--v2-heading',t.ink);
 r.setProperty('--v2-white',t.acc);
 r.setProperty('--v2-white-h',mixHex(t.acc,isLight?'#000000':'#ffffff',0.12));
 r.setProperty('--v2-white-ink',accInk);
 r.setProperty('--v2-float-shadow',isLight?'0 18px 48px rgba(15,23,42,0.14), 0 2px 10px rgba(15,23,42,0.06)':'inset 0 1px 0 rgba(255,255,255,0.045), 0 24px 64px rgba(0,0,0,0.58)');
 r.setProperty('--v2-pill-shadow',isLight?'0 8px 26px rgba(15,23,42,0.11), 0 1px 4px rgba(15,23,42,0.06)':'inset 0 1px 0 rgba(255,255,255,0.05), 0 12px 32px rgba(0,0,0,0.48)');
 r.colorScheme=isLight?'light':'dark';
 const lbl=$('dl-theme-name');
 if(lbl)lbl.textContent=t.name;
 if(persist){
  try{
   const cur=JSON.parse(localStorage.getItem('totone_settings_v1')||'{}')||{};
   localStorage.setItem('totone_settings_v1',JSON.stringify({...cur,theme:t.id,bg:t.bg,panel:t.panel,ink:t.ink,acc:t.acc}));
  }catch{}
 }
}

function initTheme(){
 try{
  const saved=JSON.parse(localStorage.getItem('totone_settings_v1')||'null');
  if(saved&&saved.bg&&saved.panel&&saved.ink){
   const found=THEMES.findIndex(x=>x.id===saved.theme);
   if(found>=0)themeIdx=found;
   applyTheme({id:saved.theme||'custom',name:found>=0?THEMES[found].name:'Custom',bg:saved.bg,panel:saved.panel,ink:saved.ink,acc:saved.acc||'#ffffff'},false);
  }else applyTheme(THEMES[0],false);
 }catch{applyTheme(THEMES[0],false)}
 $('dl-theme-btn')?.addEventListener('click',()=>{
  themeIdx=(themeIdx+1)%THEMES.length;
  applyTheme(THEMES[themeIdx],true);
 });
}

/* ============================================================================
   2. OS DETECTION, COPY COMMANDS & PWA INSTALL
   ============================================================================ */
let deferredPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault();deferredPrompt=e;
 const b=$('pwa-install-btn');if(b)b.textContent='Install App Now';
});

function initPlatformCards(){
 const ua=navigator.userAgent||'';
 const isWin=/Windows/i.test(ua);
 const isMac=/Macintosh|Mac OS/i.test(ua)&&!/iPhone|iPad/i.test(ua);
 const isLin=/Linux/i.test(ua)&&!/Android/i.test(ua);
 const cardWin=$('card-win'),cardMac=$('card-mac'),cardPwa=$('card-pwa');
 const heroBtn=$('hero-dl-btn');
 if(isWin){
  cardWin?.classList.add('is-rec-os');
  if(heroBtn)heroBtn.innerHTML='Download for Windows <small style="opacity:.7;font-weight:500">(Desktop + RAW)</small>';
 }else if(isMac||isLin){
  cardMac?.classList.add('is-rec-os');
  if(heroBtn)heroBtn.innerHTML=`Download for ${isMac?'macOS':'Linux'} <small style="opacity:.7;font-weight:500">(Desktop + RAW)</small>`;
 }else{
  cardPwa?.classList.add('is-rec-os');
  if(heroBtn)heroBtn.textContent='Install Totone App';
 }

 $('pwa-install-btn')?.addEventListener('click',async()=>{
  if(deferredPrompt){
   deferredPrompt.prompt();
   try{await deferredPrompt.userChoice}catch{}
   deferredPrompt=null;
  }else{
   window.location.href='../?mode=photo';
  }
 });

 document.querySelectorAll('[data-copy]').forEach(btn=>{
  btn.addEventListener('click',async()=>{
   try{
    await navigator.clipboard.writeText(btn.dataset.copy);
    const old=btn.textContent;btn.textContent='Copied!';
    setTimeout(()=>btn.textContent=old,1400);
   }catch{}
  });
 });
}

/* ============================================================================
   3. PROCEDURAL HDR FJORD SCENE (USED BY BOTH DEMO REEL & BEFORE/AFTER)
   ============================================================================ */
function buildFjordScene(w,h,opts){
 const cv=document.createElement('canvas');
 cv.width=w;cv.height=h;
 const g=cv.getContext('2d');
 const im=g.createImageData(w,h),d=im.data;
 const evMul=Math.pow(2,opts.ev||0);
 const hiRec=opts.hiRec||0; // 0..1
 const shLift=opts.shLift||0; // 0..1
 const warm=opts.warm||0;
 const pol=opts.polaroid||0; // 0..1
 const leak=opts.leak||0; // 0..1
 const fisheye=opts.fisheye||0; // 0..1

 for(let y=0;y<h;y++){
  for(let x=0;x<w;x++){
   let nx=x/w,ny=y/h;
   let outCircle=false,caOff=0;
   if(fisheye>0.01){
    const dx=(nx-0.5)*2,dy=(ny-0.5)*2*(h/w);
    const r=Math.hypot(dx,dy);
    const maxR=0.92;
    if(r>maxR*lerp(1.6,0.96,fisheye)){outCircle=true}
    else{
     const k=lerp(1,0.52,fisheye);
     const nr=Math.pow(r/maxR,k)*maxR;
     const sc=r>0.0001?nr/r:1;
     nx=0.5+(dx*sc)*0.5;
     ny=0.5+(dy*sc)*0.5*(w/h);
     caOff=r*fisheye*0.022;
    }
   }
   const q=(y*w+x)*4;
   if(outCircle||nx<0||nx>1||ny<0||ny>1){
    d[q]=8;d[q+1]=8;d[q+2]=11;d[q+3]=255;continue;
   }
   const sampleAt=(sx,sy)=>{
    const horizon=0.58;
    let r,gr,b;
    if(sy<horizon){
     const t=sy/horizon;
     r=0.08+Math.pow(t,1.5)*1.55;
     gr=0.13+Math.pow(t,1.9)*0.88;
     b=0.30+Math.pow(t,2.5)*0.40;
     const sd=Math.hypot((sx-0.62)*1.55,(sy-0.44));
     const core=Math.exp(-sd*sd*120)*3.8;
     const halo=Math.exp(-sd*sd*11)*1.45;
     r+=core*1.15+halo*1.12;
     gr+=core*0.92+halo*0.64;
     b+=core*0.58+halo*0.24;
     const cl=Math.sin(sx*14+sy*5)*0.5+Math.sin(sx*27-sy*10)*0.3+Math.cos(sx*7+sy*18)*0.2;
     const cm=clamp((cl-0.02)*1.45,0,1)*Math.sin(t*Math.PI);
     r+=cm*(0.72+halo*0.95);gr+=cm*(0.42+halo*0.58);b+=cm*(0.30+halo*0.26);
     const m1=horizon-0.06-Math.abs(Math.sin(sx*6.2+0.4))*0.13-Math.sin(sx*19)*0.016;
     const m2=horizon-0.01-Math.abs(Math.cos(sx*4.8-0.7))*0.09-Math.cos(sx*15)*0.011;
     if(sy>m1){r=0.14+halo*0.24;gr=0.16+halo*0.15;b=0.25+halo*0.09}
     if(sy>m2){r=0.045+halo*0.10;gr=0.055+halo*0.065;b=0.095+halo*0.045}
    }else{
     const wt=(sy-horizon)/(1-horizon);
     const wave=Math.sin(sy*140+Math.sin(sx*22)*2.2)*0.08;
     const pd=Math.abs(sx-0.62+wave*0.18)/(0.05+wt*0.22);
     const sh=Math.exp(-pd*pd*2.2)*(0.72+0.28*Math.sin(sy*190+sx*38));
     r=0.032*(1-wt*0.35)+sh*2.1*(1-wt*0.42);
     gr=0.052*(1-wt*0.35)+sh*1.18*(1-wt*0.48);
     b=0.092*(1-wt*0.30)+sh*0.46*(1-wt*0.52);
     const pier=0.80+Math.sin(sx*9)*0.022+(sx>0.36?(sx-0.36)*0.55:0);
     if(sy>pier){
      const tx=0.72+0.28*Math.sin(sx*90)*Math.cos(sy*75);
      r=0.024*tx;gr=0.021*tx;b=0.026*tx;
     }
    }
    return [r,gr,b];
   };

   let [r,gr,b]=sampleAt(nx,ny);
   if(caOff>0.001){
    r=sampleAt(clamp(nx+caOff,0,1),ny)[0];
    b=sampleAt(clamp(nx-caOff,0,1),ny)[2];
   }

   // Linear Exposure + Highlight Recovery + Shadow Lift
   r*=evMul*(1+warm*0.18);
   gr*=evMul*(1+warm*0.04);
   b*=evMul*(1-warm*0.16);
   const lum=Math.max(0.0001,0.2126*r+0.7152*gr+0.0722*b);
   if(hiRec>0){
    const hw=clamp((lum-0.35)/0.75,0,1);
    const s=1/(1+hiRec*hw*1.9);
    r*=s;gr*=s;b*=s;
   }
   if(shLift>0){
    const sw=Math.pow(clamp(1-lum*2.2,0,1),1.4);
    const s=1+shLift*sw*2.1;
    r*=s;gr*=s;b*=s;
   }
   // Filmic ACES rolloff
   const film=v=>clamp((v*(2.51*v+0.03))/(v*(2.43*v+0.59)+0.14),0,1);
   const toSrgb=v=>v<=0.0031308?v*12.92:1.055*Math.pow(Math.max(0,v),1/2.4)-0.055;
   let sr=toSrgb(film(r*1.12))*255,sg=toSrgb(film(gr*1.12))*255,sb=toSrgb(film(b*1.12))*255;

   // Polaroid SX-70 / 600 creamy lift + warm vintage film
   if(pol>0){
    sr=lerp(sr,sr*1.04+18,pol);
    sg=lerp(sg,sg*1.01+21,pol);
    sb=lerp(sb,sb*0.92+22,pol);
    const n=(Math.sin(x*12.9898+y*78.233)*43758.5453%1)*14*pol;
    sr+=n;sg+=n;sb+=n;
   }
   // Warm Left Light Leak
   if(leak>0){
    const lx=clamp(1-(nx/0.46),0,1),ly=clamp(1-((1-ny)/0.80),0,1);
    const lk=lx*lx*(0.45+0.55*ly)*leak;
    sr+=lk*195;sg+=lk*82;sb+=lk*24;
   }
   d[q]=clamp(sr,0,255);d[q+1]=clamp(sg,0,255);d[q+2]=clamp(sb,0,255);d[q+3]=255;
  }
 }
 g.putImageData(im,0,0);
 return cv;
}

/* ============================================================================
   4. 60FPS INTERACTIVE DEMO REEL PLAYER (30 SECONDS · 5 CHAPTERS)
   ============================================================================ */
const DURATION=30;
const CHAPTERS=[
 {t:0,end:6,title:'16-bit Camera RAW',badge:'01 / Camera RAW Develop (Leica Q3 DNG)'},
 {t:6,end:12,title:'Polaroid & Film',badge:'02 / Polaroid 600 Glossy & Optical Light Leaks'},
 {t:12,end:18,title:'Fisheye & 52 FX',badge:'03 / Optical 8mm Fisheye & 52 Live Filters'},
 {t:18,end:24,title:'ASCII & Local AI',badge:'04 / Live ASCII Studio & Local WebGPU AI'},
 {t:24,end:30,title:'9 Adaptive Themes',badge:'05 / Seamless Dark, Light & Color Themes'}
];

function initDemoReel(){
 const cv=$('demo-canvas');if(!cv)return;
 const ctx=cv.getContext('2d');
 const W=1280,H=768;
 cv.width=W;cv.height=H;

 // Pre-render high-speed keyframes for silky 60fps real-time blending!
 const imgFlat=buildFjordScene(640,420,{ev:0.85,hiRec:0,shLift:0});
 const imgDev=buildFjordScene(640,420,{ev:-0.15,hiRec:0.88,shLift:0.72,warm:0.22});
 const imgPol=buildFjordScene(640,420,{ev:-0.10,hiRec:0.82,shLift:0.62,warm:0.26,polaroid:0.92,leak:0.85});
 const imgFish=buildFjordScene(640,420,{ev:-0.08,hiRec:0.85,shLift:0.65,warm:0.15,fisheye:0.88});

 // Pre-compute ASCII character luminance grid from imgDev
 const ascCols=82,ascRows=46;
 const tmp=document.createElement('canvas');tmp.width=ascCols;tmp.height=ascRows;
 const tg=tmp.getContext('2d');tg.drawImage(imgDev,0,0,ascCols,ascRows);
 const ascData=tg.getImageData(0,0,ascCols,ascRows).data;
 const ascChars=' .:-=+*#%@';

 let playing=true,curTime=0,lastTs=performance.now();
 let recorder=null,recChunks=[];

 const playBtn=$('demo-play'),timeEl=$('demo-time'),fillEl=$('demo-fill'),badgeEl=$('demo-badge');
 const chapBtns=[...document.querySelectorAll('.dl-chap')];

 function roundRect(x,y,w,h,r){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);
 }

 function drawUiShell(pal,activeRail,panelTitle,subTabs,activeSub,exifText,sliders){
  // Stage Void Background
  ctx.fillStyle=pal.void;ctx.fillRect(0,0,W,H);

  // Floating Top Bar
  ctx.save();
  ctx.shadowColor='rgba(0,0,0,0.35)';ctx.shadowBlur=24;ctx.shadowOffsetY=8;
  ctx.fillStyle=pal.glass;roundRect(14,14,W-28,48,14);ctx.fill();
  ctx.restore();
  ctx.fillStyle=pal.heading;ctx.font='700 15px "Plus Jakarta Sans",sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillText('Totone',32,38);
  // Mode Pill
  ctx.fillStyle=pal.acc;roundRect(102,24,104,28,8);ctx.fill();
  ctx.fillStyle=pal.accInk;ctx.font='600 11.5px Inter,sans-serif';ctx.textAlign='center';
  ctx.fillText('Photo & RAW',154,38);
  // File Pill & Undo Capsule
  ctx.fillStyle=pal.ctrl;roundRect(216,24,54,28,8);ctx.fill();
  ctx.fillStyle=pal.ink2;ctx.fillText('File ▾',243,38);
  ctx.fillStyle=pal.ctrl;roundRect(280,24,84,28,8);ctx.fill();
  ctx.fillStyle=pal.ink2;ctx.font='500 13px Inter,sans-serif';ctx.fillText('↶   ↷   ↺',322,38);
  // Search Pill
  ctx.fillStyle=pal.ctrl;roundRect(W-450,23,200,30,9);ctx.fill();
  ctx.fillStyle=pal.mute;ctx.font='400 11.5px Inter,sans-serif';ctx.textAlign='left';
  ctx.fillText('Search tools, filters, AI…',W-436,38);
  // Export Button
  ctx.fillStyle=pal.acc;roundRect(W-106,23,78,30,9);ctx.fill();
  ctx.fillStyle=pal.accInk;ctx.font='600 12px Inter,sans-serif';ctx.textAlign='center';
  ctx.fillText('Export',W-67,38);

  // Floating Left Workspace Rail
  ctx.fillStyle=pal.glass;roundRect(14,74,66,356,16);ctx.fill();
  const rails=['Color','Edit','Layers','AI','Design','FX'];
  rails.forEach((lbl,i)=>{
   const ry=84+i*56;
   if(i===activeRail){
    ctx.fillStyle=pal.acc;roundRect(21,ry,52,48,11);ctx.fill();
    ctx.fillStyle=pal.accInk;
   }else{
    ctx.fillStyle=pal.mute;
   }
   ctx.font='600 10.5px Inter,sans-serif';ctx.textAlign='center';
   ctx.fillText(lbl,47,ry+28);
  });

  // Floating Live EXIF HUD Pill at top center of stage
  if(exifText){
   const ew=430,ex=(W-360+80-ew)/2;
   ctx.fillStyle=pal.glass;roundRect(ex,74,ew,32,999);ctx.fill();
   ctx.fillStyle=pal.acc;roundRect(ex+8,80,44,20,6);ctx.fill();
   ctx.fillStyle=pal.accInk;ctx.font='700 10px Inter,sans-serif';ctx.textAlign='center';
   ctx.fillText('RAW',ex+30,90);
   ctx.fillStyle=pal.ink;ctx.font='500 11.5px Inter,sans-serif';ctx.textAlign='left';
   ctx.fillText(exifText,ex+62,90);
  }

  // Floating Right Inspector Drawer
  const dx=W-344,dw=330,dh=H-88;
  ctx.save();
  ctx.shadowColor='rgba(0,0,0,0.4)';ctx.shadowBlur=32;ctx.shadowOffsetY=12;
  ctx.fillStyle=pal.glass;roundRect(dx,74,dw,dh,16);ctx.fill();
  ctx.restore();
  ctx.fillStyle=pal.heading;ctx.font='600 15px "Plus Jakarta Sans",sans-serif';ctx.textAlign='left';
  ctx.fillText(panelTitle,dx+18,100);
  // Sub-tabs
  let tx=dx+16;
  subTabs.forEach((st,i)=>{
   const tw=ctx.measureText(st).width+24;
   if(i===activeSub){
    ctx.fillStyle=pal.acc;roundRect(tx,116,tw,28,999);ctx.fill();
    ctx.fillStyle=pal.accInk;ctx.font='600 11.5px Inter,sans-serif';
   }else{
    ctx.fillStyle=pal.mute;ctx.font='500 11.5px Inter,sans-serif';
   }
   ctx.textAlign='center';
   ctx.fillText(st,tx+tw/2,130);
   tx+=tw+6;
  });

  // Stacked Precision Sliders inside Tonal Card
  ctx.fillStyle=pal.card;roundRect(dx+14,158,dw-28,Math.min(480,sliders.length*54+28),13);ctx.fill();
  sliders.forEach((sl,i)=>{
   const sy=180+i*52;
   ctx.fillStyle=pal.ink2;ctx.font='500 12px Inter,sans-serif';ctx.textAlign='left';
   ctx.fillText(sl.lbl,dx+28,sy);
   ctx.fillStyle=pal.mute;ctx.textAlign='right';
   ctx.fillText(sl.val,dx+dw-28,sy);
   // Track
   const trX=dx+28,trW=dw-56,trY=sy+16;
   ctx.fillStyle=pal.track;roundRect(trX,trY,trW,4,999);ctx.fill();
   const p=clamp(sl.pct,0,1);
   const a=sl.center?Math.min(0.5,p):0,b=sl.center?Math.max(0.5,p):p;
   ctx.fillStyle=pal.acc;roundRect(trX+trW*a,trY,trW*(b-a),4,999);ctx.fill();
   // Thumb
   ctx.beginPath();ctx.arc(trX+trW*p,trY+2,6.5,0,Math.PI*2);ctx.fillStyle=pal.acc;ctx.fill();
  });

  // Bottom Status Pill
  ctx.fillStyle=pal.glass;roundRect(14,H-46,296,30,999);ctx.fill();
  ctx.fillStyle=pal.mute;ctx.font='500 11px Inter,sans-serif';ctx.textAlign='left';
  ctx.fillText('1280 × 854 px   ·   16-bit Linear   ·   Fit',30,H-31);
 }

 function renderFrame(t){
  const safeT=((t%DURATION)+DURATION)%DURATION;
  const chapIdx=clamp(Math.floor(safeT/6),0,CHAPTERS.length-1);
  const local=(safeT%6)/6;
  const sm=ease(clamp(local*1.25,0,1));

  // Default Obsidian palette (morphs in Chapter 5!)
  let pal={void:'#0b0b0e',glass:'rgba(21,21,27,0.95)',card:'#1c1c24',ctrl:'#252530',track:'rgba(255,255,255,0.14)',ink:'#f4f4f6',ink2:'#c8c8d4',mute:'#868696',heading:'#ffffff',acc:'#ffffff',accInk:'#0a0b0f',name:'Obsidian'};

  if(chapIdx===4){
   const tList=[
    {void:'#0b0b0e',glass:'rgba(21,21,27,0.95)',card:'#1c1c24',ctrl:'#252530',track:'rgba(255,255,255,0.14)',ink:'#f4f4f6',ink2:'#c8c8d4',mute:'#868696',heading:'#ffffff',acc:'#ffffff',accInk:'#0a0b0f',name:'Obsidian'},
    {void:'#eceff4',glass:'rgba(255,255,255,0.95)',card:'#f1f4f8',ctrl:'#e4e9f0',track:'rgba(15,23,42,0.16)',ink:'#111827',ink2:'#374151',mute:'#64748b',heading:'#0f172a',acc:'#1d4ed8',accInk:'#ffffff',name:'Paper Light'},
    {void:'#071a2c',glass:'rgba(14,41,68,0.95)',card:'#163759',ctrl:'#1e456d',track:'rgba(255,255,255,0.15)',ink:'#f0f9ff',ink2:'#bae6fd',mute:'#7dd3fc',heading:'#ffffff',acc:'#38bdf8',accInk:'#041524',name:'Frutiger Aero'},
    {void:'#140b14',glass:'rgba(33,19,33,0.95)',card:'#2d1b2d',ctrl:'#3a233a',track:'rgba(255,255,255,0.14)',ink:'#fdf2f8',ink2:'#f5d0e6',mute:'#c084a8',heading:'#ffffff',acc:'#f472b6',accInk:'#1f0815',name:'Sakura Dusk'},
    {void:'#120f0c',glass:'rgba(29,24,19,0.95)',card:'#28211a',ctrl:'#352b22',track:'rgba(255,255,255,0.14)',ink:'#faf5ee',ink2:'#e5d8c8',mute:'#a89886',heading:'#ffffff',acc:'#f59e0b',accInk:'#1a1004',name:'Warm Film'}
   ];
   const ti=Math.min(tList.length-1,Math.floor(local*tList.length));
   pal=tList[ti];
  }

  const stageX=104,stageY=126,stageW=W-344-stageX-26,stageH=H-stageY-64;

  if(chapIdx===0){
   // Chapter 1: 16-bit Linear RAW Develop
   const ev=lerp(0.85,-0.15,sm);
   const hi=Math.round(lerp(0,-82,sm));
   const sh=Math.round(lerp(0,64,sm));
   const temp=Math.round(lerp(5500,6350,sm));
   drawUiShell(pal,0,'Color',['RAW','Presets','Grade','Film'],0,'Leica Q3 · 28mm · f/2.8 · 1/1250s · ISO 100',[
    {lbl:'Exposure (EV)',val:ev.toFixed(2),pct:(ev+4)/8,center:true},
    {lbl:'Highlights',val:String(hi),pct:(hi+100)/200,center:true},
    {lbl:'Shadows',val:(sh>0?'+':'')+sh,pct:(sh+100)/200,center:true},
    {lbl:'Temp (K)',val:temp+'K',pct:(temp-2200)/9300,center:false},
    {lbl:'Linear Clarity',val:'+'+Math.round(sm*26),pct:0.5+sm*0.18,center:true}
   ]);
   const iw=stageW*0.92,ih=iw*(420/640),ix=stageX+(stageW-iw)/2,iy=stageY+(stageH-ih)/2;
   ctx.save();
   ctx.shadowColor='rgba(0,0,0,0.65)';ctx.shadowBlur=44;ctx.shadowOffsetY=18;
   roundRect(ix,iy,iw,ih,8);ctx.clip();
   ctx.drawImage(imgFlat,ix,iy,iw,ih);
   ctx.globalAlpha=sm;
   ctx.drawImage(imgDev,ix,iy,iw,ih);
   ctx.restore();
   // Animated Mini RGB Histogram inside Inspector bottom
   const hx=W-326,hy=475,hw=294,hh=92;
   ctx.fillStyle=pal.card;roundRect(hx,hy,hw,hh,12);ctx.fill();
   ctx.fillStyle=pal.mute;ctx.font='600 10.5px Inter,sans-serif';ctx.textAlign='left';
   ctx.fillText('LIVE 16-BIT LINEAR HISTOGRAM',hx+12,hy+18);
   const cols=['rgba(239,68,68,0.55)','rgba(34,197,94,0.55)','rgba(59,130,246,0.55)'];
   cols.forEach((col,ci)=>{
    ctx.beginPath();ctx.moveTo(hx+12,hy+hh-10);
    for(let i=0;i<=48;i++){
     const u=i/48;
     const peak=0.45+ci*0.09-sm*0.14;
     const v=Math.exp(-Math.pow((u-peak)*4.2,2))*52+Math.exp(-Math.pow((u-0.82+sm*0.24)*5.5,2))*34;
     ctx.lineTo(hx+12+u*(hw-24),hy+hh-10-v);
    }
    ctx.lineTo(hx+hw-12,hy+hh-10);ctx.closePath();ctx.fillStyle=col;ctx.fill();
   });
  }else if(chapIdx===1){
   // Chapter 2: Polaroid 600 Glossy & Optical Light Leaks
   drawUiShell(pal,0,'Color',['RAW','Presets','Grade','Film'],3,'Polaroid 600 Glossy · SX-70 Golden Leak',[
    {lbl:'Film Strength',val:Math.round(lerp(40,92,sm))+'%',pct:lerp(0.4,0.92,sm)},
    {lbl:'Halation Bloom',val:Math.round(lerp(0,52,sm))+'%',pct:lerp(0,0.52,sm)},
    {lbl:'Chemical & Gloss',val:Math.round(lerp(0,68,sm))+'%',pct:lerp(0,0.68,sm)},
    {lbl:'Dust & Scratches',val:Math.round(lerp(0,28,sm))+'%',pct:lerp(0,0.28,sm)},
    {lbl:'Light Leak',val:'Warm Burn',pct:0.78}
   ]);
   const pw=stageW*0.64,ph=pw*1.16,px=stageX+(stageW-pw)/2,py=stageY+(stageH-ph)/2;
   ctx.save();
   ctx.shadowColor='rgba(0,0,0,0.72)';ctx.shadowBlur=48;ctx.shadowOffsetY=20;
   // Authentic Polaroid 600 Glossy Paper Card
   const pad=Math.round(pw*0.065),chin=Math.round(pw*0.24);
   ctx.fillStyle='#f6f4ed';roundRect(px,py,pw,ph,5);ctx.fill();
   ctx.restore();
   const innerW=pw-pad*2,innerH=ph-pad-chin;
   ctx.save();
   roundRect(px+pad,py+pad,innerW,innerH,2);ctx.clip();
   ctx.drawImage(imgDev,px+pad,py+pad,innerW,innerH);
   ctx.globalAlpha=sm;
   ctx.drawImage(imgPol,px+pad,py+pad,innerW,innerH);
   // Glossy specular diagonal sheen
   const gr=ctx.createLinearGradient(px,py,px+pw,py+ph);
   gr.addColorStop(0,'rgba(255,255,255,0.14)');gr.addColorStop(0.35,'rgba(255,255,255,0)');gr.addColorStop(0.7,'rgba(255,250,240,0.08)');gr.addColorStop(1,'rgba(255,255,255,0)');
   ctx.fillStyle=gr;ctx.fillRect(px+pad,py+pad,innerW,innerH);
   ctx.restore();
   // Animated Handwritten Sharpie Caption on Chin
   const fullCap="Summer '26 · Fjord";
   const visChars=Math.floor(clamp((local-0.25)*2.0,0,1)*fullCap.length);
   if(visChars>0){
    ctx.save();
    ctx.translate(px+pw/2,py+ph-chin*0.48);ctx.rotate(-0.018);
    ctx.fillStyle='#1c1b1a';ctx.font='600 22px "Plus Jakarta Sans",cursive,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(fullCap.slice(0,visChars),0,0);
    ctx.restore();
   }
  }else if(chapIdx===2){
   // Chapter 3: Optical Fisheye & 52 Live Filters
   drawUiShell(pal,5,'FX & Filters',['Filters','ASCII','Retro','Pro Lab'],0,'Optical Fisheye Lens Studio · 8mm Circular',[
    {lbl:'Fisheye Curve',val:Math.round(lerp(0,88,sm))+'%',pct:lerp(0,0.88,sm)},
    {lbl:'Edge Prism CA',val:Math.round(lerp(0,64,sm))+'%',pct:lerp(0,0.64,sm)},
    {lbl:'Barrel Softness',val:'24%',pct:0.24},
    {lbl:'Cos⁴ Vignette',val:'42%',pct:0.42}
   ]);
   const iw=stageW*0.88,ih=iw*(420/640),ix=stageX+(stageW-iw)/2,iy=stageY+(stageH-ih)/2;
   ctx.save();
   ctx.shadowColor='rgba(0,0,0,0.65)';ctx.shadowBlur=44;ctx.shadowOffsetY=18;
   roundRect(ix,iy,iw,ih,10);ctx.clip();
   ctx.drawImage(imgDev,ix,iy,iw,ih);
   ctx.globalAlpha=sm;
   ctx.drawImage(imgFish,ix,iy,iw,ih);
   ctx.restore();
  }else if(chapIdx===3){
   // Chapter 4: Live ASCII Studio & Local WebGPU AI
   drawUiShell(pal,5,'FX & Filters',['Filters','ASCII','Retro','Pro Lab'],1,'ASCII Studio · Matrix / Braille · WebGPU FP16 Ready',[
    {lbl:'Cell Density',val:'11 px',pct:0.45},
    {lbl:'Sobel Edges',val:Math.round(sm*100)+'%',pct:sm},
    {lbl:'CRT Phosphor Glow',val:'42%',pct:0.42},
    {lbl:'WebGPU Local AI',val:'FP16 Ready',pct:1.0}
   ]);
   const iw=stageW*0.92,ih=iw*(420/640),ix=stageX+(stageW-iw)/2,iy=stageY+(stageH-ih)/2;
   ctx.save();
   roundRect(ix,iy,iw,ih,10);ctx.clip();
   ctx.fillStyle='#050809';ctx.fillRect(ix,iy,iw,ih);
   ctx.globalAlpha=1-sm*0.78;
   ctx.drawImage(imgDev,ix,iy,iw,ih);
   ctx.globalAlpha=clamp(sm*1.3,0,1);
   const cw=iw/ascCols,ch=ih/ascRows;
   ctx.font=`700 ${Math.max(8,Math.floor(ch*0.95))}px ui-monospace,Consolas,monospace`;
   ctx.textAlign='center';ctx.textBaseline='middle';
   for(let r=0;r<ascRows;r++){
    for(let c=0;c<ascCols;c++){
     const q=(r*ascCols+c)*4;
     const R=ascData[q],G=ascData[q+1],B=ascData[q+2];
     const lum=(0.299*R+0.587*G+0.114*B)/255;
     const chIdx=Math.min(ascChars.length-1,Math.floor(lum*ascChars.length));
     const glyph=ascChars[chIdx];
     if(glyph===' ')continue;
     ctx.fillStyle=`rgb(${Math.round(lerp(R,56,0.28))},${Math.round(lerp(G,232,0.28))},${Math.round(lerp(B,170,0.28))})`;
     ctx.fillText(glyph,ix+(c+0.5)*cw,iy+(r+0.5)*ch);
    }
   }
   ctx.restore();
  }else{
   // Chapter 5: 9 Adaptive Themes
   drawUiShell(pal,0,'Themes & Studio',['RAW','Presets','Grade','Film'],2,`Active Theme: ${pal.name} · Zero Dividers · WCAG AAA`,[
    {lbl:'Exposure',val:'0.00',pct:0.5,center:true},
    {lbl:'Contrast',val:'+16',pct:0.58,center:true},
    {lbl:'Highlights',val:'-42',pct:0.29,center:true},
    {lbl:'Vibrance',val:'+22',pct:0.61,center:true}
   ]);
   const iw=stageW*0.90,ih=iw*(420/640),ix=stageX+(stageW-iw)/2,iy=stageY+(stageH-ih)/2;
   ctx.save();
   ctx.shadowColor='rgba(0,0,0,0.35)';ctx.shadowBlur=40;ctx.shadowOffsetY=14;
   roundRect(ix,iy,iw,ih,10);ctx.clip();
   ctx.drawImage(imgDev,ix,iy,iw,ih);
   ctx.restore();
  }

  // Update Controls UI
  if(badgeEl)badgeEl.lastChild.textContent=' '+CHAPTERS[chapIdx].badge;
  if(fillEl)fillEl.style.width=((safeT/DURATION)*100).toFixed(2)+'%';
  if(timeEl){
   const s=Math.floor(safeT);
   timeEl.textContent=`0:${String(s).padStart(2,'0')} / 0:30`;
  }
  chapBtns.forEach((b,i)=>b.classList.toggle('on',i===chapIdx));
 }

 function tick(now){
  const dt=clamp((now-lastTs)/1000,0,0.1);
  lastTs=now;
  if(playing)curTime=(curTime+dt)%DURATION;
  renderFrame(curTime);
  requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);

 function syncPlayIcon(){
  if(!playBtn)return;
  playBtn.innerHTML=playing
   ?'<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>'
   :'<svg viewBox="0 0 24 24"><path d="M7 4.5l13 7.5-13 7.5z"/></svg>';
  playBtn.setAttribute('aria-label',playing?'Pause demo':'Play demo');
 }
 syncPlayIcon();

 const togglePlay=()=>{playing=!playing;syncPlayIcon()};
 playBtn?.addEventListener('click',togglePlay);
 cv.addEventListener('click',togglePlay);
 chapBtns.forEach((b,i)=>{
  b.addEventListener('click',()=>{
   curTime=CHAPTERS[i].t+1.6;
   playing=true;syncPlayIcon();
  });
 });

 // Scrub bar drag
 const scrub=$('demo-scrub');
 let scrubbing=false;
 const seekFromEvent=e=>{
  const rect=scrub.getBoundingClientRect();
  const u=clamp((e.clientX-rect.left)/rect.width,0,0.999);
  curTime=u*DURATION;
 };
 scrub?.addEventListener('pointerdown',e=>{scrubbing=true;scrub.setPointerCapture(e.pointerId);seekFromEvent(e)});
 scrub?.addEventListener('pointermove',e=>{if(scrubbing)seekFromEvent(e)});
 scrub?.addEventListener('pointerup',()=>{scrubbing=false});

 // Export Real .webm Demo Video directly from the live canvas!
 const recBtn=$('demo-rec-btn');
 recBtn?.addEventListener('click',()=>{
  if(recorder&&recorder.state==='recording'){recorder.stop();return}
  if(!cv.captureStream||typeof MediaRecorder==='undefined'){alert('WebM recording is supported in Chrome, Edge, and Firefox.');return}
  recChunks=[];
  const stream=cv.captureStream(30);
  const mime=MediaRecorder.isTypeSupported('video/webm;codecs=vp9')?'video/webm;codecs=vp9':'video/webm';
  recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6000000});
  recorder.ondataavailable=e=>{if(e.data.size)recChunks.push(e.data)};
  recorder.onstop=()=>{
   recBtn.classList.remove('is-rec');recBtn.textContent='Save Demo .webm';
   const blob=new Blob(recChunks,{type:'video/webm'});
   const u=URL.createObjectURL(blob);
   const a=document.createElement('a');a.href=u;a.download='totone-studio-demo.webm';a.click();
   setTimeout(()=>URL.revokeObjectURL(u),2000);
  };
  curTime=0;playing=true;syncPlayIcon();
  recorder.start();
  recBtn.classList.add('is-rec');recBtn.textContent='Stop & Save .webm';
 });
}

/* ============================================================================
   5. INTERACTIVE BEFORE / AFTER COMPARISON WIDGET
   ============================================================================ */
function initBeforeAfter(){
 const cv=$('ba-canvas'),wrap=$('ba-wrap'),handle=$('ba-handle'),rLbl=$('ba-r-lbl');
 if(!cv||!wrap)return;
 const g=cv.getContext('2d');
 const W=720,H=450;cv.width=W;cv.height=H;

 const before=buildFjordScene(W,H,{ev:0.85,hiRec:0,shLift:0});
 const afterMap={
  raw:{img:buildFjordScene(W,H,{ev:-0.15,hiRec:0.9,shLift:0.75,warm:0.22}),lbl:'After (16-bit RAW Develop)'},
  polaroid:{img:buildFjordScene(W,H,{ev:-0.10,hiRec:0.82,shLift:0.60,warm:0.28,polaroid:0.95,leak:0.9}),lbl:'After (Polaroid SX-70 + Leak)'},
  fisheye:{img:buildFjordScene(W,H,{ev:-0.08,hiRec:0.85,shLift:0.65,warm:0.15,fisheye:0.88}),lbl:'After (8mm Optical Fisheye)'}
 };
 let mode='raw',split=0.52,drag=false;

 function paint(){
  const sx=Math.round(W*split);
  g.clearRect(0,0,W,H);
  g.drawImage(afterMap[mode].img,0,0,W,H);
  g.save();g.beginPath();g.rect(0,0,sx,H);g.clip();
  g.drawImage(before,0,0,W,H);
  g.restore();
  if(handle)handle.style.left=(split*100).toFixed(2)+'%';
  if(rLbl)rLbl.textContent=afterMap[mode].lbl;
 }
 paint();

 const setFromEv=e=>{
  const rect=wrap.getBoundingClientRect();
  split=clamp((e.clientX-rect.left)/rect.width,0.04,0.96);
  paint();
 };
 wrap.addEventListener('pointerdown',e=>{drag=true;wrap.setPointerCapture(e.pointerId);setFromEv(e)});
 wrap.addEventListener('pointermove',e=>{if(drag)setFromEv(e)});
 wrap.addEventListener('pointerup',()=>{drag=false});

 document.querySelectorAll('#ba-modes button').forEach(btn=>{
  btn.addEventListener('click',()=>{
   mode=btn.dataset.bam||'raw';
   document.querySelectorAll('#ba-modes button').forEach(x=>x.classList.toggle('on',x===btn));
   paint();
  });
 });
}

function boot(){
 initTheme();
 initPlatformCards();
 initDemoReel();
 initBeforeAfter();
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
else boot();
})();
