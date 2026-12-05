/* Totone v11.0.0 - Multi-Panel Split Workspace & Lightroom-Style Pop-Out Presets Studio
   1. Open multiple tool panels side-by-side in #multi-dock OR float/drag them anywhere over the canvas
      - Zero DOM ID duplication: moves real .pn panels cleanly into slim docked columns & restores them on close
      - Supports 2-3+ panels open simultaneously (e.g. Presets + Grade + Layers, or Masking + Grade)
   2. Dedicated Pop-Out Presets Browser (Recommended | All | Yours):
      - Clean Lightroom-style collapsible accordion groups containing EVERY preset type in Totone:
        Adaptive (Portrait, Sky, Subject, Landscape, Blur Background), Portraits (Deep/Medium/Light Skin, B&W, Edgy, Group),
        Auto+: Retro, Seasons (Spring/Summer/Autumn/Winter), Cinema & 3D LUT Grades, Tone & Gradient Maps,
        Film & Polaroid Stocks, and Creative FX Looks - all wired live with Amount slider & Save Custom Preset (+) */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const notify=(m,ms=1500)=>{if(typeof showToast==='function')showToast(m,ms)};

const PANEL_CATALOG=[
 {id:'presets-browser',label:'Presets (All Looks)',special:true},
 {id:'grade',label:'Grade'},
 {id:'adjust',label:'Light'},
 {id:'layers',label:'Layers'},
 {id:'masking',label:'Masking'},
 {id:'colour',label:'Palette'},
 {id:'film',label:'Film & Polaroid'},
 {id:'filters',label:'Filters & Fisheye'},
 {id:'crop',label:'Crop'},
 {id:'glints',label:'Overlays'},
 {id:'borders',label:'Borders'},
 {id:'design',label:'Design Studio'},
 {id:'mosaic',label:'Photo Mosaic'},
 {id:'boards',label:'Mood Boards'},
 {id:'text',label:'Typography'},
 {id:'video',label:'Video Frames'},
 {id:'ai',label:'AI Studio'}
];

/* =====================================================================
   PART 1: LIGHTROOM-STYLE PRESETS REGISTRY (EVERY PRESET TYPE IN TOTONE)
   ===================================================================== */
