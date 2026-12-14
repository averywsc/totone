/* Totone Studio Download Page — 60fps Live Interactive Demo Video Reel using real Canon EOS 70D RAW photos,
   Interactive Before/After Compare, OS Detection, Live Theme Sync, Ambient Glow & Cursor Sheen */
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
 const [ar,ag,ab]=hexToRgb(t.acc);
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
 r.setProperty('--v2-glass',`rgba(${pr},${pg},${pb},${isLight?0.92:0.88})`);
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
 r.setProperty('--v2-sheen',isLight?'rgba(15,23,42,0.045)':'rgba(255,255,255,0.065)');
 r.setProperty('--v2-aura',isLight?`rgba(${ar},${ag},${ab},0.09)`:`rgba(${ar},${ag},${ab},0.10)`);
 r.setProperty('--v2-float-shadow',isLight?'0 18px 48px rgba(15,23,42,0.14), 0 2px 10px rgba(15,23,42,0.06)':'inset 0 1px 0 rgba(255,255,255,0.045), 0 28px 72px rgba(0,0,0,0.55)');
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
 const heroBtn=$('hero-dl-btn'),shortcutBtn=$('hero-shortcut-btn'),heroNote=$('hero-dl-note');
 if(isWin){
  cardWin?.classList.add('is-rec-os');
  if(heroBtn){
   heroBtn.textContent='Download for Windows';
   heroBtn.setAttribute('href','/download/Totone-Studio-Installer.bat');
   heroBtn.setAttribute('download','Totone-Studio-Installer.bat');
  }
  if(shortcutBtn){
   shortcutBtn.textContent='Add Desktop Shortcut';
   shortcutBtn.setAttribute('href','/download/Create-Totone-Shortcut.bat');
   shortcutBtn.setAttribute('download','Create-Totone-Shortcut.bat');
  }
  if(heroNote)heroNote.textContent='Double-click the downloaded file to install and pin Totone Studio to your Desktop';
 }else if(isMac||isLin){
  cardMac?.classList.add('is-rec-os');
  if(heroBtn){
   heroBtn.textContent=`Download for ${isMac?'macOS':'Linux'}`;
   heroBtn.setAttribute('href','https://github.com/averywsc/totone/archive/refs/heads/main.zip');
   heroBtn.removeAttribute('download');
  }
  if(shortcutBtn){
   shortcutBtn.textContent='Install Web App';
   shortcutBtn.setAttribute('href','#platforms');
   shortcutBtn.removeAttribute('download');
   shortcutBtn.addEventListener('click',e=>{
    if(deferredPrompt){e.preventDefault();$('pwa-install-btn')?.click()}
   });
  }
  if(heroNote)heroNote.textContent='Runs natively on Apple Silicon, Intel, and Linux, or install directly from your browser';
 }else{
  cardPwa?.classList.add('is-rec-os');
  if(heroBtn){
   heroBtn.textContent='Install Totone App';
   heroBtn.setAttribute('href','/?mode=photo');
   heroBtn.removeAttribute('download');
   heroBtn.addEventListener('click',e=>{
    if(deferredPrompt){e.preventDefault();$('pwa-install-btn')?.click()}
   });
  }
  if(shortcutBtn){
   shortcutBtn.textContent='Open Web Studio';
   shortcutBtn.setAttribute('href','/');
   shortcutBtn.removeAttribute('download');
  }
  if(heroNote)heroNote.textContent='Installs straight to your Home Screen with full offline support';
 }

 heroBtn?.addEventListener('click',()=>{
  if(isWin&&heroNote)heroNote.textContent='Downloading Totone-Studio-Installer.bat - double-click it to finish setup and add your Desktop shortcut';
 });
 shortcutBtn?.addEventListener('click',()=>{
  if(isWin&&heroNote)heroNote.textContent='Downloading Create-Totone-Shortcut.bat - double-click it to pin Totone Studio to your Desktop';
 });

 $('pwa-install-btn')?.addEventListener('click',async()=>{
  if(deferredPrompt){
   deferredPrompt.prompt();
   try{await deferredPrompt.userChoice}catch{}
   deferredPrompt=null;
  }else{
   window.location.href='/?mode=photo';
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
   3. REAL PHOTO PROCESSING ENGINE (LINEAR RAW, POLAROID 600, 8MM FISHEYE, ASCII)
   ============================================================================ */
function loadImg(src){
 return new Promise((resolve,reject)=>{
  const im=new Image();
  im.crossOrigin='anonymous';
  im.onload=()=>resolve(im);
  im.onerror=reject;
  im.src=src;
 });
}

function drawCover(g,img,w,h){
 const sc=Math.max(w/img.width,h/img.height);
 const dw=img.width*sc,dh=img.height*sc;
 g.drawImage(img,(w-dw)/2,(h-dh)/2,dw,dh);
}

function processPhoto(img,w,h,opts={}){
 const srcCv=document.createElement('canvas');
 srcCv.width=w;srcCv.height=h;
 const sg=srcCv.getContext('2d',{willReadFrequently:true});
 drawCover(sg,img,w,h);
 const srcIm=sg.getImageData(0,0,w,h),sd=srcIm.data;

 const outCv=document.createElement('canvas');
 outCv.width=w;outCv.height=h;
 const og=outCv.getContext('2d');
 const outIm=og.createImageData(w,h),d=outIm.data;

 const evMul=Math.pow(2,opts.ev||0);
 const shLift=opts.shLift||0;
 const hiRec=opts.hiRec||0;
 const sat=opts.sat??1;
 const con=opts.con??1;
 const warm=opts.warm||0;
 const pol=opts.polaroid||0;
 const leak=opts.leak||0;
 const fisheye=opts.fisheye||0;

 const sampleRGB=(fx,fy)=>{
  const ix=clamp(Math.round(fx*(w-1)),0,w-1);
  const iy=clamp(Math.round(fy*(h-1)),0,h-1);
  const p=(iy*w+ix)*4;
  return [sd[p],sd[p+1],sd[p+2]];
 };

 for(let y=0;y<h;y++){
  const ny0=y/h;
  for(let x=0;x<w;x++){
   const nx0=x/w;
   const q=(y*w+x)*4;
   let nx=nx0,ny=ny0,caOff=0,vign=1;

   if(fisheye>0.01){
    const dx=(nx0-0.5)*2,dy=(ny0-0.5)*2*(h/w);
    const r=Math.hypot(dx,dy);
    const maxR=0.86;
    if(r>maxR){
     d[q]=8;d[q+1]=8;d[q+2]=12;d[q+3]=255;continue;
    }
    const nr=Math.pow(r/maxR,0.54)*maxR;
    const sc=r>0.0001?nr/r:1;
    nx=0.5+(dx*sc)*0.5;
    ny=0.5+(dy*sc)*0.5*(w/h);
    caOff=r*0.016*fisheye;
    vign=1-Math.pow(r/maxR,3.2)*0.48;
   }

   let [r,g,b]=sampleRGB(nx,ny);
   if(caOff>0.001){
    r=sampleRGB(clamp(nx+caOff,0,1),ny)[0];
    b=sampleRGB(clamp(nx-caOff,0,1),ny)[2];
   }

   // Normalize & linear develop
   let rf=r/255,gf=g/255,bf=b/255;
   rf=Math.pow(rf,2.2)*evMul*(1+warm*0.18);
   gf=Math.pow(gf,2.2)*evMul*(1+warm*0.03);
   bf=Math.pow(bf,2.2)*evMul*(1-warm*0.15);

   const lum=Math.max(0.0001,0.2126*rf+0.7152*gf+0.0722*bf);
   if(shLift>0){
    const sw=Math.pow(clamp(1-lum*2.6,0,1),1.45);
    const k=1+shLift*sw*2.5;
    rf*=k;gf*=k;bf*=k;
   }
   if(hiRec>0){
    const hw=clamp((lum-0.45)/0.75,0,1);
    const k=1/(1+hiRec*hw*1.3);
    rf*=k;gf*=k;bf*=k;
   }

   // Filmic curve back to sRGB
   const film=v=>clamp((v*(2.51*v+0.03))/(v*(2.43*v+0.59)+0.14),0,1);
   let sr=Math.pow(film(rf*1.12),1/2.2)*255;
   let sg2=Math.pow(film(gf*1.12),1/2.2)*255;
   let sb=Math.pow(film(bf*1.12),1/2.2)*255;

   // Contrast & Saturation
   sr=(sr-128)*con+128;sg2=(sg2-128)*con+128;sb=(sb-128)*con+128;
   const l2=0.299*sr+0.587*sg2+0.114*sb;
   sr=l2+(sr-l2)*sat;sg2=l2+(sg2-l2)*sat;sb=l2+(sb-l2)*sat;

   // Polaroid SX-70 / 600 creamy lift + analog grain
   if(pol>0){
    sr=lerp(sr,sr*1.04+17,pol);
    sg2=lerp(sg2,sg2*1.01+20,pol);
    sb=lerp(sb,sb*0.92+21,pol);
    const n=((Math.sin(x*12.9898+y*78.233)*43758.5453)%1)*15*pol;
    sr+=n;sg2+=n;sb+=n;
   }
   // Warm optical left light leak
   if(leak>0){
    const lx=clamp(1-(nx0/0.46),0,1),ly=clamp(1-((1-ny0)/0.82),0,1);
    const lk=lx*lx*(0.45+0.55*ly)*leak;
    sr+=lk*195;sg2+=lk*82;sb+=lk*24;
   }
   d[q]=clamp(sr*vign,0,255);
   d[q+1]=clamp(sg2*vign,0,255);
   d[q+2]=clamp(sb*vign,0,255);
   d[q+3]=255;
  }
 }
 og.putImageData(outIm,0,0);
 return outCv;
}

function computeHistogram(cv){
 const g=cv.getContext('2d',{willReadFrequently:true});
 const d=g.getImageData(0,0,cv.width,cv.height).data;
 const hr=new Float32Array(48),hg=new Float32Array(48),hb=new Float32Array(48);
 for(let i=0;i<d.length;i+=16){
  hr[Math.min(47,(d[i]*47/255)|0)]++;
  hg[Math.min(47,(d[i+1]*47/255)|0)]++;
  hb[Math.min(47,(d[i+2]*47/255)|0)]++;
 }
 let mx=1;
 for(let i=1;i<47;i++)mx=Math.max(mx,hr[i],hg[i],hb[i]);
 for(let i=0;i<48;i++){hr[i]=Math.min(1,hr[i]/mx);hg[i]=Math.min(1,hg[i]/mx);hb[i]=Math.min(1,hb[i]/mx)}
 return [hr,hg,hb];
}

/* ============================================================================
   4. 60FPS INTERACTIVE DEMO REEL PLAYER (USING REAL SINGAPORE & BALI CR2 PHOTOS!)
   ============================================================================ */
const DURATION=30;
const CHAPTERS=[
 {t:0,end:6,title:'Camera RAW',badge:'Canon EOS 70D / IMG_8729.CR2 (RAW Develop)',halo:'rgba(255,255,255,0.14)'},
 {t:6,end:12,title:'Polaroid & Film',badge:'Canon EOS 70D / IMG_8616.CR2 (Polaroid 600)',halo:'rgba(255,255,255,0.13)'},
 {t:12,end:18,title:'Optical Fisheye',badge:'Canon EOS 70D / IMG_9423.CR2 (8mm Fisheye)',halo:'rgba(255,255,255,0.15)'},
 {t:18,end:24,title:'ASCII & AI',badge:'Canon EOS 70D / IMG_9351.CR2 (ASCII Studio)',halo:'rgba(255,255,255,0.13)'},
 {t:24,end:30,title:'9 Themes',badge:'Canon EOS 70D / IMG_9351.CR2 (9 Themes)',halo:'rgba(255,255,255,0.14)'}
];

async function initDemoAndCompare(){
 const [sg1,sg2,bali1,bali2]=await Promise.all([
  loadImg('/download/media/singapore-1.jpg?v=2'),
  loadImg('/download/media/singapore-2.jpg?v=2'),
  loadImg('/download/media/bali-1.jpg?v=2'),
  loadImg('/download/media/bali-2.jpg?v=2')
 ]);

 const cv=$('demo-canvas');
 if(cv){
  /* --- A. Pre-render real processed keyframes for legacy canvas demo reel --- */
  const bali1Raw=processPhoto(bali1,680,453,{ev:-0.25,shLift:0,sat:0.92,con:0.95});
  const bali1Dev=processPhoto(bali1,680,453,{ev:0.58,shLift:0.94,hiRec:0.42,sat:1.30,con:1.12,warm:0.24});
  const bali2Base=processPhoto(bali2,520,520,{ev:0.06,shLift:0.22,sat:1.06,con:1.04});
  const bali2Pol=processPhoto(bali2,520,520,{ev:0.24,shLift:0.46,sat:1.05,con:1.08,warm:0.26,polaroid:0.92,leak:0.88});
  const sg1Dev=processPhoto(sg1,680,453,{ev:0.28,shLift:0.55,sat:1.28,con:1.14});
  const sg1Fish=processPhoto(sg1,680,453,{ev:0.34,shLift:0.64,sat:1.34,con:1.16,fisheye:1.0});
  const sg2Dev=processPhoto(sg2,680,453,{ev:0.34,shLift:0.62,hiRec:0.25,sat:1.24,con:1.14});
  const histBefore=computeHistogram(bali1Raw);
  const histAfter=computeHistogram(bali1Dev);
  const ascCols=86,ascRows=46;
  const tmp=document.createElement('canvas');tmp.width=ascCols;tmp.height=ascRows;
  const tg=tmp.getContext('2d');tg.drawImage(sg2Dev,0,0,ascCols,ascRows);
  const ascData=tg.getImageData(0,0,ascCols,ascRows).data;
  const ascChars=' .:-=+*#%@';
  const ctx=cv.getContext('2d');
  const W=1280,H=768;
  cv.width=W;cv.height=H;

  let playing=true,curTime=0,lastTs=performance.now();
  let recorder=null,recChunks=[];

  const playBtn=$('demo-play'),timeEl=$('demo-time'),fillEl=$('demo-fill'),badgeEl=$('demo-badge');
  const chapBtns=[...document.querySelectorAll('.dl-chap')];
  const roundRect=(x,y,w,h,r)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r)};

  function drawUiShell(pal,activeRail,panelTitle,subTabs,activeSub,exifText,sliders){
   ctx.fillStyle=pal.void;ctx.fillRect(0,0,W,H);

   // Floating Top Bar with Glowing White Monochrome Aperture Mark
   ctx.save();
   ctx.shadowColor='rgba(0,0,0,0.35)';ctx.shadowBlur=24;ctx.shadowOffsetY=8;
   ctx.fillStyle=pal.glass;roundRect(14,14,W-28,48,14);ctx.fill();
   ctx.restore();
   ctx.save();
   ctx.fillStyle='#0c0c10';roundRect(24,27,22,22,6);ctx.fill();
   ctx.shadowColor='rgba(255,255,255,0.55)';ctx.shadowBlur=5;
   ctx.strokeStyle='rgba(255,255,255,0.88)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(35,38,7.2,0,Math.PI*2);ctx.stroke();
   ctx.fillStyle='#ffffff';ctx.fillRect(31,34.5,8,1.8);ctx.fillRect(34.1,36.8,1.8,5.2);
   ctx.restore();
   ctx.fillStyle=pal.heading;ctx.font='700 15px "Satoshi","Instrument Sans",sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
   ctx.fillText('Totone',53,38);
   ctx.fillStyle=pal.acc;roundRect(114,24,104,28,8);ctx.fill();
   ctx.fillStyle=pal.accInk;ctx.font='600 11.5px Inter,sans-serif';ctx.textAlign='center';
   ctx.fillText('Photo & RAW',166,38);
   ctx.fillStyle=pal.ctrl;roundRect(228,24,54,28,8);ctx.fill();
   ctx.fillStyle=pal.ink2;ctx.fillText('File ▾',255,38);
   ctx.fillStyle=pal.ctrl;roundRect(292,24,84,28,8);ctx.fill();
   ctx.fillStyle=pal.ink2;ctx.font='500 13px Inter,sans-serif';ctx.fillText('↶   ↷   ↺',334,38);
   ctx.fillStyle=pal.ctrl;roundRect(W-450,23,200,30,9);ctx.fill();
   ctx.fillStyle=pal.mute;ctx.font='400 11.5px Inter,sans-serif';ctx.textAlign='left';
   ctx.fillText('Search tools, filters, AI…',W-436,38);
   ctx.fillStyle=pal.acc;roundRect(W-106,23,78,30,9);ctx.fill();
   ctx.fillStyle=pal.accInk;ctx.font='600 12px Inter,sans-serif';ctx.textAlign='center';
   ctx.fillText('Export',W-67,38);

   // Floating Left Workspace Rail
   ctx.fillStyle=pal.glass;roundRect(14,74,66,356,16);ctx.fill();
   ['Color','Edit','Layers','AI','Design','FX'].forEach((lbl,i)=>{
    const ry=84+i*56;
    if(i===activeRail){
     ctx.fillStyle=pal.acc;roundRect(21,ry,52,48,11);ctx.fill();
     ctx.fillStyle=pal.accInk;
    }else ctx.fillStyle=pal.mute;
    ctx.font='600 10.5px Inter,sans-serif';ctx.textAlign='center';
    ctx.fillText(lbl,47,ry+28);
   });

   // Floating Live EXIF HUD Pill
   if(exifText){
    const ew=460,ex=(W-360+80-ew)/2;
    ctx.fillStyle=pal.glass;roundRect(ex,74,ew,32,999);ctx.fill();
    ctx.fillStyle=pal.acc;roundRect(ex+8,80,46,20,6);ctx.fill();
    ctx.fillStyle=pal.accInk;ctx.font='700 10px Inter,sans-serif';ctx.textAlign='center';
    ctx.fillText('CR2',ex+31,90);
    ctx.fillStyle=pal.ink;ctx.font='500 11.5px Inter,sans-serif';ctx.textAlign='left';
    ctx.fillText(exifText,ex+64,90);
   }

   // Floating Right Inspector Drawer
   const dx=W-344,dw=330,dh=H-88;
   ctx.save();
   ctx.shadowColor='rgba(0,0,0,0.4)';ctx.shadowBlur=32;ctx.shadowOffsetY=12;
   ctx.fillStyle=pal.glass;roundRect(dx,74,dw,dh,16);ctx.fill();
   ctx.restore();
   ctx.fillStyle=pal.heading;ctx.font='700 15px "Satoshi","Instrument Sans",sans-serif';ctx.textAlign='left';
   ctx.fillText(panelTitle,dx+18,100);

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

   ctx.fillStyle=pal.card;roundRect(dx+14,158,dw-28,Math.min(480,sliders.length*54+28),13);ctx.fill();
   sliders.forEach((sl,i)=>{
    const sy=180+i*52;
    ctx.fillStyle=pal.ink2;ctx.font='500 12px Inter,sans-serif';ctx.textAlign='left';
    ctx.fillText(sl.lbl,dx+28,sy);
    ctx.fillStyle=pal.mute;ctx.textAlign='right';
    ctx.fillText(sl.val,dx+dw-28,sy);
    const trX=dx+28,trW=dw-56,trY=sy+16;
    ctx.fillStyle=pal.track;roundRect(trX,trY,trW,4,999);ctx.fill();
    const p=clamp(sl.pct,0,1);
    const a=sl.center?Math.min(0.5,p):0,b=sl.center?Math.max(0.5,p):p;
    ctx.fillStyle=pal.acc;roundRect(trX+trW*a,trY,trW*(b-a),4,999);ctx.fill();
    ctx.beginPath();ctx.arc(trX+trW*p,trY+2,6.5,0,Math.PI*2);ctx.fillStyle=pal.acc;ctx.fill();
   });

   // Bottom Status Pill
   ctx.fillStyle=pal.glass;roundRect(14,H-46,310,30,999);ctx.fill();
   ctx.fillStyle=pal.mute;ctx.font='500 11px Inter,sans-serif';ctx.textAlign='left';
   ctx.fillText('5472 × 3648 px   Canon CR2 RAW   Fit',30,H-31);
  }

  function renderFrame(t){
   const safeT=((t%DURATION)+DURATION)%DURATION;
   const chapIdx=clamp(Math.floor(safeT/6),0,CHAPTERS.length-1);
   const local=(safeT%6)/6;
   const sm=ease(clamp(local*1.25,0,1));

   let pal={void:'#0b0b0e',glass:'rgba(21,21,27,0.95)',card:'#1c1c24',ctrl:'#252530',track:'rgba(255,255,255,0.14)',ink:'#f4f4f6',ink2:'#c8c8d4',mute:'#868696',heading:'#ffffff',acc:'#ffffff',accInk:'#0a0b0f',name:'Obsidian'};

   if(chapIdx===4){
    const tList=[
     {void:'#0b0b0e',glass:'rgba(21,21,27,0.95)',card:'#1c1c24',ctrl:'#252530',track:'rgba(255,255,255,0.14)',ink:'#f4f4f6',ink2:'#c8c8d4',mute:'#868696',heading:'#ffffff',acc:'#ffffff',accInk:'#0a0b0f',name:'Obsidian'},
     {void:'#eceff4',glass:'rgba(255,255,255,0.95)',card:'#f1f4f8',ctrl:'#e4e9f0',track:'rgba(15,23,42,0.16)',ink:'#111827',ink2:'#374151',mute:'#64748b',heading:'#0f172a',acc:'#1d4ed8',accInk:'#ffffff',name:'Paper Light'},
     {void:'#140b14',glass:'rgba(33,19,33,0.95)',card:'#2d1b2d',ctrl:'#3a233a',track:'rgba(255,255,255,0.14)',ink:'#fdf2f8',ink2:'#f5d0e6',mute:'#c084a8',heading:'#ffffff',acc:'#f472b6',accInk:'#1f0815',name:'Sakura Dusk'},
     {void:'#071a2c',glass:'rgba(14,41,68,0.95)',card:'#163759',ctrl:'#1e456d',track:'rgba(255,255,255,0.15)',ink:'#f0f9ff',ink2:'#bae6fd',mute:'#7dd3fc',heading:'#ffffff',acc:'#38bdf8',accInk:'#041524',name:'Frutiger Aero'},
     {void:'#120f0c',glass:'rgba(29,24,19,0.95)',card:'#28211a',ctrl:'#352b22',track:'rgba(255,255,255,0.14)',ink:'#faf5ee',ink2:'#e5d8c8',mute:'#a89886',heading:'#ffffff',acc:'#f59e0b',accInk:'#1a1004',name:'Warm Film'}
    ];
    pal=tList[Math.min(tList.length-1,Math.floor(local*tList.length))];
   }

   const stageX=104,stageY=126,stageW=W-344-stageX-26,stageH=H-stageY-64;

   if(chapIdx===0){
    // Chapter 1: Real Canon EOS 70D Bali Ocean Sunset RAW Develop
    const ev=lerp(0.0,0.58,sm);
    const sh=Math.round(lerp(0,94,sm));
    const hi=Math.round(lerp(0,-42,sm));
    const temp=Math.round(lerp(5400,6350,sm));
    drawUiShell(pal,0,'Color',['RAW','Presets','Grade','Film'],0,'Canon EOS 70D   18mm   f/4   1/2500s   ISO 100',[
     {lbl:'Exposure (EV)',val:'+'+ev.toFixed(2),pct:(ev+4)/8,center:true},
     {lbl:'Shadows',val:'+'+sh,pct:(sh+100)/200,center:true},
     {lbl:'Highlights',val:String(hi),pct:(hi+100)/200,center:true},
     {lbl:'Temp (K)',val:temp+'K',pct:(temp-2200)/9300,center:false},
     {lbl:'Vibrance',val:'+'+Math.round(sm*32),pct:0.5+sm*0.20,center:true}
    ]);
    const iw=stageW*0.92,ih=iw*(453/680),ix=stageX+(stageW-iw)/2,iy=stageY+(stageH-ih)/2;
    ctx.save();
    ctx.shadowColor='rgba(0,0,0,0.72)';ctx.shadowBlur=44;ctx.shadowOffsetY=18;
    roundRect(ix,iy,iw,ih,8);ctx.clip();
    ctx.drawImage(bali1Raw,ix,iy,iw,ih);
    ctx.globalAlpha=sm;
    ctx.drawImage(bali1Dev,ix,iy,iw,ih);
    ctx.restore();

    // Real Pixel RGB Histogram inside Inspector
    const hx=W-326,hy=475,hw=294,hh=96;
    ctx.fillStyle=pal.card;roundRect(hx,hy,hw,hh,12);ctx.fill();
    ctx.fillStyle=pal.mute;ctx.font='600 10px Inter,sans-serif';ctx.textAlign='left';
    ctx.fillText('LIVE RGB HISTOGRAM (IMG_8729.CR2)',hx+12,hy+18);
    const cols=['rgba(239,68,68,0.58)','rgba(34,197,94,0.55)','rgba(59,130,246,0.58)'];
    cols.forEach((col,ci)=>{
     ctx.beginPath();ctx.moveTo(hx+12,hy+hh-10);
     for(let i=0;i<48;i++){
      const v=lerp(histBefore[ci][i],histAfter[ci][i],sm)*58;
      ctx.lineTo(hx+12+(i/47)*(hw-24),hy+hh-10-v);
     }
     ctx.lineTo(hx+hw-12,hy+hh-10);ctx.closePath();ctx.fillStyle=col;ctx.fill();
    });
   }else if(chapIdx===1){
    // Chapter 2: Real Bali Surf & Red Flag inside classic Square Polaroid 600 Glossy
    drawUiShell(pal,0,'Color',['RAW','Presets','Grade','Film'],3,'Canon EOS 70D   135mm   f/5.6   1/2500s   ISO 125',[
     {lbl:'Film Strength',val:Math.round(lerp(40,92,sm))+'%',pct:lerp(0.4,0.92,sm)},
     {lbl:'Halation Bloom',val:Math.round(lerp(0,48,sm))+'%',pct:lerp(0,0.48,sm)},
     {lbl:'Chemical & Gloss',val:Math.round(lerp(0,68,sm))+'%',pct:lerp(0,0.68,sm)},
     {lbl:'Dust & Grain',val:Math.round(lerp(0,26,sm))+'%',pct:lerp(0,0.26,sm)},
     {lbl:'Light Leak',val:'Warm Burn',pct:0.80}
    ]);
    const ph=stageH*0.95,pw=ph*0.825,px=stageX+(stageW-pw)/2,py=stageY+(stageH-ph)/2;
    ctx.save();
    ctx.shadowColor='rgba(0,0,0,0.75)';ctx.shadowBlur=48;ctx.shadowOffsetY=20;
    const pad=Math.round(pw*0.062),innerW=pw-pad*2,innerH=innerW,chin=ph-pad-innerH;
    ctx.fillStyle='#f6f4ed';roundRect(px,py,pw,ph,5);ctx.fill();
    ctx.restore();
    ctx.save();
    roundRect(px+pad,py+pad,innerW,innerH,2);ctx.clip();
    ctx.drawImage(bali2Base,px+pad,py+pad,innerW,innerH);
    ctx.globalAlpha=sm;
    ctx.drawImage(bali2Pol,px+pad,py+pad,innerW,innerH);
    const gr=ctx.createLinearGradient(px,py,px+pw,py+ph);
    gr.addColorStop(0,'rgba(255,255,255,0.14)');gr.addColorStop(0.35,'rgba(255,255,255,0)');gr.addColorStop(0.7,'rgba(255,250,240,0.08)');gr.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=gr;ctx.fillRect(px+pad,py+pad,innerW,innerH);
    ctx.restore();
    const fullCap='Bali Surf  135mm';
    const visChars=Math.floor(clamp((local-0.18)*2.0,0,1)*fullCap.length);
    if(visChars>0){
     ctx.save();
     ctx.translate(px+pw/2,py+ph-chin*0.48);ctx.rotate(-0.014);
     ctx.fillStyle='#1c1b1a';ctx.font='600 21px "Plus Jakarta Sans",cursive,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
     ctx.fillText(fullCap.slice(0,visChars),0,0);
     ctx.restore();
    }
   }else if(chapIdx===2){
    // Chapter 3: Real Neon Supertree Grove Lattice through 8mm Optical Fisheye Lens Studio
    drawUiShell(pal,5,'FX & Filters',['Filters','ASCII','Retro','Pro Lab'],0,'Optical Fisheye Studio   IMG_9423.CR2   8mm Circular',[
     {lbl:'Fisheye Curve',val:Math.round(lerp(0,92,sm))+'%',pct:lerp(0,0.92,sm)},
     {lbl:'Edge Prism CA',val:Math.round(lerp(0,68,sm))+'%',pct:lerp(0,0.68,sm)},
     {lbl:'Barrel Softness',val:'24%',pct:0.24},
     {lbl:'Cos⁴ Vignette',val:'46%',pct:0.46}
    ]);
    const iw=stageW*0.90,ih=iw*(453/680),ix=stageX+(stageW-iw)/2,iy=stageY+(stageH-ih)/2;
    ctx.save();
    ctx.shadowColor='rgba(0,0,0,0.7)';ctx.shadowBlur=44;ctx.shadowOffsetY=18;
    roundRect(ix,iy,iw,ih,10);ctx.clip();
    ctx.drawImage(sg1Dev,ix,iy,iw,ih);
    ctx.globalAlpha=sm;
    ctx.drawImage(sg1Fish,ix,iy,iw,ih);
    ctx.restore();
   }else if(chapIdx===3){
    // Chapter 4: Real Marina Bay Sands & Supertree Canopy morphed into Live ASCII Studio
    drawUiShell(pal,5,'FX & Filters',['Filters','ASCII','Retro','Pro Lab'],1,'Canon EOS 70D   IMG_9351.CR2   ASCII & WebGPU AI',[
     {lbl:'Cell Density',val:'11 px',pct:0.45},
     {lbl:'ASCII Blend',val:Math.round(sm*100)+'%',pct:sm},
     {lbl:'CRT Phosphor Glow',val:'42%',pct:0.42},
     {lbl:'WebGPU Local AI',val:'FP16 Ready',pct:1.0}
    ]);
    const iw=stageW*0.92,ih=iw*(453/680),ix=stageX+(stageW-iw)/2,iy=stageY+(stageH-ih)/2;
    ctx.save();
    roundRect(ix,iy,iw,ih,10);ctx.clip();
    ctx.fillStyle='#06090c';ctx.fillRect(ix,iy,iw,ih);
    ctx.globalAlpha=1-sm*0.74;
    ctx.drawImage(sg2Dev,ix,iy,iw,ih);
    ctx.globalAlpha=clamp(sm*1.3,0,1);
    const cw=iw/ascCols,ch=ih/ascRows;
    ctx.font=`700 ${Math.max(8,Math.floor(ch*0.95))}px ui-monospace,Consolas,monospace`;
    ctx.textAlign='center';ctx.textBaseline='middle';
    for(let r=0;r<ascRows;r++){
     for(let c=0;c<ascCols;c++){
      const q=(r*ascCols+c)*4;
      const R=ascData[q],G=ascData[q+1],B=ascData[q+2];
      const lum=Math.pow(clamp((0.299*R+0.587*G+0.114*B)/255,0,1),0.78);
      const chIdx=Math.min(ascChars.length-1,Math.floor(lum*ascChars.length));
      const glyph=ascChars[chIdx];
      if(glyph===' ')continue;
      ctx.fillStyle=`rgb(${Math.round(lerp(R,130,0.22))},${Math.round(lerp(G,215,0.22))},${Math.round(lerp(B,255,0.22))})`;
      ctx.fillText(glyph,ix+(c+0.5)*cw,iy+(r+0.5)*ch);
     }
    }
    ctx.restore();
   }else{
    // Chapter 5: Real Marina Bay Sands at Night across 9 Adaptive Themes
    drawUiShell(pal,0,'Themes & Studio',['RAW','Presets','Grade','Film'],2,`Theme: ${pal.name}   Canon EOS 70D   26mm   f/4.5`,[
     {lbl:'Exposure',val:'+0.34',pct:0.58,center:true},
     {lbl:'Contrast',val:'+14',pct:0.57,center:true},
     {lbl:'Shadows',val:'+62',pct:0.81,center:true},
     {lbl:'Vibrance',val:'+24',pct:0.62,center:true}
    ]);
    const iw=stageW*0.90,ih=iw*(453/680),ix=stageX+(stageW-iw)/2,iy=stageY+(stageH-ih)/2;
    ctx.save();
    ctx.shadowColor='rgba(0,0,0,0.44)';ctx.shadowBlur=40;ctx.shadowOffsetY=14;
    roundRect(ix,iy,iw,ih,10);ctx.clip();
    ctx.drawImage(sg2Dev,ix,iy,iw,ih);
    ctx.restore();
   }

   if(badgeEl)badgeEl.lastChild.textContent=' '+CHAPTERS[chapIdx].badge;
   document.documentElement.style.setProperty('--v2-halo',CHAPTERS[chapIdx].halo);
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
    curTime=CHAPTERS[i].t+1.8;
    playing=true;syncPlayIcon();
   });
  });

  const scrub=$('demo-scrub');
  let scrubbing=false;
  const seekFromEvent=e=>{
   const rect=scrub.getBoundingClientRect();
   curTime=clamp((e.clientX-rect.left)/rect.width,0,0.999)*DURATION;
  };
  scrub?.addEventListener('pointerdown',e=>{scrubbing=true;scrub.setPointerCapture(e.pointerId);seekFromEvent(e)});
  scrub?.addEventListener('pointermove',e=>{if(scrubbing)seekFromEvent(e)});
  scrub?.addEventListener('pointerup',()=>{scrubbing=false});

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
    recBtn.classList.remove('is-rec');recBtn.textContent='Save .webm';
    const blob=new Blob(recChunks,{type:'video/webm'});
    const u=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=u;a.download='totone-studio-demo.webm';a.click();
    setTimeout(()=>URL.revokeObjectURL(u),2000);
   };
   curTime=0;playing=true;syncPlayIcon();
   recorder.start();
   recBtn.classList.add('is-rec');recBtn.textContent='Stop & Save';
  });
 }

 /* --- B. Interactive Before / After Comparison using Real CR2 Photos! --- */
 const baCv=$('ba-canvas'),wrap=$('ba-wrap'),handle=$('ba-handle'),rLbl=$('ba-r-lbl'),lLbl=wrap?.querySelector('.dl-ba-lbl.l');
 if(baCv&&wrap){
  const g=baCv.getContext('2d');
  const BW=720,BH=450;baCv.width=BW;baCv.height=BH;

  const pairs={
   raw:{
    before:processPhoto(bali1,BW,BH,{ev:-0.25,shLift:0,sat:0.92,con:0.95}),
    after:processPhoto(bali1,BW,BH,{ev:0.58,shLift:0.94,hiRec:0.42,sat:1.30,con:1.12,warm:0.24}),
    l:'Before (IMG_8729.CR2)',
    r:'After (16-bit RAW Develop)'
   },
   polaroid:{
    before:processPhoto(bali2,BW,BH,{ev:0.02,shLift:0.08,sat:1.0,con:1.0}),
    after:processPhoto(bali2,BW,BH,{ev:0.24,shLift:0.46,sat:1.06,con:1.08,warm:0.26,polaroid:0.92,leak:0.88}),
    l:'Before (IMG_8616.CR2)',
    r:'After (Polaroid SX-70 + Leak)'
   },
   fisheye:{
    before:processPhoto(sg1,BW,BH,{ev:0.18,shLift:0.35,sat:1.16,con:1.08}),
    after:processPhoto(sg1,BW,BH,{ev:0.34,shLift:0.64,sat:1.34,con:1.16,fisheye:1.0}),
    l:'Before (IMG_9423.CR2)',
    r:'After (8mm Optical Fisheye)'
   }
  };
  let mode='raw',split=0.52,drag=false;

  function paint(){
   const p=pairs[mode];
   const sx=Math.round(BW*split);
   g.clearRect(0,0,BW,BH);
   g.drawImage(p.after,0,0,BW,BH);
   g.save();g.beginPath();g.rect(0,0,sx,BH);g.clip();
   g.drawImage(p.before,0,0,BW,BH);
   g.restore();
   if(handle)handle.style.left=(split*100).toFixed(2)+'%';
   if(lLbl)lLbl.textContent=p.l;
   if(rLbl)rLbl.textContent=p.r;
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
}

function initVisualEffects(){
 document.querySelectorAll('.dl-sheen-card').forEach(card=>{
  card.addEventListener('pointermove',e=>{
   const rect=card.getBoundingClientRect();
   card.style.setProperty('--mx',(e.clientX-rect.left)+'px');
   card.style.setProperty('--my',(e.clientY-rect.top)+'px');
  });
 });
 const els=[...document.querySelectorAll('.dl-reveal:not(.is-in)')];
 const revealVisible=()=>{
  const vh=window.innerHeight||900;
  els.forEach(el=>{
   if(el.classList.contains('is-in'))return;
   const r=el.getBoundingClientRect();
   if(r.top<vh+120&&r.bottom>-120)el.classList.add('is-in');
  });
 };
 if('IntersectionObserver' in window&&els.length){
  const io=new IntersectionObserver(entries=>{
   entries.forEach(en=>{
    if(en.isIntersecting){en.target.classList.add('is-in');io.unobserve(en.target)}
   });
  },{threshold:0.01,rootMargin:'100px 0px 100px 0px'});
  els.forEach(el=>io.observe(el));
  window.addEventListener('scroll',revealVisible,{passive:true});
  window.addEventListener('resize',revealVisible,{passive:true});
  setTimeout(revealVisible,120);
  setTimeout(()=>els.forEach(el=>el.classList.add('is-in')),1200);
 }else{
  els.forEach(el=>el.classList.add('is-in'));
 }
}

function initShowcaseVideos(){
 const vids=[
  {id:'dl-flow-vid',prog:'dl-flow-prog'},
  {id:'dl-mob-vid',prog:'dl-mob-prog'}
 ];
 const syncIcons=vid=>{
  const card=vid.closest('.dl-vid-card');
  if(card)card.classList.toggle('is-paused',vid.paused);
  document.querySelectorAll(`[data-vc-play="${vid.id}"]`).forEach(btn=>{
   btn.querySelector('.ic-pause')?.toggleAttribute('hidden',vid.paused);
   btn.querySelector('.ic-play')?.toggleAttribute('hidden',!vid.paused);
  });
  document.querySelectorAll(`[data-vc-mute="${vid.id}"]`).forEach(btn=>{
   btn.querySelector('.ic-muted')?.toggleAttribute('hidden',!vid.muted);
   btn.querySelector('.ic-sound')?.toggleAttribute('hidden',vid.muted);
  });
 };

 const togglePlay=vid=>{
  if(vid.paused)vid.play().catch(()=>{});
  else vid.pause();
 };

 const toggleMute=vid=>{
  const nextMuted=!vid.muted;
  // Mute the other showcase video when unmuting this one
  if(!nextMuted){
   vids.forEach(o=>{
    if(o.id!==vid.id){
     const ov=$(o.id);if(ov){ov.muted=true;syncIcons(ov)}
    }
   });
  }
  vid.muted=nextMuted;
  if(vid.paused)vid.play().catch(()=>{});
  syncIcons(vid);
 };

 const io=('IntersectionObserver' in window)?new IntersectionObserver(entries=>{
  entries.forEach(en=>{
   const v=en.target;
   if(en.isIntersecting){
    if(v.dataset.userPaused!=='1')v.play().catch(()=>{});
   }else{
    v.pause();
   }
  });
 },{threshold:0.2}):null;

 vids.forEach(({id,prog})=>{
  const vid=$(id);if(!vid)return;
  const bar=$(prog);
  vid.addEventListener('play',()=>syncIcons(vid));
  vid.addEventListener('pause',()=>syncIcons(vid));
  vid.addEventListener('volumechange',()=>syncIcons(vid));
  vid.addEventListener('timeupdate',()=>{
   if(bar&&vid.duration>0){
    bar.style.width=((vid.currentTime/vid.duration)*100).toFixed(2)+'%';
   }
  });
  vid.addEventListener('click',()=>{
   const willPause=!vid.paused;
   vid.dataset.userPaused=willPause?'1':'0';
   togglePlay(vid);
  });
  document.querySelectorAll(`[data-vc-play="${id}"]`).forEach(btn=>{
   btn.addEventListener('click',e=>{
    e.stopPropagation();
    vid.dataset.userPaused=!vid.paused?'1':'0';
    togglePlay(vid);
   });
  });
  document.querySelectorAll(`[data-vc-mute="${id}"]`).forEach(btn=>{
   btn.addEventListener('click',e=>{e.stopPropagation();toggleMute(vid)});
  });
  document.querySelectorAll(`[data-vc-fs="${id}"]`).forEach(btn=>{
   btn.addEventListener('click',e=>{
    e.stopPropagation();
    if(vid.requestFullscreen)vid.requestFullscreen().catch(()=>{});
    else if(vid.webkitEnterFullscreen)vid.webkitEnterFullscreen();
   });
  });
  syncIcons(vid);
  if(io)io.observe(vid);
  vid.play().catch(()=>{});
 });

 // Smooth scroll-linked fluid cinema scale/depth on the hero video stage
 const para=$('dl-cinema-parallax');
 if(para&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  let raf=0;
  const onScroll=()=>{
   if(raf)return;
   raf=requestAnimationFrame(()=>{
    raf=0;
    const p=clamp(window.scrollY/680,0,1);
    const sc=(1-p*0.042).toFixed(4);
    const ty=(p*14).toFixed(1);
    para.style.transform=`translate3d(0,${ty}px,0) scale(${sc})`;
   });
  };
  window.addEventListener('scroll',onScroll,{passive:true});
 }

 // Wire Mobile PWA CTA to same install prompt
 $('mob-pwa-btn')?.addEventListener('click',()=>$('pwa-install-btn')?.click());
}

function boot(){
 initTheme();
 initPlatformCards();
 initVisualEffects();
 initShowcaseVideos();
 initDemoAndCompare().catch(err=>console.error('Demo load error:',err));
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
else boot();
})();
