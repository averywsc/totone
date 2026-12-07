/* Totone v11.2.0 - Multi-Panel Split Workspace & Lightroom-Style Visual Presets Studio
   - Bulletproof zero-glitch live hover previews (fixes gradient-enabled purple restore & lr-bw aria-pressed)
   - 2-Column Visual Photo Preview Grid + List View inside collapsible accordion headings
   - Auto-pairs Presets side-by-side with Grade (never shows duplicate Presets panels)
   - Organized Panels menu with 1-click workspace layouts (Presets + Grade, Layers + Grade, Single Panel) */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const notify=(m,ms=1400)=>{if(typeof showToast==='function')showToast(m,ms)};

const PANEL_GROUPS=[
 {group:'Color & Looks',items:[
  {id:'presets-browser',label:'Presets',special:true},
  {id:'grade',label:'Grade'},
  {id:'adjust',label:'Light'},
  {id:'colour',label:'Palette'},
  {id:'film',label:'Film'}
 ]},
 {group:'Edit & Layers',items:[
  {id:'layers',label:'Layers'},
  {id:'masking',label:'Masking'},
  {id:'crop',label:'Crop'},
  {id:'glints',label:'Overlays'},
  {id:'borders',label:'Borders'}
 ]},
 {group:'Design & Studio',items:[
  {id:'filters',label:'Filters'},
  {id:'ascii',label:'ASCII'},
  {id:'design',label:'Design'},
  {id:'mosaic',label:'Mosaic'},
  {id:'boards',label:'Boards'},
  {id:'text',label:'Type'},
  {id:'ai',label:'AI Studio'},
  {id:'video',label:'Video'}
 ]}
];
const PANEL_CATALOG=PANEL_GROUPS.flatMap(g=>g.items);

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
let pbView='grid'; // 'grid' | 'list'
let pbOpenGroups=new Set(['ad-portrait']);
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

function isBwOn(){
 return $('lr-bw')?.getAttribute('aria-pressed')==='true';
}
function setBwOn(want){
 const b=$('lr-bw');
 if(b&&isBwOn()!==!!want)b.click();
}
function setSliderVal(id,val){
 const el=$(id);if(!el)return;
 if(el.type==='checkbox')el.checked=!!val;
 else el.value=String(val);
 el.dispatchEvent(new Event('input',{bubbles:true}));
}

function resetLightroomAndAdj(){
 LR_SLIDERS.forEach(id=>setSliderVal(id,0));
 setBwOn(false);
 ADJ_SLIDERS.forEach(id=>setSliderVal(id,0));
 if($('gradient-enabled'))$('gradient-enabled').checked=false;
 if(typeof film!=='undefined'&&film?.setZone){
  ['shadows','midtones','highlights'].forEach(zn=>film.setZone(zn,{hue:0,sat:0,lum:0},false));
  film.setGradeProp?.('mix',100,false);
  film.setGradeProp?.('balance',0,true);
 }
 if($('grading-on')){$('grading-on').checked=false;$('grading-on').dispatchEvent(new Event('change'))}
}