const PRESET_GROUPS=[
 {id:'ad-portrait',title:'Adaptive: Portrait',items:[
  {name:'Enhance Portrait',rec:true,lr:{exp:0.12,con:10,hi:-12,sh:18,wh:8,bl:-6,tex:-8,cla:8,vib:14,sat:2,temp:6,tint:2}},
  {name:'Glamour Glow',lr:{exp:0.18,con:-8,hi:-18,sh:26,wh:12,bl:4,tex:-22,cla:-14,vib:10,temp:8,tint:4},adj:{gl:26}},
  {name:'Gritty Portrait',lr:{exp:-0.06,con:28,hi:-20,sh:16,wh:14,bl:-18,tex:26,cla:34,deh:12,sat:-16,vib:6},adj:{ag:18,av:24}},
  {name:'Clean Studio',lr:{exp:0.10,con:12,hi:-8,sh:14,wh:10,bl:-8,tex:6,cla:10,vib:8,temp:2}},
  {name:'Warm Skin Pop',lr:{exp:0.08,con:8,hi:-10,sh:18,temp:14,tint:4,vib:16,cla:6}},
  {name:'Soft Matte Skin',lr:{exp:0.06,con:-12,hi:-16,sh:24,bl:18,tex:-14,cla:-8,sat:-8,temp:6}}
 ]},
 {id:'ad-sky',title:'Adaptive: Sky',items:[
  {name:'Blue Drama',rec:true,lr:{exp:-0.10,con:18,hi:-36,wh:12,bl:-12,deh:28,cla:16,temp:-14,vib:24,sat:6}},
  {name:'Vibrant Sunset',rec:true,lr:{exp:-0.05,con:14,hi:-28,sh:14,deh:16,temp:28,tint:14,vib:30,sat:10}},
  {name:'Storm Clouds',lr:{exp:-0.25,con:30,hi:-42,sh:-8,bl:-22,deh:38,cla:28,temp:-16,sat:-18}},
  {name:'Golden Sky',lr:{exp:0.04,con:10,hi:-22,sh:16,deh:12,temp:32,tint:6,vib:20}},
  {name:'Neon Dusk',lr:{exp:-0.14,con:22,hi:-20,sh:10,deh:20,temp:-22,tint:26,vib:32}},
  {name:'Reset Sky',reset:true}
 ]},
 {id:'ad-subject',title:'Adaptive: Subject',items:[
  {name:'Pop Subject',rec:true,lr:{exp:0.14,con:16,hi:-8,sh:18,wh:12,bl:-8,tex:14,cla:18,vib:18}},
  {name:'Vibrant Subject',lr:{exp:0.10,con:12,hi:-10,sh:14,cla:14,vib:32,sat:10}},
  {name:'Warm Pop',lr:{exp:0.12,con:10,sh:16,temp:18,tint:4,cla:12,vib:18}},
  {name:'Cool Contrast',lr:{exp:0.02,con:22,hi:-12,bl:-14,temp:-16,cla:20,vib:12}},
  {name:'Darken & Moody',lr:{exp:-0.24,con:24,hi:-18,sh:-10,bl:-18,deh:16,cla:18},adj:{av:32}},
  {name:'Reset Subject',reset:true}
 ]},
 {id:'ad-landscape',title:'Adaptive: Landscape',items:[
  {name:'Lush Greens',rec:true,lr:{exp:0.06,con:14,hi:-18,sh:20,deh:14,cla:16,temp:4,tint:-10,vib:28,sat:6}},
  {name:'Crisp Mountains',lr:{exp:0.0,con:22,hi:-24,sh:18,wh:16,bl:-14,tex:16,cla:26,deh:24,temp:-8,vib:16}},
  {name:'Golden Meadow',lr:{exp:0.12,con:8,hi:-14,sh:22,temp:24,tint:4,vib:22,cla:10}},
  {name:'Moody Coast',lr:{exp:-0.14,con:20,hi:-22,sh:10,bl:-16,deh:22,cla:20,temp:-18,sat:-14,vib:8}},
  {name:'Deep Forest',lr:{exp:-0.12,con:18,hi:-16,sh:-8,bl:-14,deh:18,cla:18,temp:-6,tint:-14,sat:-6,vib:14}},
  {name:'Reset Landscape',reset:true}
 ]},
 {id:'ad-blur',title:'Adaptive: Blur Background',items:[
  {name:'Subtle',rec:true,blurBg:{amt:7,shape:'circle',swirl:0}},
  {name:'Strong',blurBg:{amt:18,shape:'circle',swirl:0}},
  {name:'Circle',blurBg:{amt:12,shape:'circle',swirl:0}},
  {name:'Circle Swirl',blurBg:{amt:14,shape:'circle',swirl:1}},
  {name:'Bubble',blurBg:{amt:13,shape:'bubble',swirl:0}},
  {name:'Bubble Swirl',blurBg:{amt:15,shape:'bubble',swirl:1}},
  {name:'Geometric',blurBg:{amt:12,shape:'geo',swirl:0}},
  {name:'Geometric Swirl',blurBg:{amt:14,shape:'geo',swirl:1}},
  {name:'Ring',blurBg:{amt:13,shape:'ring',swirl:0}},
  {name:'Ring Swirl',blurBg:{amt:15,shape:'ring',swirl:1}},
  {name:'Oval',blurBg:{amt:12,shape:'oval',swirl:0}},
  {name:'Oval Swirl',blurBg:{amt:14,shape:'oval',swirl:1}},
  {name:'Reset Blur',blurBg:{reset:true}}
 ]},
 {id:'pt-deep',title:'Portraits: Deep Skin',items:[
  {name:'Rich Glow',lr:{exp:0.14,con:10,hi:-14,sh:24,wh:8,bl:-4,temp:10,tint:4,vib:16,cla:6}},
  {name:'Golden Hour',rec:true,lr:{exp:0.10,con:12,hi:-16,sh:22,temp:22,tint:6,vib:18,cla:8}},
  {name:'Editorial Contrast',lr:{exp:0.06,con:22,hi:-10,sh:16,wh:14,bl:-12,cla:16,vib:10}},
  {name:'Warm Film',lr:{exp:0.08,con:6,hi:-18,sh:26,bl:14,temp:14,tint:4,sat:-4},adj:{ag:14}},
  {name:'Studio Clean',lr:{exp:0.16,con:10,hi:-8,sh:20,wh:10,bl:-6,tex:4,cla:8,vib:8}}
 ]},
 {id:'pt-med',title:'Portraits: Medium Skin',items:[
  {name:'Sunlit Warmth',lr:{exp:0.10,con:10,hi:-14,sh:18,temp:16,tint:4,vib:16,cla:6}},
  {name:'Natural Glow',lr:{exp:0.12,con:8,hi:-12,sh:16,wh:8,bl:-4,tex:-6,vib:12,temp:6}},
  {name:'Soft Editorial',lr:{exp:0.08,con:-4,hi:-16,sh:20,bl:12,temp:4,sat:-8,vib:8}},
  {name:'Cinema Warm',lr:{exp:0.02,con:16,hi:-18,sh:14,bl:-10,temp:14,tint:-4,cla:10,sat:-6}},
  {name:'Clean Matte',lr:{exp:0.10,con:-8,hi:-12,sh:18,bl:18,sat:-6,temp:4}}
 ]},
 {id:'pt-light',title:'Portraits: Light Skin',items:[
  {name:'Airy Peach',lr:{exp:0.20,con:-6,hi:-10,sh:22,wh:12,bl:8,temp:10,tint:6,sat:-6,vib:10}},
  {name:'Creamy Film',lr:{exp:0.14,con:-4,hi:-16,sh:20,bl:14,temp:12,tint:2,tex:-8,sat:-8},adj:{ag:10}},
  {name:'Crisp Studio',lr:{exp:0.10,con:14,hi:-12,sh:12,wh:10,bl:-8,tex:6,cla:10,temp:-2}},
  {name:'Soft Pastel',lr:{exp:0.22,con:-12,hi:-8,sh:24,bl:16,temp:4,tint:8,sat:-12,vib:14}},
  {name:'Cool Editorial',lr:{exp:0.06,con:12,hi:-14,sh:14,bl:-6,temp:-12,tint:2,sat:-10,cla:10}}
 ]},
 {id:'pt-bw',title:'Portraits: Black & White',items:[
  {name:'Classic Silver',rec:true,lr:{bw:true,exp:0.06,con:24,hi:-10,sh:14,wh:16,bl:-14,cla:14}},
  {name:'High Contrast Noir',lr:{bw:true,exp:-0.08,con:48,hi:8,sh:-18,wh:22,bl:-28,cla:24},adj:{av:28}},
  {name:'Soft Matte B&W',lr:{bw:true,exp:0.10,con:-6,hi:-16,sh:22,bl:24,cla:4},adj:{ag:14}},
  {name:'Tri-X 400 Grain',lr:{bw:true,exp:0.02,con:32,hi:-6,sh:12,wh:18,bl:-18,tex:12,cla:20},adj:{ag:34}},
  {name:'Dramatic Low-Key',lr:{bw:true,exp:-0.32,con:38,hi:-12,sh:-26,bl:-30,deh:18,cla:22},adj:{av:42}}
 ]},
 {id:'pt-edgy',title:'Portraits: Edgy',items:[
  {name:'Cyber Neon',rec:true,lr:{exp:-0.06,con:26,hi:-14,sh:12,bl:-16,temp:-18,tint:22,cla:22,deh:14,vib:34}},
  {name:'Acid Film',lr:{exp:0.04,con:22,hi:-10,sh:14,temp:10,tint:-22,cla:18,vib:26,sat:8},adj:{ag:20}},
  {name:'Dark Street',lr:{exp:-0.20,con:30,hi:-22,sh:8,bl:-20,deh:20,cla:26,sat:-22,temp:-8},adj:{ag:16,av:30}},
  {name:'Bleach Bypass',lr:{exp:0.02,con:38,hi:12,sh:-16,bl:-18,cla:28,sat:-44,temp:-6}},
  {name:'Gritty Flash',lr:{exp:0.18,con:32,hi:16,sh:-12,wh:20,bl:-20,tex:22,cla:24,sat:-12},adj:{ag:22,av:34}},
  {name:'Cross-Process',lr:{exp:0.06,con:24,hi:-8,sh:16,temp:16,tint:-18,vib:28,sat:12}}
 ]},
 {id:'pt-group',title:'Portraits: Group',items:[
  {name:'Balanced Natural',lr:{exp:0.10,con:8,hi:-14,sh:20,wh:8,bl:-4,temp:6,tint:2,vib:12,cla:6}},
  {name:'Warm Candid',lr:{exp:0.12,con:6,hi:-16,sh:22,bl:8,temp:14,tint:4,vib:14}},
  {name:'Crisp Event',lr:{exp:0.14,con:14,hi:-12,sh:18,wh:12,bl:-6,tex:8,cla:12,vib:10}},
  {name:'Golden Sunset Group',lr:{exp:0.08,con:10,hi:-18,sh:22,temp:24,tint:6,vib:18}},
  {name:'Clean Daylight',lr:{exp:0.12,con:10,hi:-10,sh:16,temp:4,cla:8,vib:10}}
 ]},
 {id:'auto-retro',title:'Auto+: Retro',items:[
  {name:'70s Warm Fade',rec:true,lr:{exp:0.08,con:-10,hi:-18,sh:22,bl:24,temp:24,tint:6,sat:-14,vib:8},adj:{ag:22,av:20}},
  {name:'80s VHS Pop',lr:{exp:0.04,con:18,hi:-8,sh:12,bl:14,temp:-8,tint:16,vib:28,sat:10},adj:{ag:26,gl:16}},
  {name:'90s Disposable',lr:{exp:0.10,con:14,hi:-12,sh:16,bl:16,temp:10,tint:-12,vib:16},adj:{ag:28,av:24}},
  {name:'Polaroid Cream',lr:{exp:0.12,con:-8,hi:-20,sh:24,bl:22,temp:16,tint:4,sat:-16},adj:{ag:16,av:16}},
  {name:'Kodachrome Classic',lr:{exp:0.04,con:22,hi:-14,sh:10,bl:-12,temp:14,tint:4,cla:14,vib:22,sat:6},adj:{ag:12}},
  {name:'Cinestill 800T',lr:{exp:-0.06,con:18,hi:-10,sh:16,bl:-8,temp:-18,tint:10,cla:12,vib:18},adj:{gl:22,ag:18}},
  {name:'Y2K Cyber Chrome',lr:{exp:0.10,con:26,hi:14,sh:10,wh:18,bl:-14,temp:-16,tint:6,cla:24,sat:-12}}
 ]},
 {id:'sea-spring',title:'Seasons: Spring',items:[
  {name:'Fresh Blossom',lr:{exp:0.16,con:4,hi:-10,sh:20,wh:10,temp:6,tint:10,vib:20,sat:4}},
  {name:'Morning Dew',lr:{exp:0.14,con:6,hi:-12,sh:18,temp:-6,tint:-4,cla:8,vib:16}},
  {name:'Soft Pastel Green',lr:{exp:0.18,con:-8,hi:-14,sh:22,bl:12,temp:2,tint:-10,sat:-8,vib:16}},
  {name:'Airy Sunlight',lr:{exp:0.24,con:-6,hi:-12,sh:26,wh:14,bl:10,temp:14,vib:12}},
  {name:'Warm Botanical',lr:{exp:0.06,con:12,hi:-16,sh:16,temp:12,tint:-12,cla:12,vib:20}}
 ]},
 {id:'sea-summer',title:'Seasons: Summer',items:[
  {name:'Sun-Kissed Gold',rec:true,lr:{exp:0.14,con:12,hi:-16,sh:18,wh:12,temp:24,tint:4,vib:22,cla:10}},
  {name:'Coastal Teal',lr:{exp:0.10,con:14,hi:-18,sh:16,temp:-10,tint:-8,deh:12,vib:26,sat:6}},
  {name:'High-Noon Vivid',lr:{exp:0.04,con:18,hi:-26,sh:22,deh:16,cla:16,vib:28,sat:8}},
  {name:'Poolside Aqua',lr:{exp:0.16,con:8,hi:-12,sh:20,temp:-14,tint:-4,vib:24}},
  {name:'Sunset Amber',lr:{exp:0.06,con:14,hi:-20,sh:16,temp:30,tint:10,vib:24,cla:8}}
 ]},
 {id:'sea-autumn',title:'Seasons: Autumn',items:[
  {name:'Burnt Maple',rec:true,lr:{exp:0.02,con:16,hi:-18,sh:14,bl:-10,temp:26,tint:8,cla:14,vib:20,sat:4}},
  {name:'Cozy Amber',lr:{exp:0.06,con:8,hi:-16,sh:18,bl:10,temp:24,tint:4,sat:-6,vib:14}},
  {name:'Moody Harvest',lr:{exp:-0.12,con:20,hi:-22,sh:10,bl:-14,deh:16,temp:16,tint:2,sat:-14,cla:16}},
  {name:'Rust & Olive',lr:{exp:-0.04,con:14,hi:-16,sh:14,temp:18,tint:-8,sat:-10,vib:16}},
  {name:'Crisp October',lr:{exp:0.08,con:16,hi:-14,sh:16,temp:14,cla:16,deh:10,vib:18}}
 ]},
 {id:'sea-winter',title:'Seasons: Winter',items:[
  {name:'Crisp Frost',lr:{exp:0.14,con:14,hi:-12,sh:16,wh:16,bl:-8,temp:-18,tint:2,cla:14,vib:10}},
  {name:'Nordic Blue',lr:{exp:-0.06,con:18,hi:-18,sh:12,bl:-12,temp:-26,tint:4,deh:14,sat:-12,cla:14}},
  {name:'Snowy High-Key',lr:{exp:0.28,con:-4,hi:-8,sh:24,wh:22,bl:10,temp:-12,sat:-14}},
  {name:'Cozy Cabin',lr:{exp:-0.04,con:12,hi:-16,sh:16,bl:6,temp:20,tint:4,sat:-6},adj:{av:20}},
  {name:'Steel Twilight',lr:{exp:-0.18,con:24,hi:-20,sh:10,bl:-18,temp:-22,tint:8,deh:20,cla:18,sat:-16}}
 ]}
];

const CUSTOM_KEY='totone_user_presets_v1';
let userPresets=[];
try{userPresets=JSON.parse(localStorage.getItem(CUSTOM_KEY)||'[]')||[]}catch{userPresets=[]}
function saveUserPresets(){try{localStorage.setItem(CUSTOM_KEY,JSON.stringify(userPresets))}catch{}}

let lastAppliedItem=null;
let presetStrength=100;
let pbTab='all'; // 'recommended' | 'all' | 'yours'
let pbOpenGroups=new Set(['ad-portrait','ad-blur','cinema-grades']);
let blurBgSnap=null;
let liveHoverEnabled=true;
let hoverSnap=null;
let hoverTimer=0;
let hoverActiveKey='';
let thumbSrcCanvas=null;
let thumbSrcSig='';
let thumbQueueRAF=0;

const LR_SLIDERS=['lr-temp','lr-tint','lr-exp','lr-con','lr-hi','lr-sh','lr-wh','lr-bl','lr-tex','lr-cla','lr-deh','lr-vib','lr-sat'];
const ADJ_SLIDERS=['ab','ac','as','ah','at','av','ag','gl'];

function setSliderVal(id,val){
 const el=$(id);if(!el)return;
 if(el.type==='checkbox')el.checked=!!val;
 else el.value=String(val);
 el.dispatchEvent(new Event('input',{bubbles:true}));
}

function resetLightroomAndAdj(){
 LR_SLIDERS.forEach(id=>setSliderVal(id,0));
 if($('lr-bw')?.classList.contains('on'))$('lr-bw').click();
 ADJ_SLIDERS.forEach(id=>setSliderVal(id,0));
 if($('gradient-enabled')?.checked){$('gradient-enabled').checked=false;$('gradient-enabled').dispatchEvent(new Event('change',{bubbles:true}))}
 if(typeof film!=='undefined'&&film?.setZone){
  ['shadows','midtones','highlights'].forEach(zn=>film.setZone(zn,{hue:0,sat:0,lum:0},false));
  film.setGradeProp?.('mix',100,false);
  film.setGradeProp?.('balance',0,true);
 }
}

function captureWorkspaceSnap(){
 const sliders={};
 [...LR_SLIDERS,...ADJ_SLIDERS,'str','gp-intensity'].forEach(id=>{
  const el=$(id);if(el)sliders[id]=el.value;
 });
 const g=typeof film!=='undefined'&&film?.getGrade?film.getGrade():null;
 return {
  sliders,
  bw:!!$('lr-bw')?.classList.contains('on'),
  gradOn:!!$('gradient-enabled')?.checked,
  gradingOn:!!$('grading-on')?.checked,
  stops:typeof stops!=='undefined'&&Array.isArray(stops)?[...stops]:null,
  stopPos:typeof stopPos!=='undefined'&&Array.isArray(stopPos)?[...stopPos]:null,
  curIdx:typeof cur!=='undefined'?cur:undefined,
  gradeZones:g?.zones?{
   shadows:{...(g.zones.shadows||{hue:0,sat:0,lum:0})},
   midtones:{...(g.zones.midtones||{hue:0,sat:0,lum:0})},
   highlights:{...(g.zones.highlights||{hue:0,sat:0,lum:0})}
  }:null,
  gradeMix:g?.mix??100,
  gradeBal:g?.balance??0
 };
}

function restoreWorkspaceSnap(snap){
 if(!snap)return;
 Object.entries(snap.sliders).forEach(([id,val])=>setSliderVal(id,val));
 const bwBtn=$('lr-bw');
 if(bwBtn&&bwBtn.classList.contains('on')!==snap.bw)bwBtn.click();
 if($('gradient-enabled')){
  $('gradient-enabled').checked=snap.gradOn;
  $('gradient-enabled').dispatchEvent(new Event('change',{bubbles:true}));
 }
 if(snap.stops&&typeof setStops==='function'){
  if(snap.curIdx!==undefined&&typeof cur!=='undefined')cur=snap.curIdx;
  setStops(snap.stops,snap.stopPos);
 }
 if($('grading-on')){
  $('grading-on').checked=snap.gradingOn;
  $('grading-on').dispatchEvent(new Event('change',{bubbles:true}));
 }
 if(snap.gradeZones&&typeof film!=='undefined'&&film?.setZone){
  ['shadows','midtones','highlights'].forEach(zn=>film.setZone(zn,snap.gradeZones[zn],false));
  film.setGradeProp?.('mix',snap.gradeMix,false);
  film.setGradeProp?.('balance',snap.gradeBal,true);
 }
 if(typeof draw==='function')draw();
}

/* ---------- Live Blur Preview Overlay (zero base mutation during hover) ---------- */
function clearBlurHoverOverlay(){
 const ov=$('pb-blur-hover-ov');if(ov)ov.remove();
}
function showBlurHoverOverlay(cfg){
 clearBlurHoverOverlay();
 if(!base||!c||cfg.reset)return;
 const stageEl=$('stage');if(!stageEl)return;
 const cr=c.getBoundingClientRect(),sr=stageEl.getBoundingClientRect();
 if(!cr.width||!cr.height)return;
 const ov=document.createElement('canvas');
 ov.id='pb-blur-hover-ov';
 const pw=Math.min(480,Math.max(120,Math.round(cr.width)));
 const ph=Math.max(80,Math.round(pw*(cr.height/cr.width)));
 ov.width=pw;ov.height=ph;
 ov.style.cssText=`display:block!important;position:absolute;pointer-events:none;z-index:8;left:${cr.left-sr.left+stageEl.scrollLeft}px;top:${cr.top-sr.top+stageEl.scrollTop}px;width:${cr.width}px;height:${cr.height}px;margin:0;max-width:none;max-height:none;border:0;border-radius:1px;`;
 const og=ov.getContext('2d',{willReadFrequently:true});
 const sc=presetStrength/100;
 const blurPx=Math.max(1,Math.round((cfg.amt||10)*sc*(pw/Math.max(1,W))));
 og.drawImage(c,0,0,pw,ph);
 const sd=og.getImageData(0,0,pw,ph).data;
 const blurCv=bc(pw,ph),bg=blurCv.getContext('2d',{willReadFrequently:true});
 bg.filter=`blur(${Math.max(1,blurPx)}px)`;
 if(cfg.swirl){bg.save();bg.translate(pw/2,ph/2);bg.rotate(0.03*sc);bg.scale(1.04,1.04);bg.drawImage(c,-pw/2,-ph/2,pw,ph);bg.restore()}
 else bg.drawImage(c,0,0,pw,ph);
 const bd=bg.getImageData(0,0,pw,ph).data;
 const outImg=og.createImageData(pw,ph),out=outImg.data;
 const cx=pw/2,cy=ph/2,rx=pw*(cfg.shape==='oval'?0.28:0.34),ry=ph*(cfg.shape==='oval'?0.42:0.38);
 for(let y=0;y<ph;y++){
  const dy=(y-cy)/ry,dy2=dy*dy;
  for(let x=0;x<pw;x++){
   const dx=(x-cx)/rx;
   let d=Math.sqrt(dx*dx+dy2);
   if(cfg.shape==='geo')d=Math.max(Math.abs(dx),Math.abs(dy))*1.15;
   else if(cfg.shape==='ring')d=Math.abs(d-0.55)*1.8;
   const t=Math.max(0,Math.min(1,(d-0.45)/0.75));
   const m=t*t*(3-2*t);
   const i=(y*pw+x)*4;
   out[i]=sd[i]+(bd[i]-sd[i])*m;
   out[i+1]=sd[i+1]+(bd[i+1]-sd[i+1])*m;
   out[i+2]=sd[i+2]+(bd[i+2]-sd[i+2])*m;
   out[i+3]=255;
  }
 }
 og.putImageData(outImg,0,0);
 stageEl.appendChild(ov);
}

/* ---------- Live Mini Thumbnail Renderer (uses actual open photo!) ---------- */
function getThumbSourceCanvas(){
 if(!base||!W||!H)return null;
 // Lightweight signature based on size + sampled pixels so thumbnail updates whenever a new photo opens
 const bd=base.data;
 const mid=((Math.floor(H/2)*W+Math.floor(W/2))*4);
 const sig=`${W}x${H}:${bd[0]},${bd[1]},${bd[2]}:${bd[mid]||0},${bd[mid+1]||0},${bd[mid+2]||0}`;
 if(thumbSrcCanvas&&thumbSrcSig===sig)return thumbSrcCanvas;
 const tw=48,th=32;
 const tmp=bc(W,H);
 tmp.getContext('2d').putImageData(base,0,0);
 const dst=bc(tw,th),dg=dst.getContext('2d',{willReadFrequently:true});
 const scale=Math.max(tw/W,th/H),dw=W*scale,dh=H*scale;
 dg.drawImage(tmp,(tw-dw)/2,(th-dh)/2,dw,dh);
 thumbSrcCanvas=dst;
 thumbSrcSig=sig;
 return dst;
}

function parseHexColors(str){
 if(!str)return [];
 return [...str.matchAll(/#([0-9a-f]{3,6})\b/gi)].map(m=>{
  let h=m[1];
  if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
  return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];
 });
}