/* ---------- Bulletproof Snapshot & Restore (NEVER forces gradient-enabled ON!) ---------- */
function captureWorkspaceSnap(){
 const sliders={};
 [...LR_SLIDERS,...ADJ_SLIDERS,'str','gp-intensity'].forEach(id=>{
  const el=$(id);if(el)sliders[id]=el.value;
 });
 const g=typeof film!=='undefined'&&film?.getGrade?film.getGrade():null;
 return {
  sliders,
  bw:isBwOn(),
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
 setBwOn(snap.bw);
 // CRITICAL FIX: pass sync=false to setStops AND explicitly restore gradient-enabled AFTER
 // so hovering a preset NEVER turns the default purple/plum gradient map back ON!
 if(typeof setStops==='function'){
  if(snap.curIdx!==undefined&&typeof cur!=='undefined')cur=snap.curIdx;
  if(snap.stops)setStops(snap.stops,snap.stopPos,false);
  else setStops(null,null,false);
 }
 if($('gradient-enabled'))$('gradient-enabled').checked=!!snap.gradOn;
 if($('grading-on')){
  $('grading-on').checked=!!snap.gradingOn;
  $('grading-on').dispatchEvent(new Event('change',{bubbles:true}));
 }
 if(snap.gradeZones&&typeof film!=='undefined'&&film?.setZone){
  ['shadows','midtones','highlights'].forEach(zn=>film.setZone(zn,snap.gradeZones[zn],false));
  film.setGradeProp?.('mix',snap.gradeMix,false);
  film.setGradeProp?.('balance',snap.gradeBal,true);
 }
 if(typeof draw==='function')draw(true);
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

/* ---------- Live Photo Thumbnail Renderer (big crisp 124x78 cards!) ---------- */
function getThumbSourceCanvas(){
 if(!base||!W||!H)return null;
 const bd=base.data;
 const mid=((Math.floor(H/2)*W+Math.floor(W/2))*4);
 const sig=`${W}x${H}:${bd[0]},${bd[1]},${bd[2]}:${bd[mid]||0},${bd[mid+1]||0},${bd[mid+2]||0}`;
 if(thumbSrcCanvas&&thumbSrcSig===sig)return thumbSrcCanvas;
 const tw=124,th=78;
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
  const grd=g.createLinearGradient(0,0,tw,th);
  const cols=parseHexColors(item.sw||'');
  if(cols.length>=2){
   cols.forEach((rgb,i)=>grd.addColorStop(i/(cols.length-1),`rgb(${rgb[0]},${rgb[1]},${rgb[2]})`));
  }else if(item.lr?.bw){
   grd.addColorStop(0,'#141417');grd.addColorStop(0.5,'#6b6b73');grd.addColorStop(1,'#e8e8ec');
  }else{
   const t=item.lr?.temp||0,v=item.lr?.vib||0;
   grd.addColorStop(0,t>6?'#5b3216':t<-6?'#16325b':'#23252d');
   grd.addColorStop(1,t>6?'#e8a85c':t<-6?'#60a5fa':v>12?'#6366f1':'#4c4e5b');
  }
  g.fillStyle=grd;g.fillRect(0,0,tw,th);
  return;
 }
 g.drawImage(src,0,0,tw,th);
 if(item.reset)return;

 if(item.blurBg&&!item.blurBg.reset){
  const sd=g.getImageData(0,0,tw,th).data;
  const bcv=bc(tw,th),bg=bcv.getContext('2d',{willReadFrequently:true});
  bg.filter=`blur(${Math.max(2,(item.blurBg.amt||10)*0.32)}px)`;
  if(item.blurBg.swirl){bg.save();bg.translate(tw/2,th/2);bg.rotate(0.06);bg.scale(1.06,1.06);bg.drawImage(src,-tw/2,-th/2,tw,th);bg.restore()}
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

 if(item.fxId&&typeof window._totoneApplyFxToImageData==='function'){
  const img=g.getImageData(0,0,tw,th);
  try{window._totoneApplyFxToImageData(img,item.fxId,42,0,'#2b6cff')}catch{}
  g.putImageData(img,0,0);
  return;
 }

 const img=g.getImageData(0,0,tw,th),d=img.data;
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
  const mix=item.polId?0.38:0.42;
  for(let i=0;i<d.length;i+=4){
   const lum=(d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114)/255;
   const f=lum*(swCols.length-1),idx=Math.min(swCols.length-2,Math.floor(f)),t=f-idx;
   const c0=swCols[idx],c1=swCols[idx+1];
   d[i]=Math.min(255,Math.max(0,d[i]*(1-mix)+(c0[0]+(c1[0]-c0[0])*t)*mix*1.1));
   d[i+1]=Math.min(255,Math.max(0,d[i+1]*(1-mix)+(c0[1]+(c1[1]-c0[1])*t)*mix*1.1));
   d[i+2]=Math.min(255,Math.max(0,d[i+2]*(1-mix)+(c0[2]+(c1[2]-c0[2])*t)*mix*1.1));
  }
  g.putImageData(img,0,0);
  return;
 }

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
  const end=Math.min(canvases.length,idx+6);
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
 notify(`Applied Blur (${blurPx}px)`);
}

function updateFooterStatus(previewName=''){
 const el=$('lr-pb-status');if(!el)return;
 if(previewName){
  el.hidden=false;
  el.className='lr-pb-status is-preview';
  el.innerHTML=`<span class="lr-pb-dot"></span><span>Previewing <strong>${esc(previewName)}</strong></span>`;
 }else if(lastAppliedItem&&!lastAppliedItem.reset){
  el.hidden=false;
  el.className='lr-pb-status is-active';
  el.innerHTML=`<span><strong>${esc(lastAppliedItem.name)}</strong></span>`;
 }else{
  el.hidden=true;
  el.className='lr-pb-status';
  el.innerHTML='';
 }
}

function applyPresetObject(item,silent=false){
 if(!base){if(!silent)notify('Open a photo first');return}
 if(!silent){
  clearBlurHoverOverlay();
  hoverSnap=null;hoverActiveKey='';
  lastAppliedItem=item.reset?null:item;
  updateFooterStatus('');
 }
 if(item.reset){
  if(typeof window._totoneCancelFxPreview==='function')window._totoneCancelFxPreview(true);
  resetLightroomAndAdj();
  if(!silent&&blurBgSnap)applyAdaptiveBlurBg({reset:true});
  if(typeof draw==='function')draw(true);
  if(!silent)notify('Reset look');
  return;
 }
 if(!item.fxId&&typeof window._totoneCancelFxPreview==='function')window._totoneCancelFxPreview(true);
 if(item.blurBg){
  if(silent){showBlurHoverOverlay(item.blurBg);return}
  applyAdaptiveBlurBg(item.blurBg);return;
 }
 clearBlurHoverOverlay();

 if(item.gradeId){
  resetLightroomAndAdj();
  const sc=Math.min(1.5,Math.max(0.1,presetStrength/100));
  if(typeof window._totoneApplyGradePreset==='function'){
   if($('gp-intensity'))$('gp-intensity').value=String(Math.round(sc*100));
   window._totoneApplyGradePreset(item.gradeId,sc,!silent);
   return;
  }
 }
 if(item.gmProIdx!==undefined){
  resetLightroomAndAdj();
  const cols=parseHexColors(item.sw||'').map(rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join(''));
  if(cols.length>=2&&typeof setStops==='function'){
   if($('str'))$('str').value=String(Math.min(100,presetStrength));
   setStops(cols,null,false);
   if($('gradient-enabled'))$('gradient-enabled').checked=true;
   if(typeof draw==='function')draw(true);
   if(!silent)notify(`Applied ${item.name}`);
   return;
  }
 }
 if(item.toneIdx!==undefined&&typeof P!=='undefined'&&P[item.toneIdx]){
  resetLightroomAndAdj();
  const tp=P[item.toneIdx];
  if(typeof setStops==='function'){
   if(typeof cur!=='undefined')cur=item.toneIdx;
   if($('str'))$('str').value=String(Math.min(100,presetStrength));
   if(typeof setMapSettings==='function'&&tp.map)setMapSettings(tp.map);
   setStops(tp.s,tp.pos,false);
   if($('gradient-enabled'))$('gradient-enabled').checked=true;
   if(!silent&&typeof showP==='function')showP($('q')?.value?.toLowerCase()||'');
   if(typeof draw==='function')draw(true);
   if(!silent)notify(`Applied ${tp.n}`);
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
  if(typeof window._totoneApplyFxPreview==='function'){
   window._totoneApplyFxPreview(item.fxId,Math.max(8,Math.min(100,Math.round(presetStrength*0.45))));
   notify(`Applied FX: ${item.name} (click again to turn off)`);
   return;
  }
  const btn=document.querySelector(`#psfx-grid [data-fx="${item.fxId}"]`);
  if(btn)btn.click();
  notify(`Applied FX: ${item.name}`);
  return;
 }
 if(item.customSliders){
  resetLightroomAndAdj();
  Object.entries(item.customSliders).forEach(([id,val])=>setSliderVal(id,val));
  if(item.gradientEnabled&&item.stops&&typeof setStops==='function'){
   setStops(item.stops,item.stopPos||null,false);
   if($('gradient-enabled'))$('gradient-enabled').checked=true;
  }else if($('gradient-enabled')){
   $('gradient-enabled').checked=false;
  }
  if(typeof draw==='function')draw(true);
  if(!silent)notify(`Applied "${item.name}"`);
  return;
 }

 const sc=presetStrength/100;
 resetLightroomAndAdj();
 const lr=item.lr||{};
 setBwOn(!!lr.bw);
 const map={temp:'lr-temp',tint:'lr-tint',exp:'lr-exp',con:'lr-con',hi:'lr-hi',sh:'lr-sh',wh:'lr-wh',bl:'lr-bl',tex:'lr-tex',cla:'lr-cla',deh:'lr-deh',vib:'lr-vib',sat:'lr-sat'};
 Object.entries(map).forEach(([k,id])=>{
  if(lr[k]!==undefined){
   const v=k==='exp'?+(lr[k]*sc).toFixed(2):Math.round(lr[k]*sc);
   setSliderVal(id,v);
  }
 });
 const adj=item.adj||{};
 Object.entries(adj).forEach(([id,val])=>setSliderVal(id,Math.round(val*sc)));
 if(typeof draw==='function')draw(true);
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
  updateFooterStatus(item.name);
 },55);
}