function renderPresetMiniThumb(cv,item){
 const src=getThumbSourceCanvas();
 const tw=cv.width,th=cv.height;
 const g=cv.getContext('2d',{willReadFrequently:true});
 if(!src){
  // Fallback sleek gradient swatch when no photo is open yet
  const grd=g.createLinearGradient(0,0,tw,th);
  const cols=parseHexColors(item.sw||'');
  if(cols.length>=2){
   cols.forEach((rgb,i)=>grd.addColorStop(i/(cols.length-1),`rgb(${rgb[0]},${rgb[1]},${rgb[2]})`));
  }else if(item.lr?.bw){
   grd.addColorStop(0,'#111');grd.addColorStop(0.5,'#777');grd.addColorStop(1,'#eee');
  }else{
   const t=item.lr?.temp||0,v=item.lr?.vib||0;
   grd.addColorStop(0,t>6?'#5b3216':t<-6?'#16325b':'#252730');
   grd.addColorStop(1,t>6?'#e8a85c':t<-6?'#60a5fa':v>12?'#6366f1':'#525260');
  }
  g.fillStyle=grd;g.fillRect(0,0,tw,th);
  return;
 }
 g.drawImage(src,0,0,tw,th);
 if(item.reset)return;

 // Adaptive Blur Background mini thumbnail preview
 if(item.blurBg&&!item.blurBg.reset){
  const sd=g.getImageData(0,0,tw,th).data;
  const bcv=bc(tw,th),bg=bcv.getContext('2d',{willReadFrequently:true});
  bg.filter=`blur(${Math.max(1.5,(item.blurBg.amt||10)*0.22)}px)`;
  if(item.blurBg.swirl){bg.save();bg.translate(tw/2,th/2);bg.rotate(0.08);bg.scale(1.08,1.08);bg.drawImage(src,-tw/2,-th/2,tw,th);bg.restore()}
  else bg.drawImage(src,0,0,tw,th);
  const bd=bg.getImageData(0,0,tw,th).data;
  const img=g.createImageData(tw,th),out=img.data;
  const cx=tw/2,cy=th/2,rx=tw*(item.blurBg.shape==='oval'?0.28:0.34),ry=th*(item.blurBg.shape==='oval'?0.42:0.38);
  for(let y=0;y<th;y++){
   const dy=(y-cy)/ry,dy2=dy*dy;
   for(let x=0;x<tw;x++){
    const dx=(x-cx)/rx;
    let d=Math.sqrt(dx*dx+dy2);
    if(item.blurBg.shape==='geo')d=Math.max(Math.abs(dx),Math.abs(dy))*1.15;
    else if(item.blurBg.shape==='ring')d=Math.abs(d-0.55)*1.8;
    const t=Math.max(0,Math.min(1,(d-0.38)/0.65)),m=t*t*(3-2*t);
    const i=(y*tw+x)*4;
    out[i]=sd[i]+(bd[i]-sd[i])*m;out[i+1]=sd[i+1]+(bd[i+1]-sd[i+1])*m;out[i+2]=sd[i+2]+(bd[i+2]-sd[i+2])*m;out[i+3]=255;
   }
  }
  g.putImageData(img,0,0);
  return;
 }

 const img=g.getImageData(0,0,tw,th),d=img.data;
 // Gradient Map / Swatch-based Cinema & Film look thumbnail
 const swCols=parseHexColors(item.sw||'');
 if((item.toneIdx!==undefined||item.gmProIdx!==undefined)&&swCols.length>=2){
  const mix=item.toneIdx!==undefined?0.85:0.78;
  for(let i=0;i<d.length;i+=4){
   const lum=(d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114)/255;
   const f=lum*(swCols.length-1),idx=Math.min(swCols.length-2,Math.floor(f)),t=f-idx;
   const c0=swCols[idx],c1=swCols[idx+1];
   d[i]=d[i]*(1-mix)+(c0[0]+(c1[0]-c0[0])*t)*mix;
   d[i+1]=d[i+1]*(1-mix)+(c0[1]+(c1[1]-c0[1])*t)*mix;
   d[i+2]=d[i+2]*(1-mix)+(c0[2]+(c1[2]-c0[2])*t)*mix;
  }
  g.putImageData(img,0,0);
  return;
 }
 if((item.gradeId||item.polId)&&swCols.length>=2){
  const mix=item.polId?0.42:0.48;
  for(let i=0;i<d.length;i+=4){
   const lum=(d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114)/255;
   const f=lum*(swCols.length-1),idx=Math.min(swCols.length-2,Math.floor(f)),t=f-idx;
   const c0=swCols[idx],c1=swCols[idx+1];
   d[i]=Math.min(255,Math.max(0,d[i]*(1-mix)+(c0[0]+(c1[0]-c0[0])*t)*mix*1.12));
   d[i+1]=Math.min(255,Math.max(0,d[i+1]*(1-mix)+(c0[1]+(c1[1]-c0[1])*t)*mix*1.12));
   d[i+2]=Math.min(255,Math.max(0,d[i+2]*(1-mix)+(c0[2]+(c1[2]-c0[2])*t)*mix*1.12));
  }
  g.putImageData(img,0,0);
  return;
 }

 // Fast Lightroom Develop + Light + Custom Sliders mini preview
 const lr=item.lr||(item.customSliders?{
  exp:+item.customSliders['lr-exp']||0,con:+item.customSliders['lr-con']||0,
  hi:+item.customSliders['lr-hi']||0,sh:+item.customSliders['lr-sh']||0,
  wh:+item.customSliders['lr-wh']||0,bl:+item.customSliders['lr-bl']||0,
  temp:+item.customSliders['lr-temp']||0,tint:+item.customSliders['lr-tint']||0,
  vib:+item.customSliders['lr-vib']||0,sat:+item.customSliders['lr-sat']||0,
  deh:+item.customSliders['lr-deh']||0,cla:+item.customSliders['lr-cla']||0
 }:{});
 const expMul=Math.pow(2,(lr.exp||0)*0.85);
 const conMul=1+((lr.con||0)+(lr.cla||0)*0.35+(lr.deh||0)*0.3)/115;
 const satMul=lr.bw?0:Math.max(0,1+((lr.sat||0)+(lr.vib||0)*0.65)/100);
 const tempR=(lr.temp||0)*0.55,tempB=-(lr.temp||0)*0.55,tintG=-(lr.tint||0)*0.45;
 const lift=(lr.bl||0)*0.45+(lr.sh||0)*0.22;
 const hiAdj=(lr.hi||0)*0.25+(lr.wh||0)*0.32;
 const vig=(item.adj?.av||0)/100;
 for(let y=0;y<th;y++){
  const ny=(y/th-0.5)*2;
  for(let x=0;x<tw;x++){
   const nx=(x/tw-0.5)*2;
   const i=(y*tw+x)*4;
   let r=d[i]*expMul+tempR,gr=d[i+1]*expMul+tintG,b=d[i+2]*expMul+tempB;
   const lum=(r*0.299+gr*0.587+b*0.114)/255;
   const toneShift=lift*(1-lum)+hiAdj*lum;
   r=(r+toneShift-128)*conMul+128;
   gr=(gr+toneShift-128)*conMul+128;
   b=(b+toneShift-128)*conMul+128;
   const gl=r*0.299+gr*0.587+b*0.114;
   r=gl+(r-gl)*satMul;gr=gl+(gr-gl)*satMul;b=gl+(b-gl)*satMul;
   if(vig>0){const vm=1-vig*0.55*(nx*nx+ny*ny);r*=vm;gr*=vm;b*=vm}
   d[i]=Math.max(0,Math.min(255,r));
   d[i+1]=Math.max(0,Math.min(255,gr));
   d[i+2]=Math.max(0,Math.min(255,b));
  }
 }
 g.putImageData(img,0,0);
}

function hydrateVisibleThumbs(container,lookup){
 if(thumbQueueRAF)cancelAnimationFrame(thumbQueueRAF);
 const canvases=[...container.querySelectorAll('canvas.lr-pb-thumb')].filter(cv=>!cv.closest('[hidden]'));
 if(!canvases.length)return;
 let idx=0;
 const step=()=>{
  const end=Math.min(canvases.length,idx+12);
  for(;idx<end;idx++){
   const cv=canvases[idx];
   const it=lookup.get(cv.dataset.tk);
   if(it)renderPresetMiniThumb(cv,it);
  }
  if(idx<canvases.length)thumbQueueRAF=requestAnimationFrame(step);
  else thumbQueueRAF=0;
 };
 thumbQueueRAF=requestAnimationFrame(step);
}

function applyAdaptiveBlurBg(cfg){
 if(!base){notify('Open a photo first');return}
 if(cfg.reset){
  if(blurBgSnap&&blurBgSnap.w===W&&blurBgSnap.h===H){
   base.data.set(blurBgSnap.data);outIm=null;fcache=null;cdirty=true;draw();
  }
  blurBgSnap=null;
  notify('Reset background blur');
  return;
 }
 if(!blurBgSnap||blurBgSnap.w!==W||blurBgSnap.h!==H){
  if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('base'));
  blurBgSnap={w:W,h:H,data:new Uint8ClampedArray(base.data)};
 }
 const sc=presetStrength/100;
 const blurPx=Math.max(1,Math.round((cfg.amt||10)*sc));
 const srcCv=bc(W,H);srcCv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(blurBgSnap.data),W,H),0,0);
 const blurCv=bc(W,H),bg=blurCv.getContext('2d',{willReadFrequently:true});
 bg.filter=`blur(${blurPx}px)`;
 if(cfg.swirl){
  // Subtle optical swirl bokeh effect on blurred background layer
  bg.save();bg.translate(W/2,H/2);bg.rotate(0.025*sc);bg.scale(1.03,1.03);bg.drawImage(srcCv,-W/2,-H/2);bg.restore();
 }else{
  bg.drawImage(srcCv,0,0);
 }
 const bd=bg.getImageData(0,0,W,H).data,sd=blurBgSnap.data,out=base.data;
 const cx=W/2,cy=H/2,rx=W*(cfg.shape==='oval'?0.28:0.34),ry=H*(cfg.shape==='oval'?0.42:0.38);
 for(let y=0;y<H;y++){
  const dy=(y-cy)/ry,dy2=dy*dy;
  for(let x=0;x<W;x++){
   const dx=(x-cx)/rx;
   let d=Math.sqrt(dx*dx+dy2);
   if(cfg.shape==='geo')d=Math.max(Math.abs(dx),Math.abs(dy))*1.15;
   else if(cfg.shape==='ring')d=Math.abs(d-0.55)*1.8;
   const t=Math.max(0,Math.min(1,(d-0.45)/0.75));
   const m=t*t*(3-2*t);
   const i=(y*W+x)*4;
   out[i]=sd[i]+(bd[i]-sd[i])*m;
   out[i+1]=sd[i+1]+(bd[i+1]-sd[i+1])*m;
   out[i+2]=sd[i+2]+(bd[i+2]-sd[i+2])*m;
  }
 }
 outIm=null;fcache=null;cdirty=true;draw();
 notify(`Applied Adaptive Blur (${blurPx}px)`);
}

function setPreviewStatus(name){
 const bar=$('lr-pb-preview-bar');
 if(!bar)return;
 if(name){
  bar.hidden=false;
  bar.innerHTML=`<span class="lr-pb-dot"></span><span>Live preview: <strong>${esc(name)}</strong></span>`;
 }else{
  bar.hidden=true;
 }
}

function applyPresetObject(item,silent=false){
 if(!base){if(!silent)notify('Open a photo first');return}
 if(!silent){
  clearBlurHoverOverlay();
  hoverSnap=null;hoverActiveKey='';setPreviewStatus('');
  lastAppliedItem=item;
 }
 if(item.reset){
  resetLightroomAndAdj();
  if(!silent&&blurBgSnap)applyAdaptiveBlurBg({reset:true});
  if(!silent)notify('Reset look');
  return;
 }
 if(item.blurBg){
  if(silent){showBlurHoverOverlay(item.blurBg);return}
  applyAdaptiveBlurBg(item.blurBg);return;
 }
 clearBlurHoverOverlay();
 if(item.gradeId){
  const allCat=document.querySelector('#gp-cats [data-gc="all"]');
  if(allCat&&!allCat.classList.contains('on'))allCat.click();
  const btn=document.querySelector(`#lr-recipes [data-gpid="${item.gradeId}"]`);
  if(btn){
   if($('gp-intensity')){$('gp-intensity').value=String(Math.min(150,Math.max(10,presetStrength)))}
   btn.click();
   if(!silent)notify(`Applied ${item.name}`);
   return;
  }
 }
 if(item.gmProIdx!==undefined){
  const cards=document.querySelectorAll('#gm-pro-presets .gm-pre-card');
  const btn=cards[item.gmProIdx];
  if(btn){btn.click();if(!silent)notify(`Applied Gradient: ${item.name}`);return}
 }
 if(item.toneIdx!==undefined&&typeof P!=='undefined'&&P[item.toneIdx]){
  const tp=P[item.toneIdx];
  if(typeof setStops==='function'){
   if(typeof cur!=='undefined')cur=item.toneIdx;
   if($('str'))$('str').value=String(Math.min(100,presetStrength));
   if($('gradient-enabled')){$('gradient-enabled').checked=true}
   if(typeof setMapSettings==='function'&&tp.map)setMapSettings(tp.map);
   setStops(tp.s,tp.pos);
   if(typeof showP==='function')showP($('q')?.value?.toLowerCase()||'');
   if(!silent)notify(`Applied Tone: ${tp.n}`);
  }
  return;
 }
 if(item.polId){
  if(silent)return;
  const btn=document.querySelector(`#pol-stock-grid [data-ps="${item.polId}"]`);
  if(btn){btn.click();notify(`Applied Film: ${item.name}`);return}
 }
 if(item.fxId){
  if(silent)return;
  document.querySelector('#cat-tabs [data-cat="fx"]')?.click();
  document.querySelector('.tabs [data-t="filters"]')?.click();
  const btn=document.querySelector(`#psfx-grid [data-fx="${item.fxId}"]`);
  if(btn)btn.click();
  notify(`Previewing FX: ${item.name}`);
  return;
 }
 if(item.customSliders){
  Object.entries(item.customSliders).forEach(([id,val])=>setSliderVal(id,val));
  if(item.gradientEnabled!==undefined&&$('gradient-enabled')){
   $('gradient-enabled').checked=!!item.gradientEnabled;
   if(item.stops&&typeof setStops==='function')setStops(item.stops,item.stopPos||null);
  }
  if(typeof draw==='function')draw();
  if(!silent)notify(`Applied "${item.name}"`);
  return;
 }

 // Apply Lightroom Develop + Light sliders scaled cleanly by Amount (0..150%)!
 const sc=presetStrength/100;
 resetLightroomAndAdj();
 const lr=item.lr||{};
 if(lr.bw&&$('lr-bw')&&!$('lr-bw').classList.contains('on'))$('lr-bw').click();
 const map={temp:'lr-temp',tint:'lr-tint',exp:'lr-exp',con:'lr-con',hi:'lr-hi',sh:'lr-sh',wh:'lr-wh',bl:'lr-bl',tex:'lr-tex',cla:'lr-cla',deh:'lr-deh',vib:'lr-vib',sat:'lr-sat'};
 Object.entries(map).forEach(([k,id])=>{
  if(lr[k]!==undefined){
   const v=k==='exp'?+(lr[k]*sc).toFixed(2):Math.round(lr[k]*sc);
   setSliderVal(id,v);
  }
 });
 const adj=item.adj||{};
 Object.entries(adj).forEach(([id,val])=>setSliderVal(id,Math.round(val*sc)));
 if(typeof draw==='function')draw();
 if(!silent)notify(`Applied ${item.name}`);
}

function scheduleHoverPreview(key,item){
 if(!liveHoverEnabled||!base||!item||item.polId||item.fxId)return;
 if(hoverActiveKey===key)return;
 clearTimeout(hoverTimer);
 hoverTimer=setTimeout(()=>{
  if(!liveHoverEnabled||!base)return;
  if(!hoverSnap)hoverSnap=captureWorkspaceSnap();
  hoverActiveKey=key;
  applyPresetObject(item,true);
  setPreviewStatus(item.name);
 },45);
}

function cancelHoverPreview(restore=true){
 clearTimeout(hoverTimer);hoverTimer=0;
 clearBlurHoverOverlay();
 setPreviewStatus('');
 if(restore&&hoverSnap){
  const s=hoverSnap;
  hoverSnap=null;hoverActiveKey='';
  restoreWorkspaceSnap(s);
 }else{
  hoverSnap=null;hoverActiveKey='';
 }
}

function saveCurrentAsUserPreset(){
 const name=prompt('Name your custom preset:','My Preset '+(userPresets.length+1));
 if(!name||!name.trim())return;
 const customSliders={};
 [...LR_SLIDERS,...ADJ_SLIDERS,'str'].forEach(id=>{const el=$(id);if(el)customSliders[id]=el.value});
 const entry={
  id:'up-'+Date.now(),
  name:name.trim().slice(0,36),
  customSliders,
  gradientEnabled:!!$('gradient-enabled')?.checked,
  stops:typeof stops!=='undefined'&&Array.isArray(stops)?[...stops]:null,
  stopPos:typeof stopPos!=='undefined'&&Array.isArray(stopPos)?[...stopPos]:null
 };
 userPresets.unshift(entry);
 saveUserPresets();
 pbTab='yours';
 renderPresetsBrowser();
 notify(`Saved preset "${entry.name}" to Yours`);
}

function getAllDynamicGroups(){
 const groups=PRESET_GROUPS.map(g=>({...g,items:g.items.slice()}));

 // Pull ALL 24 Cinema & 3D LUT Grade Presets live from #lr-recipes!
 const gpCards=[...document.querySelectorAll('#lr-recipes [data-gpid]')];
 if(gpCards.length){
  groups.push({
   id:'cinema-grades',
   title:`Cinema & Grade Looks (${gpCards.length})`,
   items:gpCards.map((el,i)=>({
    name:el.querySelector('strong')?.textContent||el.dataset.gpid,
    sub:el.querySelector('small')?.textContent||'',
    sw:el.querySelector('.gp-swatch')?.style?.background||'',
    rec:i<4,
    gradeId:el.dataset.gpid
   }))
  });
 }

 // Pull ALL Pro Gradient Map Presets live from #gm-pro-presets!
 const gmCards=[...document.querySelectorAll('#gm-pro-presets .gm-pre-card')];
 if(gmCards.length){
  groups.push({
   id:'pro-gradmaps',
   title:`Pro Gradient Maps (${gmCards.length})`,
   items:gmCards.map((el,i)=>({
    name:el.querySelector('small')?.textContent||('Gradient '+(i+1)),
    sw:el.querySelector('.gm-pre-bar')?.style?.background||'',
    rec:i<2,
    gmProIdx:i
   }))
  });
 }

 // Pull ALL Totone Tone & Gradient Map Presets live from core.js P!
 if(typeof P!=='undefined'&&Array.isArray(P)&&P.length){
  groups.push({
   id:'tone-maps',
   title:`Tone & Duotone Presets (${P.length})`,
   items:P.map((tp,idx)=>({
    name:tp.n,
    rec:idx<3,
    toneIdx:idx,
    sw:tp.s?`linear-gradient(90deg,${tp.s.join(',')})`:''
   }))
  });
 }

 // Pull ALL Polaroid & Film Stocks live from #pol-stock-grid!
 const polCards=[...document.querySelectorAll('#pol-stock-grid [data-ps]')];
 if(polCards.length){
  groups.push({
   id:'film-stocks',
   title:`Film & Polaroid Stocks (${polCards.length})`,
   items:polCards.map((el,i)=>({
    name:el.querySelector('span')?.textContent||el.dataset.ps,
    sw:el.querySelector('i')?.style?.background||'',
    rec:i===0||i===6,
    polId:el.dataset.ps
   }))
  });
 }

 // Pull ALL Creative FX & Optical Filters dynamically from #psfx-grid!
 const fxCards=[...document.querySelectorAll('#psfx-grid [data-fx]')];
 if(fxCards.length){
  groups.push({
   id:'creative-fx',
   title:`Creative FX & Optical (${fxCards.length})`,
   items:fxCards.map((el,i)=>({
    name:el.textContent.trim()||el.dataset.fx,
    rec:el.dataset.fx==='fisheye8mm'||el.dataset.fx==='chrome'||el.dataset.fx==='crt',
    fxId:el.dataset.fx
   }))
  });
 }else{
  groups.push({
   id:'creative-fx',
   title:'Creative FX & Optical',
   items:[
    {name:'8mm Circular Fisheye',rec:true,fxId:'fisheye8mm'},
    {name:'180° Skate Dome',fxId:'fisheye180'},
    {name:'15mm Full Fisheye',fxId:'fisheye'},
    {name:'Liquid Chrome',fxId:'chrome'},
    {name:'CRT Phosphor',fxId:'crt'},
    {name:'VHS Glitch',fxId:'glitch'},
    {name:'Infrared Aerochrome',fxId:'aerochrome'},
    {name:'Thermal FLIR',fxId:'thermal'},
    {name:'Cyber Neon Edges',fxId:'neonedge'},
    {name:'Tilt-Shift Focus',fxId:'tiltshift'}
   ]
  });
 }
 return groups;
}