function cancelHoverPreview(restore=true){
 clearTimeout(hoverTimer);hoverTimer=0;
 clearBlurHoverOverlay();
 if(restore&&hoverSnap){
  const s=hoverSnap;
  hoverSnap=null;hoverActiveKey='';
  restoreWorkspaceSnap(s);
 }else{
  hoverSnap=null;hoverActiveKey='';
 }
 updateFooterStatus('');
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
 const gpList=window._totoneGradePresets||[];
 if(gpList.length){
  groups.push({
   id:'cinema-grades',
   title:'Cinema & Grade Looks',
   items:gpList.map((p,i)=>({name:p.name,sub:p.sub||'',sw:p.sw||'',rec:i<4,gradeId:p.id}))
  });
 }else{
  const gpCards=[...document.querySelectorAll('#lr-recipes [data-gpid]')];
  if(gpCards.length){
   groups.push({
    id:'cinema-grades',
    title:'Cinema & Grade Looks',
    items:gpCards.map((el,i)=>({
     name:el.querySelector('strong')?.textContent||el.dataset.gpid,
     sw:el.querySelector('.gp-swatch')?.style?.background||'',
     rec:i<4,gradeId:el.dataset.gpid
    }))
   });
  }
 }
 const gmCards=[...document.querySelectorAll('#gm-pro-presets .gm-pre-card')];
 if(gmCards.length){
  groups.push({
   id:'pro-gradmaps',
   title:'Pro Gradient Maps',
   items:gmCards.map((el,i)=>({
    name:el.querySelector('small')?.textContent||('Gradient '+(i+1)),
    sw:el.querySelector('.gm-pre-bar')?.style?.background||'',
    rec:i<2,gmProIdx:i
   }))
  });
 }
 if(typeof P!=='undefined'&&Array.isArray(P)&&P.length){
  groups.push({
   id:'tone-maps',
   title:'Tone & Duotone Presets',
   items:P.map((tp,idx)=>({
    name:tp.n,rec:idx<3,toneIdx:idx,
    sw:tp.s?`linear-gradient(90deg,${tp.s.join(',')})`:''
   }))
  });
 }
 const polCards=[...document.querySelectorAll('#pol-stock-grid [data-ps]')];
 if(polCards.length){
  groups.push({
   id:'film-stocks',
   title:'Film & Polaroid Stocks',
   items:polCards.map((el,i)=>({
    name:el.querySelector('span')?.textContent||el.dataset.ps,
    sw:el.querySelector('i')?.style?.background||'',
    rec:i===0||i===6,polId:el.dataset.ps
   }))
  });
 }
 const fxCards=[...document.querySelectorAll('#psfx-grid [data-fx]')];
 if(fxCards.length){
  groups.push({
   id:'creative-fx',
   title:'Creative FX & Optical',
   items:fxCards.map(el=>({
    name:el.textContent.trim()||el.dataset.fx,
    rec:el.dataset.fx==='fisheye8mm'||el.dataset.fx==='chrome'||el.dataset.fx==='crt',
    fxId:el.dataset.fx
   }))
  });
 }
 return groups;
}

/* =====================================================================
   PART 2: CLEAN VISUAL PRESETS BROWSER (2-COL LIVE PREVIEW GRID + LIST)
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
  <div id="lr-pb-nophoto" class="lr-pb-nophoto" hidden>
   <span>Open a photo for live previews</span>
   <button type="button" id="lr-pb-open-btn" class="pri">Open</button>
  </div>
  <div class="lr-pb-search-wrap">
   <div class="lr-pb-search-box">
    <svg class="lr-pb-sico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>
    <input type="search" id="lr-pb-search" placeholder="Search presets" aria-label="Search presets">
   </div>
   <button type="button" id="lr-pb-view-tog" class="lr-pb-ico-btn" title="Switch between Grid and List view" aria-label="Toggle Grid or List view">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
   </button>
   <button type="button" id="lr-pb-hover-tog" class="lr-pb-ico-btn on" title="Live preview on hover (On)" aria-label="Toggle live hover preview">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>
   </button>
  </div>
  <div class="lr-pb-list" id="lr-pb-list"></div>
  <div class="lr-pb-foot-wrap">
   <div id="lr-pb-status" class="lr-pb-status" hidden></div>
   <div class="lr-pb-foot">
    <label class="lr-pb-amt-lbl"><span>Amount</span><input type="range" id="lr-pb-amt" min="10" max="150" value="100" title="Double-click to reset to 100%"><output id="lr-pb-amt-v">100%</output></label>
    <button type="button" id="lr-pb-orig" class="lr-pb-ico-btn" title="Hold to compare original photo" aria-label="Compare original"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/></svg></button>
    <button type="button" id="lr-pb-reset" class="lr-pb-ico-btn" title="Reset active preset" aria-label="Reset preset"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button>
   </div>
  </div>
 `;
 pbContainer=el;

 const ICO_GRID='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>';
 const ICO_LIST='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16M4 12h16M4 17.5h16"/></svg>';

 el.querySelector('#lr-pb-open-btn').addEventListener('click',()=>$('open')?.click());
 el.querySelector('.lr-pb-tabs').addEventListener('click',e=>{
  const b=e.target.closest('[data-pbt]');if(!b)return;
  cancelHoverPreview(true);
  pbTab=b.dataset.pbt;
  renderPresetsBrowser();
 });
 el.querySelector('#lr-pb-search').addEventListener('input',()=>{cancelHoverPreview(true);renderPresetsBrowser()});
 el.querySelector('#lr-pb-view-tog').addEventListener('click',e=>{
  const listEl=el.querySelector('#lr-pb-list');
  const st=listEl?listEl.scrollTop:0;
  pbView=pbView==='grid'?'list':'grid';
  e.currentTarget.innerHTML=pbView==='grid'?ICO_LIST:ICO_GRID;
  renderPresetsBrowser();
  if(listEl)listEl.scrollTop=st;
 });
 el.querySelector('#lr-pb-hover-tog').addEventListener('click',e=>{
  liveHoverEnabled=!liveHoverEnabled;
  e.currentTarget.classList.toggle('on',liveHoverEnabled);
  e.currentTarget.title=liveHoverEnabled?'Live preview on hover (On)':'Live preview on hover (Off)';
  if(!liveHoverEnabled)cancelHoverPreview(true);
  notify(liveHoverEnabled?'Live hover preview on':'Live hover preview off',1100);
 });
 el.querySelector('#lr-pb-amt').addEventListener('input',e=>{
  presetStrength=+e.target.value||100;
  const o=el.querySelector('#lr-pb-amt-v');if(o)o.textContent=presetStrength+'%';
  if(!lastAppliedItem||lastAppliedItem.reset)return;
  if(lastAppliedItem.gradeId&&typeof window._totoneApplyGradePreset==='function'){
   if($('gp-intensity'))$('gp-intensity').value=String(presetStrength);
   window._totoneApplyGradePreset(lastAppliedItem.gradeId,presetStrength/100,false);
   return;
  }
  if(lastAppliedItem.toneIdx!==undefined&&$('str')){
   $('str').value=String(Math.min(100,presetStrength));
   $('str').dispatchEvent(new Event('input',{bubbles:true}));
   return;
  }
  if(lastAppliedItem.fxId&&typeof window._totoneApplyFxPreview==='function'){
   window._totoneApplyFxPreview(lastAppliedItem.fxId,Math.max(5,Math.min(100,Math.round(presetStrength*0.55))));
   return;
  }
  if(!lastAppliedItem.polId&&!lastAppliedItem.fxId&&lastAppliedItem.gmProIdx===undefined){
   applyPresetObject(lastAppliedItem,false);
  }
 });
 el.querySelector('#lr-pb-amt').addEventListener('dblclick',e=>{
  e.currentTarget.value='100';
  e.currentTarget.dispatchEvent(new Event('input',{bubbles:true}));
 });
 // Click "Original" icon button to toggle before/after cleanly (synced with bottom Compare button!)
 const origBtn=el.querySelector('#lr-pb-orig');
 origBtn.title='Toggle before / after original photo';
 origBtn.addEventListener('click',()=>{
  if(!base||typeof showOrig==='undefined')return;
  showOrig=!showOrig;
  if(typeof window._totoneSyncCompareUI==='function')window._totoneSyncCompareUI();
  else origBtn.classList.toggle('on',showOrig);
  if(typeof draw==='function')draw(true);
  notify(showOrig?'Showing original photo':'Back to edited view',1100);
 });

 el.querySelector('#lr-pb-reset').addEventListener('click',resetAllPresets);

 const listEl=el.querySelector('#lr-pb-list');
 el.addEventListener('pointerenter',()=>{
  const np=el.querySelector('#lr-pb-nophoto');
  if(np)np.hidden=!!base;
  if(!base)return;
  const prevSig=thumbSrcSig;
  getThumbSourceCanvas();
  if(thumbSrcSig!==prevSig)hydrateVisibleThumbs(listEl,pbCurrentLookup);
 });
 listEl.addEventListener('pointerleave',()=>cancelHoverPreview(true));
 return el;
}

function wirePresetHover(btn,key,item){
 btn.addEventListener('pointerenter',()=>scheduleHoverPreview(key,item));
 btn.addEventListener('pointerleave',()=>{
  if(hoverActiveKey===key)cancelHoverPreview(true);
 });
}

function makePresetCardHTML(key,item,sub='',dataAttr='data-pbi',dataVal=key){
 const isOn=lastAppliedItem?.name===item.name;
 if(pbView==='grid'){
  return `<button type="button" class="lr-pb-card${isOn?' on':''}" ${dataAttr}="${dataVal}" title="${esc(item.name)}"><div class="lr-pb-card-img"><canvas class="lr-pb-thumb" width="124" height="78" data-tk="${key}"></canvas></div><span class="lr-pb-card-lbl">${esc(item.name)}</span>${sub?`<small class="lr-pb-card-sub">${esc(sub)}</small>`:''}</button>`;
 }
 return `<button type="button" class="lr-pb-item${isOn?' on':''}" ${dataAttr}="${dataVal}"><canvas class="lr-pb-thumb is-list" width="124" height="78" data-tk="${key}"></canvas><span class="lr-pb-meta"><span>${esc(item.name)}</span>${sub?`<small>${esc(sub)}</small>`:''}</span></button>`;
}

function resetAllPresets(){
 cancelHoverPreview(false);
 if(typeof window._totoneCancelFxPreview==='function')window._totoneCancelFxPreview(true);
 lastAppliedItem=null;
 applyPresetObject({reset:true},false);
 pbContainer?.querySelectorAll('.lr-pb-item.on,.lr-pb-card.on').forEach(x=>x.classList.remove('on'));
 updateFooterStatus('');
}

function togglePresetClick(list,btn,item){
 if(lastAppliedItem&&lastAppliedItem.name===item.name&&!item.reset){
  cancelHoverPreview(false);
  list.querySelectorAll('.lr-pb-card.on,.lr-pb-item.on').forEach(x=>x.classList.remove('on'));
  lastAppliedItem=null;
  if(item.fxId&&typeof window._totoneCancelFxPreview==='function')window._totoneCancelFxPreview(true);
  else if(item.blurBg)applyAdaptiveBlurBg({reset:true});
  else{resetLightroomAndAdj();if(typeof draw==='function')draw(true)}
  updateFooterStatus('');
  notify(`Turned off ${item.name}`);
  return;
 }
 list.querySelectorAll('.lr-pb-card.on,.lr-pb-item.on').forEach(x=>x.classList.remove('on'));
 if(!item.reset&&!(item.blurBg&&item.blurBg.reset))btn.classList.add('on');
 applyPresetObject(item,false);
}

function renderPresetsBrowser(){
 if(!pbContainer)return;
 cancelHoverPreview(true);
 pbContainer.querySelectorAll('.lr-pb-tabs button').forEach(b=>b.classList.toggle('on',b.dataset.pbt===pbTab));
 const np=pbContainer.querySelector('#lr-pb-nophoto');if(np)np.hidden=!!base;
 const list=pbContainer.querySelector('#lr-pb-list');
 const q=(pbContainer.querySelector('#lr-pb-search')?.value||'').trim().toLowerCase();
 if(!list)return;
 pbCurrentLookup=new Map();
 updateFooterStatus('');

 if(pbTab==='yours'){
  if(!userPresets.length){
   list.innerHTML=`<div class="lr-pb-empty"><p class="note">No saved presets yet. Grade your photo and click <strong>+ Save</strong> above to keep it here.</p><button type="button" class="pri" id="lr-pb-save-first">+ Save Current Look</button></div>`;
   list.querySelector('#lr-pb-save-first')?.addEventListener('click',saveCurrentAsUserPreset);
   return;
  }
  const filtered=userPresets.filter(p=>!q||p.name.toLowerCase().includes(q));
  list.innerHTML=`<div class="lr-pb-items ${pbView==='grid'?'is-grid':'is-list'}">${filtered.map((p,i)=>{
   const k='u'+i;pbCurrentLookup.set(k,p);
   return `<div class="lr-pb-user-wrap">${makePresetCardHTML(k,p,'','data-up',i)}<button type="button" class="lr-pb-del" data-updel="${i}" title="Delete saved preset">✕</button></div>`;
  }).join('')}</div>`;
  list.querySelectorAll('[data-up]').forEach(b=>{
   const idx=+b.dataset.up,item=filtered[idx];if(!item)return;
   wirePresetHover(b,'u'+idx,item);
   b.addEventListener('click',()=>togglePresetClick(list,b,item));
  });
  list.querySelectorAll('[data-updel]').forEach(b=>b.addEventListener('click',e=>{
   e.stopPropagation();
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
  list.innerHTML=recs.length
   ?`<div class="lr-pb-items ${pbView==='grid'?'is-grid':'is-list'}">${recs.map((r,idx)=>{
    const k='r'+idx;pbCurrentLookup.set(k,r.item);
    return makePresetCardHTML(k,r.item,r.group,'data-reci',idx);
   }).join('')}</div>`
   :'<p class="note" style="padding:14px">No matching presets.</p>';
  list.querySelectorAll('[data-reci]').forEach(b=>{
   const idx=+b.dataset.reci,r=recs[idx];if(!r)return;
   wirePresetHover(b,'r'+idx,r.item);
   b.addEventListener('click',()=>togglePresetClick(list,b,r.item));
  });
  hydrateVisibleThumbs(list,pbCurrentLookup);
  return;
 }

 // 'all' tab: clean collapsible headings with generous chevron hit targets & live 2-col preview grid!
 const htmlParts=[];
 let seq=0;
 groups.forEach(g=>{
  const matched=g.items.filter(it=>!q||it.name.toLowerCase().includes(q)||g.title.toLowerCase().includes(q));
  if(!matched.length)return;
  const isOpen=q?true:pbOpenGroups.has(g.id);
  const cards=matched.map(it=>{
   const key='i'+(seq++);
   pbCurrentLookup.set(key,it);
   return makePresetCardHTML(key,it,'','data-pbi',key);
  }).join('');
  htmlParts.push(`
   <div class="lr-pb-grp${isOpen?' open':''}" data-g="${g.id}">
    <button type="button" class="lr-pb-ghead" data-gtog="${g.id}" aria-expanded="${isOpen?'true':'false'}">
     <span class="lr-pb-chev-box" aria-hidden="true"><svg class="lr-pb-chev-svg" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span>
     <strong>${esc(g.title)}</strong>
     <span class="lr-pb-close-hint">Close</span>
     <em class="lr-pb-cnt">${matched.length}</em>
    </button>
    <div class="lr-pb-gbody" ${isOpen?'':'hidden'}>
     <div class="lr-pb-items ${pbView==='grid'?'is-grid':'is-list'}">${cards}</div>
    </div>
   </div>
  `);
 });
 list.innerHTML=htmlParts.length?htmlParts.join(''):'<p class="note" style="padding:14px">No matching presets found.</p>';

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
    // Keep collapsed heading smoothly in view if user closed it from halfway down a long group!
    if(grp&&grp.offsetTop<list.scrollTop){
     list.scrollTop=Math.max(0,grp.offsetTop-4);
    }
   }
  });
 });
 list.querySelectorAll('[data-pbi]').forEach(btn=>{
  const key=btn.dataset.pbi,it=pbCurrentLookup.get(key);if(!it)return;
  wirePresetHover(btn,key,it);
  btn.addEventListener('click',()=>togglePresetClick(list,btn,it));
 });
 hydrateVisibleThumbs(list,pbCurrentLookup);
}

/* =====================================================================
   PART 3: MULTI-PANEL SPLIT DOCK & FLOATING DRAGGABLE WINDOWS MANAGER
   ===================================================================== */