/* =====================================================================
   PART 2: RENDER CLEAN LIGHTROOM-STYLE PRESETS BROWSER PANEL
   ===================================================================== */
let pbContainer=null;
let pbCurrentLookup=new Map();
function buildPresetsBrowserEl(){
 if(pbContainer)return pbContainer;
 const el=document.createElement('div');
 el.id='lr-presets-browser';
 el.className='lr-pb';
 el.innerHTML=`
  <div class="lr-pb-tabs" role="tablist">
   <button type="button" data-pbt="recommended">Recommended</button>
   <button type="button" class="on" data-pbt="all">All</button>
   <button type="button" data-pbt="yours">Yours</button>
  </div>
  <div class="lr-pb-search-wrap">
   <input type="search" id="lr-pb-search" placeholder="Search all presets…" aria-label="Search all presets">
   <button type="button" id="lr-pb-hover-tog" class="on" title="Hover any preset to live-preview it on your canvas">Live</button>
   <button type="button" id="lr-pb-fold-tog" title="Expand or collapse all preset headings">Fold</button>
  </div>
  <div class="lr-pb-list" id="lr-pb-list"></div>
  <div id="lr-pb-preview-bar" class="lr-pb-preview-bar" hidden></div>
  <div class="lr-pb-foot">
   <label style="margin:0;flex:1">Amount <input type="range" id="lr-pb-amt" min="10" max="150" value="100"><output id="lr-pb-amt-v">100%</output></label>
   <button type="button" id="lr-pb-reset">Reset</button>
  </div>
 `;
 pbContainer=el;

 el.querySelector('.lr-pb-tabs').addEventListener('click',e=>{
  const b=e.target.closest('[data-pbt]');if(!b)return;
  cancelHoverPreview(true);
  pbTab=b.dataset.pbt;
  renderPresetsBrowser();
 });
 el.querySelector('#lr-pb-search').addEventListener('input',()=>{cancelHoverPreview(true);renderPresetsBrowser()});
 el.querySelector('#lr-pb-hover-tog').addEventListener('click',e=>{
  liveHoverEnabled=!liveHoverEnabled;
  e.currentTarget.classList.toggle('on',liveHoverEnabled);
  if(!liveHoverEnabled)cancelHoverPreview(true);
  notify(liveHoverEnabled?'Live hover preview ON':'Live hover preview OFF',1200);
 });
 el.querySelector('#lr-pb-fold-tog').addEventListener('click',e=>{
  const groups=getAllDynamicGroups();
  const anyOpen=pbOpenGroups.size>0;
  if(anyOpen)pbOpenGroups.clear();
  else groups.forEach(g=>pbOpenGroups.add(g.id));
  e.currentTarget.textContent=pbOpenGroups.size?'Fold':'All';
  if(pbTab!=='all'){pbTab='all'}
  renderPresetsBrowser();
 });
 el.querySelector('#lr-pb-amt').addEventListener('input',e=>{
  presetStrength=+e.target.value||100;
  const o=el.querySelector('#lr-pb-amt-v');if(o)o.textContent=presetStrength+'%';
  if(!lastAppliedItem||lastAppliedItem.reset)return;
  if(lastAppliedItem.gradeId&&$('gp-intensity')){
   $('gp-intensity').value=String(Math.min(150,Math.max(10,presetStrength)));
   $('gp-intensity').dispatchEvent(new Event('input',{bubbles:true}));
   return;
  }
  if(lastAppliedItem.toneIdx!==undefined&&$('str')){
   $('str').value=String(Math.min(100,presetStrength));
   $('str').dispatchEvent(new Event('input',{bubbles:true}));
   return;
  }
  if(!lastAppliedItem.polId&&!lastAppliedItem.fxId&&lastAppliedItem.gmProIdx===undefined){
   applyPresetObject(lastAppliedItem);
  }
 });
 el.querySelector('#lr-pb-reset').addEventListener('click',()=>{
  cancelHoverPreview(false);
  applyPresetObject({reset:true});
  el.querySelectorAll('.lr-pb-item.on').forEach(x=>x.classList.remove('on'));
 });

 const listEl=el.querySelector('#lr-pb-list');
 // Refresh mini thumbnails automatically if user opened a new photo since last render
 el.addEventListener('pointerenter',()=>{
  if(!base)return;
  const prevSig=thumbSrcSig;
  getThumbSourceCanvas();
  if(thumbSrcSig!==prevSig)hydrateVisibleThumbs(listEl,pbCurrentLookup);
 });
 listEl.addEventListener('pointerleave',()=>cancelHoverPreview(true));
 return el;
}

function wirePresetRowHover(btn,key,item){
 btn.addEventListener('pointerenter',()=>scheduleHoverPreview(key,item));
 btn.addEventListener('focus',()=>scheduleHoverPreview(key,item));
}