const dockedMap=new Map();
let floatZ=26;

function ensureMultiDock(){
 let dock=$('multi-dock');
 if(dock)return dock;
 const mainEl=document.querySelector('main'),asideEl=document.querySelector('aside');
 if(!mainEl||!asideEl)return null;
 dock=document.createElement('div');
 dock.id='multi-dock';
 dock.setAttribute('aria-label','Side-by-side workspace panels');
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
  entry.pn.classList.toggle('on',typeof tab!=='undefined'&&tab===id);
 }
 entry.col.remove();
 dockedMap.delete(id);
 updateSplitBadge();
}

function closeAllPoppedPanels(){
 [...dockedMap.keys()].forEach(k=>closePoppedPanel(k));
}

function toggleFloatPanel(id){
 const entry=dockedMap.get(id);if(!entry)return;
 const dock=ensureMultiDock();if(!dock)return;
 entry.floating=!entry.floating;
 const btn=entry.col.querySelector('[data-mdact="float"]');
 if(entry.floating){
  entry.col.classList.add('is-float');
  entry.col.style.zIndex=String(++floatZ);
  const offset=dockedMap.size*22;
  entry.col.style.left=Math.max(60,window.innerWidth-680-offset)+'px';
  entry.col.style.top=(60+offset)+'px';
  document.body.appendChild(entry.col);
  if(btn){btn.classList.add('on');btn.title='Dock back to side panel'}
 }else{
  entry.col.classList.remove('is-float');
  entry.col.style.left='';entry.col.style.top='';entry.col.style.zIndex='';
  dock.appendChild(entry.col);
  if(btn){btn.classList.remove('on');btn.title='Detach as floating window'}
 }
}

function switchAsideToTab(tId){
 const btn=document.querySelector(`.tabs [data-t="${tId}"]`);
 if(!btn)return;
 const cat=btn.dataset.cat;
 if(cat)document.querySelector(`#cat-tabs [data-cat="${cat}"]`)?.click();
 btn.click();
}

function makeColResizable(col){
 const grip=document.createElement('div');
 grip.className='mdock-resizer';
 grip.title='Drag to resize panel width';
 col.appendChild(grip);
 grip.addEventListener('pointerdown',e=>{
  if(col.classList.contains('is-float'))return;
  e.preventDefault();
  const startX=e.clientX,startW=col.getBoundingClientRect().width;
  document.body.classList.add('mdock-resizing');
  const move=ev=>{
   const nw=Math.max(228,Math.min(440,Math.round(startW+(startX-ev.clientX))));
   col.style.width=nw+'px';
  };
  const up=()=>{
   document.body.classList.remove('mdock-resizing');
   window.removeEventListener('pointermove',move);
   window.removeEventListener('pointerup',up);
   window.dispatchEvent(new Event('resize'));
  };
  window.addEventListener('pointermove',move);
  window.addEventListener('pointerup',up);
 });
}

function openPoppedPanel(id,startFloating=false){
 if(dockedMap.has(id)){
  const entry=dockedMap.get(id);
  const col=entry.col;
  if(startFloating&&!entry.floating)toggleFloatPanel(id);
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
   ${isPresets?'<button type="button" class="mdock-pill" data-mdact="reset" title="Reset all active presets, grades &amp; FX">Reset</button><button type="button" class="mdock-ico" data-mdact="save" title="Save current look as a custom preset" aria-label="Save preset"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>':''}
   <button type="button" class="mdock-ico" data-mdact="float" title="Detach as floating window" aria-label="Float or dock panel"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M9 9h6v6"/></svg></button>
   <button type="button" class="mdock-ico" data-mdact="close" title="Close panel" aria-label="Close panel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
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
  // Auto-pair: if main sidebar is on old Presets tab ('tone'), switch it to Grade so you never see duplicate Presets!
  if(typeof tab!=='undefined'&&tab==='tone'&&!dockedMap.has('grade')){
   switchAsideToTab('grade');
  }
 }else{
  pn=$('p-'+id);
  if(!pn){notify('Panel not found');return}
  origParent=pn.parentNode;
  origNext=pn.nextSibling;
  pn.classList.add('on','is-popped-pn');
  body.appendChild(pn);
  if(typeof tab!=='undefined'&&tab===id){
   const fallback=id==='grade'?'layers':id==='layers'?'grade':'grade';
   if(!dockedMap.has(fallback))switchAsideToTab(fallback);
  }
 }

 dock.appendChild(col);
 makeHeaderDraggable(col,head);
 makeColResizable(col);
 dockedMap.set(id,{col,pn,origParent,origNext,floating:false});

 head.querySelector('[data-mdact="reset"]')?.addEventListener('click',resetAllPresets);
 head.querySelector('[data-mdact="save"]')?.addEventListener('click',saveCurrentAsUserPreset);
 head.querySelector('[data-mdact="float"]')?.addEventListener('click',()=>toggleFloatPanel(id));
 head.querySelector('[data-mdact="close"]')?.addEventListener('click',()=>closePoppedPanel(id));
 if(startFloating)toggleFloatPanel(id);
 updateSplitBadge();
}