function renderPresetsBrowser(){
 if(!pbContainer)return;
 cancelHoverPreview(true);
 pbContainer.querySelectorAll('.lr-pb-tabs button').forEach(b=>b.classList.toggle('on',b.dataset.pbt===pbTab));
 const foldBtn=pbContainer.querySelector('#lr-pb-fold-tog');
 if(foldBtn)foldBtn.textContent=pbOpenGroups.size?'Fold':'All';
 const list=pbContainer.querySelector('#lr-pb-list');
 const q=(pbContainer.querySelector('#lr-pb-search')?.value||'').trim().toLowerCase();
 if(!list)return;
 pbCurrentLookup=new Map();

 if(pbTab==='yours'){
  if(!userPresets.length){
   list.innerHTML=`<div class="lr-pb-empty"><p class="note">No saved presets yet. Grade a photo and click <strong>+</strong> above to save it here.</p><button type="button" class="pri" id="lr-pb-save-first">+ Save Current Look</button></div>`;
   list.querySelector('#lr-pb-save-first')?.addEventListener('click',saveCurrentAsUserPreset);
   return;
  }
  const filtered=userPresets.filter(p=>!q||p.name.toLowerCase().includes(q));
  list.innerHTML=filtered.map((p,i)=>{
   const k='u'+i;pbCurrentLookup.set(k,p);
   return `<div class="lr-pb-user-row"><button type="button" class="lr-pb-item" data-up="${i}"><canvas class="lr-pb-thumb" width="48" height="32" data-tk="${k}"></canvas><span>${esc(p.name)}</span></button><button type="button" class="lr-pb-del" data-updel="${i}" title="Delete preset">x</button></div>`;
  }).join('');
  list.querySelectorAll('[data-up]').forEach(b=>{
   const idx=+b.dataset.up,item=filtered[idx];if(!item)return;
   wirePresetRowHover(b,'u'+idx,item);
   b.addEventListener('click',()=>{
    list.querySelectorAll('.lr-pb-item').forEach(x=>x.classList.toggle('on',x===b));
    applyPresetObject(item,false);
   });
  });
  list.querySelectorAll('[data-updel]').forEach(b=>b.addEventListener('click',()=>{
   const idx=userPresets.indexOf(filtered[+b.dataset.updel]);
   if(idx>=0){userPresets.splice(idx,1);saveUserPresets();renderPresetsBrowser()}
  }));
  hydrateVisibleThumbs(list,pbCurrentLookup);
  return;
 }

 const groups=getAllDynamicGroups();
 if(pbTab==='recommended'){
  const recs=[];
  groups.forEach(g=>g.items.forEach(it=>{if(it.rec&&(!q||it.name.toLowerCase().includes(q)||g.title.toLowerCase().includes(q)))recs.push({group:g.title,item:it})}));
  list.innerHTML=recs.length?recs.map((r,idx)=>{
   const k='r'+idx;pbCurrentLookup.set(k,r.item);
   return `<button type="button" class="lr-pb-item${lastAppliedItem?.name===r.item.name?' on':''}" data-reci="${idx}"><canvas class="lr-pb-thumb" width="48" height="32" data-tk="${k}"></canvas><span class="lr-pb-meta"><span>${esc(r.item.name)}</span><small>${esc(r.group)}</small></span></button>`;
  }).join(''):'<p class="note" style="padding:10px">No matching presets.</p>';
  list.querySelectorAll('[data-reci]').forEach(b=>{
   const idx=+b.dataset.reci,r=recs[idx];if(!r)return;
   wirePresetRowHover(b,'r'+idx,r.item);
   b.addEventListener('click',()=>{
    list.querySelectorAll('.lr-pb-item').forEach(x=>x.classList.toggle('on',x===b));
    applyPresetObject(r.item,false);
   });
  });
  hydrateVisibleThumbs(list,pbCurrentLookup);
  return;
 }

 // 'all' tab: Lightroom collapsible accordion groups with generous click targets & live thumbnails!
 const htmlParts=[];
 let seq=0;
 groups.forEach(g=>{
  const matched=g.items.filter(it=>!q||it.name.toLowerCase().includes(q)||g.title.toLowerCase().includes(q));
  if(!matched.length)return;
  const isOpen=q?true:pbOpenGroups.has(g.id);
  const rows=matched.map(it=>{
   const key='i'+(seq++);
   pbCurrentLookup.set(key,it);
   return `<button type="button" class="lr-pb-item${lastAppliedItem?.name===it.name?' on':''}" data-pbi="${key}"><canvas class="lr-pb-thumb" width="48" height="32" data-tk="${key}"></canvas><span>${esc(it.name)}</span></button>`;
  }).join('');
  htmlParts.push(`
   <div class="lr-pb-grp${isOpen?' open':''}" data-g="${g.id}">
    <button type="button" class="lr-pb-ghead" data-gtog="${g.id}" aria-expanded="${isOpen?'true':'false'}"><span class="lr-pb-chev-box" aria-hidden="true"><span class="lr-pb-chev"></span></span><strong>${esc(g.title)}</strong><em class="lr-pb-cnt">${matched.length}</em></button>
    <div class="lr-pb-gbody" ${isOpen?'':'hidden'}>${rows}</div>
   </div>
  `);
 });
 list.innerHTML=htmlParts.length?htmlParts.join(''):'<p class="note" style="padding:10px">No matching presets found.</p>';

 list.querySelectorAll('[data-gtog]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   cancelHoverPreview(true);
   const gid=btn.dataset.gtog;
   const grp=btn.closest('.lr-pb-grp');
   const body=grp?.querySelector('.lr-pb-gbody');
   const nowOpen=!(grp?.classList.contains('open'));
   grp?.classList.toggle('open',nowOpen);
   btn.setAttribute('aria-expanded',nowOpen?'true':'false');
   if(body)body.hidden=!nowOpen;
   if(nowOpen){
    pbOpenGroups.add(gid);
    hydrateVisibleThumbs(body,pbCurrentLookup);
   }else{
    pbOpenGroups.delete(gid);
   }
   if(foldBtn)foldBtn.textContent=pbOpenGroups.size?'Fold':'All';
  });
 });
 list.querySelectorAll('[data-pbi]').forEach(btn=>{
  const key=btn.dataset.pbi,it=pbCurrentLookup.get(key);if(!it)return;
  wirePresetRowHover(btn,key,it);
  btn.addEventListener('click',()=>{
   list.querySelectorAll('.lr-pb-item').forEach(x=>x.classList.toggle('on',x===btn));
   applyPresetObject(it,false);
  });
 });
 hydrateVisibleThumbs(list,pbCurrentLookup);
}

/* =====================================================================
   PART 3: MULTI-PANEL SPLIT DOCK & FLOATING DRAGGABLE WINDOWS MANAGER
   ===================================================================== */
const dockedMap=new Map(); // panelId -> {col, pn, origParent, origNext, floating}
let floatZ=26;

function ensureMultiDock(){
 let dock=$('multi-dock');
 if(dock)return dock;
 const mainEl=document.querySelector('main'),asideEl=document.querySelector('aside');
 if(!mainEl||!asideEl)return null;
 dock=document.createElement('div');
 dock.id='multi-dock';
 dock.setAttribute('aria-label','Popped-out side panels');
 mainEl.insertBefore(dock,asideEl);
 return dock;
}

function makeHeaderDraggable(col,head){
 head.addEventListener('pointerdown',e=>{
  if(!col.classList.contains('is-float')||e.target.closest('button'))return;
  e.preventDefault();
  col.style.zIndex=String(++floatZ);
  const r=col.getBoundingClientRect(),ox=e.clientX-r.left,oy=e.clientY-r.top;
  const move=ev=>{
   const nx=Math.max(8,Math.min(window.innerWidth-120,ev.clientX-ox));
   const ny=Math.max(46,Math.min(window.innerHeight-80,ev.clientY-oy));
   col.style.left=nx+'px';col.style.top=ny+'px';
  };
  const up=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up)};
  window.addEventListener('pointermove',move);
  window.addEventListener('pointerup',up);
 });
}

function closePoppedPanel(id){
 if(id==='presets-browser')cancelHoverPreview(true);
 const entry=dockedMap.get(id);
 if(!entry)return;
 if(entry.pn&&entry.origParent){
  entry.pn.classList.remove('is-popped-pn');
  if(entry.origNext&&entry.origNext.parentNode===entry.origParent){
   entry.origParent.insertBefore(entry.pn,entry.origNext);
  }else{
   entry.origParent.appendChild(entry.pn);
  }
  // Keep .on only if it's the currently active main sidebar tab
  entry.pn.classList.toggle('on',typeof tab!=='undefined'&&tab===id);
 }
 entry.col.remove();
 dockedMap.delete(id);
 updateSplitBadge();
}

function toggleFloatPanel(id,forceFloat){
 const entry=dockedMap.get(id);if(!entry)return;
 const dock=ensureMultiDock();if(!dock)return;
 const nextFloat=typeof forceFloat==='boolean'?forceFloat:!entry.floating;
 if(nextFloat===entry.floating){
  if(entry.floating)entry.col.style.zIndex=String(++floatZ);
  return;
 }
 entry.floating=nextFloat;
 const btn=entry.col.querySelector('[data-mdact="float"]');
 if(entry.floating){
  const floatCount=[...dockedMap.values()].filter(x=>x!==entry&&x.floating).length;
  entry.col.classList.add('is-float');
  entry.col.style.zIndex=String(++floatZ);
  const stepX=(floatCount%4)*34,stepY=(floatCount%5)*28;
  const startX=Math.max(56,window.innerWidth-660-stepX-(Math.floor(floatCount/4)*40));
  const startY=Math.min(Math.max(56,62+stepY),Math.max(56,window.innerHeight-320));
  entry.col.style.left=startX+'px';
  entry.col.style.top=startY+'px';
  document.body.appendChild(entry.col);
  if(btn)btn.textContent='Dock';
 }else{
  entry.col.classList.remove('is-float');
  entry.col.style.left='';entry.col.style.top='';entry.col.style.zIndex='';
  dock.appendChild(entry.col);
  if(btn)btn.textContent='Float';
 }
 updateSplitBadge();
}

function openPoppedPanel(id,opts){
 const wantFloat=!!(opts&&opts.float);
 if(dockedMap.has(id)){
  const existing=dockedMap.get(id);
  if(wantFloat&&!existing.floating)toggleFloatPanel(id,true);
  const col=existing.col;
  col.classList.remove('jump-flash');void col.offsetWidth;col.classList.add('jump-flash');
  if(col.classList.contains('is-float'))col.style.zIndex=String(++floatZ);
  return;
 }
 const dock=ensureMultiDock();if(!dock)return;
 const meta=PANEL_CATALOG.find(x=>x.id===id)||{id,label:id};
 const col=document.createElement('section');
 col.className='mdock-col';
 col.dataset.mpid=id;

 const isPresets=id==='presets-browser';
 const head=document.createElement('div');
 head.className='mdock-head';
 head.innerHTML=`
  <strong>${esc(isPresets?'Presets':meta.label)}</strong>
  <div class="mdock-acts">
   ${isPresets?'<button type="button" data-mdact="save" title="Save current look as a custom preset">+</button>':''}
   <button type="button" data-mdact="float" title="Switch between docked side panel and floating window">Float</button>
   <button type="button" data-mdact="close" title="Close panel">✕</button>
  </div>
 `;
 col.appendChild(head);

 const body=document.createElement('div');
 body.className='mdock-body';
 col.appendChild(body);

 let pn=null,origParent=null,origNext=null;
 if(isPresets){
  const pb=buildPresetsBrowserEl();
  body.appendChild(pb);
  renderPresetsBrowser();
 }else{
  pn=$('p-'+id);
  if(!pn){notify('Panel not found');return}
  origParent=pn.parentNode;
  origNext=pn.nextSibling;
  pn.classList.add('on','is-popped-pn');
  body.appendChild(pn);
  // If user popped out the currently active tab, switch main <aside> to Grade or Layers so aside isn't blank!
  if(typeof tab!=='undefined'&&tab===id){
   const fallback=id==='grade'?'tone':id==='layers'?'grade':'grade';
   if(!dockedMap.has(fallback)){
    document.querySelector(`.tabs [data-t="${fallback}"]`)?.click();
   }
  }
 }

 dock.appendChild(col);
 col.addEventListener('pointerdown',()=>{if(col.classList.contains('is-float'))col.style.zIndex=String(++floatZ)});
 makeHeaderDraggable(col,head);
 dockedMap.set(id,{col,pn,origParent,origNext,floating:false});

 head.querySelector('[data-mdact="save"]')?.addEventListener('click',saveCurrentAsUserPreset);
 head.querySelector('[data-mdact="float"]')?.addEventListener('click',()=>toggleFloatPanel(id));
 head.querySelector('[data-mdact="close"]')?.addEventListener('click',()=>closePoppedPanel(id));
 if(wantFloat)toggleFloatPanel(id,true);
 else updateSplitBadge();
}