function updateSplitBadge(){
 const cnt=$('split-panel-count');
 if(cnt){
  cnt.textContent=dockedMap.size?String(dockedMap.size):'';
  cnt.hidden=!dockedMap.size;
 }
 $('split-panel-btn')?.classList.toggle('on',dockedMap.size>0);
 document.body.classList.toggle('has-multi-dock',dockedMap.size>0);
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
   PART 4: ORGANIZED PANELS MENU (QUICK LAYOUTS + GROUPED PANELS)
   ===================================================================== */
function buildSplitMenu(){
 const menu=$('split-panel-menu');if(!menu)return;
 menu.innerHTML=`
  <div class="spm-head"><strong>Workspace Layouts</strong><small>Open multiple panels side-by-side</small></div>
  <div class="spm-presets">
   <button type="button" data-wlay="presets-grade" class="${dockedMap.has('presets-browser')&&dockedMap.size===1?'on':''}"><strong>Presets + Grade</strong><small>Lightroom split</small></button>
   <button type="button" data-wlay="layers-grade" class="${dockedMap.has('layers')&&dockedMap.size===1?'on':''}"><strong>Layers + Grade</strong><small>Design split</small></button>
   <button type="button" data-wlay="single" class="${dockedMap.size===0?'on':''}"><strong>Single Panel</strong><small>Default view</small></button>
  </div>
  ${PANEL_GROUPS.map(g=>`
   <div class="spm-sec-lbl">${esc(g.group)}</div>
   <div class="spm-grid">
    ${g.items.map(p=>`<button type="button" data-pop="${p.id}" class="${dockedMap.has(p.id)?'on':''}">${dockedMap.has(p.id)?'✓ ':''}${esc(p.label)}</button>`).join('')}
   </div>
  `).join('')}
 `;
 menu.querySelectorAll('[data-wlay]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const lay=btn.dataset.wlay;
   closeAllPoppedPanels();
   if(lay==='presets-grade'){
    openPoppedPanel('presets-browser');
    switchAsideToTab('grade');
   }else if(lay==='layers-grade'){
    openPoppedPanel('layers');
    switchAsideToTab('grade');
   }
   menu.hidden=true;
  });
 });
 menu.querySelectorAll('[data-pop]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const id=btn.dataset.pop;
   if(dockedMap.has(id))closePoppedPanel(id);
   else openPoppedPanel(id);
   menu.hidden=true;
  });
 });
}