function updateSplitBadge(){
 const cnt=$('split-panel-count');
 if(cnt){
  cnt.textContent=dockedMap.size?String(dockedMap.size):'';
  cnt.hidden=!dockedMap.size;
 }
 $('split-panel-btn')?.classList.toggle('on',dockedMap.size>0);
 syncAsidePoppedNotice();
 requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
}

function syncAsidePoppedNotice(){
 const asideEl=document.querySelector('aside');if(!asideEl)return;
 let note=$('aside-popped-notice');
 const activeTabId=typeof tab!=='undefined'?tab:'';
 if(activeTabId&&dockedMap.has(activeTabId)){
  if(!note){
   note=document.createElement('div');
   note.id='aside-popped-notice';
   note.className='aside-popped-notice';
   asideEl.appendChild(note);
  }
  const meta=PANEL_CATALOG.find(x=>x.id===activeTabId)||{label:activeTabId};
  note.hidden=false;
  note.innerHTML=`<p class="note"><strong>${esc(meta.label)}</strong> is open side-by-side.</p><button type="button" class="pri" data-dockback="${esc(activeTabId)}">Dock Back Here</button>`;
  note.querySelector('[data-dockback]')?.addEventListener('click',()=>closePoppedPanel(activeTabId));
 }else if(note){
  note.hidden=true;
 }
}

// Keep popped-out panels always visible even when user switches tabs in main <aside>!
document.querySelectorAll('.tabs button, #cat-tabs button').forEach(b=>{
 b.addEventListener('click',()=>{
  setTimeout(()=>{
   dockedMap.forEach(entry=>{if(entry.pn)entry.pn.classList.add('on')});
   const activeTabId=typeof tab!=='undefined'?tab:'';
   if(activeTabId&&dockedMap.has(activeTabId)){
    const col=dockedMap.get(activeTabId).col;
    col.classList.remove('jump-flash');void col.offsetWidth;col.classList.add('jump-flash');
   }
   syncAsidePoppedNotice();
  },12);
 });
});

/* =====================================================================
   PART 4: WIRE UI TRIGGERS (MULTI-WINDOW MENU + TAB SHORTCUTS + CTRL+K)
   ===================================================================== */
const WORKSPACE_LAYOUTS=[
 {id:'colorist',label:'Presets + Grade',panels:['presets-browser','grade']},
 {id:'retouch',label:'Mask + Grade',panels:['masking','grade']},
 {id:'design',label:'Layers + Type',panels:['layers','text']}
];

function applyWorkspaceLayout(panels,asFloat){
 panels.forEach(pid=>openPoppedPanel(pid,{float:!!asFloat}));
 buildSplitMenu();
}

function buildSplitMenu(){
 const menu=$('split-panel-menu');if(!menu)return;
 const hasOpen=dockedMap.size>0;
 const anyDocked=[...dockedMap.values()].some(e=>!e.floating);
 const anyFloat=[...dockedMap.values()].some(e=>e.floating);
 menu.innerHTML=`
  <div class="spm-head">
   <strong>Open Multiple Windows</strong>
   <small>Click to toggle side-by-side, or ⧉ to float. Menu stays open.</small>
  </div>
  <div class="spm-presets" aria-label="Quick multi-window combos">
   ${WORKSPACE_LAYOUTS.map(l=>`<button type="button" data-wlayout="${l.id}" title="Open ${esc(l.label)} together">${esc(l.label)}</button>`).join('')}
  </div>
  <div class="spm-grid">
   ${PANEL_CATALOG.map(p=>{
     const entry=dockedMap.get(p.id);
     const isOpen=!!entry;
     const isFloat=!!(entry&&entry.floating);
     return `<div class="spm-item${isOpen?' on':''}${isFloat?' fl':''}">
       <button type="button" class="spm-main" data-pop="${p.id}" title="${isOpen?'Close '+esc(p.label):'Open '+esc(p.label)+' side-by-side'}">${esc(p.label)}</button>
       <button type="button" class="spm-flt" data-pop-float="${p.id}" title="${isFloat?'Dock '+esc(p.label)+' back to side':'Open '+esc(p.label)+' as floating window'}">${isFloat?'Dock':'⧉'}</button>
     </div>`;
   }).join('')}
  </div>
  ${hasOpen?`<div class="bar spm-foot">
   ${anyDocked?'<button type="button" id="spm-float-all">Float All</button>':''}
   ${anyFloat?'<button type="button" id="spm-dock-all">Dock All</button>':''}
   <button type="button" id="spm-close-all">Close All (${dockedMap.size})</button>
  </div>`:'<div class="spm-tip">Tip: Shift+Click a tab to split, Right-Click a tab to float.</div>'}
 `;
 menu.querySelectorAll('[data-wlayout]').forEach(btn=>{
  btn.addEventListener('click',e=>{
   e.stopPropagation();
   const lay=WORKSPACE_LAYOUTS.find(x=>x.id===btn.dataset.wlayout);
   if(lay)applyWorkspaceLayout(lay.panels,e.shiftKey);
  });
 });
 menu.querySelectorAll('[data-pop]').forEach(btn=>{
  btn.addEventListener('click',e=>{
   e.stopPropagation();
   const id=btn.dataset.pop;
   if(dockedMap.has(id))closePoppedPanel(id);
   else openPoppedPanel(id);
   buildSplitMenu();
  });
 });
 menu.querySelectorAll('[data-pop-float]').forEach(btn=>{
  btn.addEventListener('click',e=>{
   e.stopPropagation();
   const id=btn.dataset.popFloat;
   const entry=dockedMap.get(id);
   if(entry&&entry.floating)toggleFloatPanel(id,false);
   else openPoppedPanel(id,{float:true});
   buildSplitMenu();
  });
 });
 menu.querySelector('#spm-float-all')?.addEventListener('click',e=>{
  e.stopPropagation();
  [...dockedMap.keys()].forEach(k=>toggleFloatPanel(k,true));
  buildSplitMenu();
 });
 menu.querySelector('#spm-dock-all')?.addEventListener('click',e=>{
  e.stopPropagation();
  [...dockedMap.keys()].forEach(k=>toggleFloatPanel(k,false));
  buildSplitMenu();
 });
 menu.querySelector('#spm-close-all')?.addEventListener('click',e=>{
  e.stopPropagation();
  [...dockedMap.keys()].forEach(k=>closePoppedPanel(k));
  menu.hidden=true;
 });
}

function toggleSplitMenu(e){
 if(e)e.stopPropagation();
 const menu=$('split-panel-menu');if(!menu)return;
 const willOpen=menu.hidden;
 if(willOpen)buildSplitMenu();
 menu.hidden=!willOpen;
}

$('split-panel-btn')?.addEventListener('click',toggleSplitMenu);
$('quick-panels-btn')?.addEventListener('click',toggleSplitMenu);
document.addEventListener('click',e=>{
 const menu=$('split-panel-menu');
 if(menu&&!menu.hidden&&!e.target.closest('#split-panel-menu')&&!e.target.closest('#split-panel-btn')&&!e.target.closest('#quick-panels-btn'))menu.hidden=true;
});
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){const menu=$('split-panel-menu');if(menu&&!menu.hidden)menu.hidden=true}
});

function getActivePoppableId(){
 const curTab=typeof tab!=='undefined'?tab:'grade';
 return curTab==='tone'?'presets-browser':curTab;
}

$('popout-presets-btn')?.addEventListener('click',()=>openPoppedPanel('presets-browser'));
$('popout-active-btn')?.addEventListener('click',()=>openPoppedPanel(getActivePoppableId()));
$('float-active-btn')?.addEventListener('click',()=>openPoppedPanel(getActivePoppableId(),{float:true}));

// Fast tab shortcuts: Shift+Click or Middle-Click any tab -> split side-by-side; Right-Click -> float window!
document.querySelectorAll('.tabs button[data-t]').forEach(btn=>{
 const tid=btn.dataset.t==='tone'?'presets-browser':btn.dataset.t;
 btn.addEventListener('click',e=>{
  if(e.shiftKey){
   e.preventDefault();e.stopImmediatePropagation();
   openPoppedPanel(tid);
  }
 },true);
 btn.addEventListener('auxclick',e=>{
  if(e.button===1){
   e.preventDefault();
   openPoppedPanel(tid);
  }
 });
 btn.addEventListener('contextmenu',e=>{
  e.preventDefault();
  openPoppedPanel(tid,{float:true});
 });
});

window._totoneOpenPanel=openPoppedPanel;
window._totoneOpenPresetsBrowser=()=>openPoppedPanel('presets-browser');
$('file')?.addEventListener('change',()=>{
 thumbSrcCanvas=null;thumbSrcSig='';
 setTimeout(()=>{
  if(pbContainer&&dockedMap.has('presets-browser')){
   const list=pbContainer.querySelector('#lr-pb-list');
   if(list)hydrateVisibleThumbs(list,pbCurrentLookup);
  }
 },450);
});
})();