$('split-panel-btn')?.addEventListener('click',e=>{
 e.stopPropagation();
 const menu=$('split-panel-menu');if(!menu)return;
 const willOpen=menu.hidden;
 if(willOpen)buildSplitMenu();
 menu.hidden=!willOpen;
});
document.addEventListener('click',e=>{
 const menu=$('split-panel-menu');
 if(menu&&!menu.hidden&&!e.target.closest('#split-panel-menu')&&!e.target.closest('#split-panel-btn'))menu.hidden=true;
});
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  const menu=$('split-panel-menu');
  if(menu&&!menu.hidden)menu.hidden=true;
  cancelHoverPreview(true);
 }
});

$('popout-presets-btn')?.addEventListener('click',()=>openPoppedPanel('presets-browser'));
$('popout-active-btn')?.addEventListener('click',()=>{
 const curTab=typeof tab!=='undefined'?tab:'grade';
 openPoppedPanel(curTab==='tone'?'presets-browser':curTab,false);
});
$('float-active-btn')?.addEventListener('click',()=>{
 const curTab=typeof tab!=='undefined'?tab:'grade';
 openPoppedPanel(curTab==='tone'?'presets-browser':curTab,true);
});
$('quick-panels-btn')?.addEventListener('click',e=>{
 e.stopPropagation();
 $('split-panel-btn')?.click();
});

window._totoneOpenPanel=openPoppedPanel;
window._totoneOpenPresetsBrowser=()=>openPoppedPanel('presets-browser');

$('file')?.addEventListener('change',()=>{
 thumbSrcCanvas=null;thumbSrcSig='';
 setTimeout(()=>{
  if(pbContainer&&dockedMap.has('presets-browser')){
   const np=pbContainer.querySelector('#lr-pb-nophoto');if(np)np.hidden=!!base;
   const list=pbContainer.querySelector('#lr-pb-list');
   if(list)hydrateVisibleThumbs(list,pbCurrentLookup);
  }
 },450);
});
})();
