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

function applyPresetObject(item){
 if(!base){notify('Open a photo first');return}
 lastAppliedItem=item;
 if(item.reset){
  resetLightroomAndAdj();
  if(blurBgSnap)applyAdaptiveBlurBg({reset:true});
  notify('Reset look');
  return;
 }
 if(item.blurBg){applyAdaptiveBlurBg(item.blurBg);return}
 if(item.gradeId){
  const allCat=document.querySelector('#gp-cats [data-gc="all"]');
  if(allCat&&!allCat.classList.contains('on'))allCat.click();
  const btn=document.querySelector(`#lr-recipes [data-gpid="${item.gradeId}"]`);
  if(btn){
   if($('gp-intensity')){$('gp-intensity').value=String(Math.min(150,Math.max(10,presetStrength)))}
   btn.click();
   notify(`Applied ${item.name}`);return;
  }
 }
 if(item.gmProIdx!==undefined){
  const cards=document.querySelectorAll('#gm-pro-presets .gm-pre-card');
  const btn=cards[item.gmProIdx];
  if(btn){btn.click();notify(`Applied Gradient: ${item.name}`);return}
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
   notify(`Applied Tone: ${tp.n}`);
  }
  return;
 }
 if(item.polId){
  const btn=document.querySelector(`#pol-stock-grid [data-ps="${item.polId}"]`);
  if(btn){btn.click();notify(`Applied Film: ${item.name}`);return}
 }
 if(item.fxId){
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
  notify(`Applied "${item.name}"`);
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
 notify(`Applied ${item.name}`);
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
  </div>
  <div class="lr-pb-list" id="lr-pb-list"></div>
  <div class="lr-pb-foot">
   <label style="margin:0;flex:1">Amount <input type="range" id="lr-pb-amt" min="10" max="150" value="100"><output id="lr-pb-amt-v">100%</output></label>
   <button type="button" id="lr-pb-reset">Reset</button>
  </div>
 `;
 pbContainer=el;

 el.querySelector('.lr-pb-tabs').addEventListener('click',e=>{
  const b=e.target.closest('[data-pbt]');if(!b)return;
  pbTab=b.dataset.pbt;
  renderPresetsBrowser();
 });
 el.querySelector('#lr-pb-search').addEventListener('input',()=>renderPresetsBrowser());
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
  applyPresetObject({reset:true});
  el.querySelectorAll('.lr-pb-item.on').forEach(x=>x.classList.remove('on'));
 });
 return el;
}

function renderPresetsBrowser(){
 if(!pbContainer)return;
 pbContainer.querySelectorAll('.lr-pb-tabs button').forEach(b=>b.classList.toggle('on',b.dataset.pbt===pbTab));
 const list=pbContainer.querySelector('#lr-pb-list');
 const q=(pbContainer.querySelector('#lr-pb-search')?.value||'').trim().toLowerCase();
 if(!list)return;

 if(pbTab==='yours'){
  if(!userPresets.length){
   list.innerHTML=`<div class="lr-pb-empty"><p class="note">No saved presets yet. Grade a photo and click <strong>+</strong> above to save it here.</p><button type="button" class="pri" id="lr-pb-save-first">+ Save Current Look</button></div>`;
   list.querySelector('#lr-pb-save-first')?.addEventListener('click',saveCurrentAsUserPreset);
   return;
  }
  const filtered=userPresets.filter(p=>!q||p.name.toLowerCase().includes(q));
  list.innerHTML=filtered.map((p,i)=>`<div class="lr-pb-user-row"><button type="button" class="lr-pb-item" data-up="${i}">${esc(p.name)}</button><button type="button" class="lr-pb-del" data-updel="${i}" title="Delete preset">x</button></div>`).join('');
  list.querySelectorAll('[data-up]').forEach(b=>b.addEventListener('click',()=>{
   const item=filtered[+b.dataset.up];if(!item)return;
   list.querySelectorAll('.lr-pb-item').forEach(x=>x.classList.toggle('on',x===b));
   applyPresetObject(item);
  }));
  list.querySelectorAll('[data-updel]').forEach(b=>b.addEventListener('click',()=>{
   const idx=userPresets.indexOf(filtered[+b.dataset.updel]);
   if(idx>=0){userPresets.splice(idx,1);saveUserPresets();renderPresetsBrowser()}
  }));
  return;
 }

 const groups=getAllDynamicGroups();
 if(pbTab==='recommended'){
  const recs=[];
  groups.forEach(g=>g.items.forEach(it=>{if(it.rec&&(!q||it.name.toLowerCase().includes(q)||g.title.toLowerCase().includes(q)))recs.push({group:g.title,item:it})}));
  list.innerHTML=recs.length?recs.map((r,idx)=>`<button type="button" class="lr-pb-item${lastAppliedItem?.name===r.item.name?' on':''}" data-reci="${idx}">${r.item.sw?`<i class="lr-pb-sw" style="background:${r.item.sw}"></i>`:''}<span>${esc(r.item.name)}</span><small>${esc(r.group)}</small></button>`).join(''):'<p class="note" style="padding:10px">No matching presets.</p>';
  list.querySelectorAll('[data-reci]').forEach(b=>b.addEventListener('click',()=>{
   const r=recs[+b.dataset.reci];if(!r)return;
   list.querySelectorAll('.lr-pb-item').forEach(x=>x.classList.toggle('on',x===b));
   applyPresetObject(r.item);
  }));
  return;
 }

 // 'all' tab: Lightroom collapsible accordion groups!
 const htmlParts=[];
 const itemLookup=new Map();
 let seq=0;
 groups.forEach(g=>{
  const matched=g.items.filter(it=>!q||it.name.toLowerCase().includes(q)||g.title.toLowerCase().includes(q));
  if(!matched.length)return;
  const isOpen=q?true:pbOpenGroups.has(g.id);
  const rows=matched.map(it=>{
   const key='i'+(seq++);
   itemLookup.set(key,it);
   return `<button type="button" class="lr-pb-item${lastAppliedItem?.name===it.name?' on':''}" data-pbi="${key}">${it.sw?`<i class="lr-pb-sw" style="background:${it.sw}"></i>`:''}<span>${esc(it.name)}</span></button>`;
  }).join('');
  htmlParts.push(`
   <div class="lr-pb-grp${isOpen?' open':''}" data-g="${g.id}">
    <button type="button" class="lr-pb-ghead" data-gtog="${g.id}"><span class="lr-pb-chev"></span><strong>${esc(g.title)}</strong></button>
    <div class="lr-pb-gbody" ${isOpen?'':'hidden'}>${rows}</div>
   </div>
  `);
 });
 list.innerHTML=htmlParts.length?htmlParts.join(''):'<p class="note" style="padding:10px">No matching presets found.</p>';

 list.querySelectorAll('[data-gtog]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const gid=btn.dataset.gtog;
   const grp=btn.closest('.lr-pb-grp');
   const body=grp?.querySelector('.lr-pb-gbody');
   const nowOpen=!(grp?.classList.contains('open'));
   grp?.classList.toggle('open',nowOpen);
   if(body)body.hidden=!nowOpen;
   if(nowOpen)pbOpenGroups.add(gid);else pbOpenGroups.delete(gid);
  });
 });
 list.querySelectorAll('[data-pbi]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const it=itemLookup.get(btn.dataset.pbi);if(!it)return;
   list.querySelectorAll('.lr-pb-item').forEach(x=>x.classList.toggle('on',x===btn));
   applyPresetObject(it);
  });
 });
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

function toggleFloatPanel(id){
 const entry=dockedMap.get(id);if(!entry)return;
 const dock=ensureMultiDock();if(!dock)return;
 entry.floating=!entry.floating;
 const btn=entry.col.querySelector('[data-mdact="float"]');
 if(entry.floating){
  entry.col.classList.add('is-float');
  entry.col.style.zIndex=String(++floatZ);
  const offset=dockedMap.size*22;
  entry.col.style.left=Math.max(60,window.innerWidth-660-offset)+'px';
  entry.col.style.top=(62+offset)+'px';
  document.body.appendChild(entry.col);
  if(btn)btn.textContent='Dock';
 }else{
  entry.col.classList.remove('is-float');
  entry.col.style.left='';entry.col.style.top='';entry.col.style.zIndex='';
  dock.appendChild(entry.col);
  if(btn)btn.textContent='Float';
 }
}

function openPoppedPanel(id){
 if(dockedMap.has(id)){
  // Flash existing open panel so user sees it immediately
  const col=dockedMap.get(id).col;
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
 makeHeaderDraggable(col,head);
 dockedMap.set(id,{col,pn,origParent,origNext,floating:false});

 head.querySelector('[data-mdact="save"]')?.addEventListener('click',saveCurrentAsUserPreset);
 head.querySelector('[data-mdact="float"]')?.addEventListener('click',()=>toggleFloatPanel(id));
 head.querySelector('[data-mdact="close"]')?.addEventListener('click',()=>closePoppedPanel(id));
 updateSplitBadge();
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
   PART 4: WIRE UI TRIGGERS (HEADER SPLIT MENU + PRESETS POP-OUT + CTRL+K)
   ===================================================================== */
function buildSplitMenu(){
 const menu=$('split-panel-menu');if(!menu)return;
 menu.innerHTML=`
  <div class="spm-head"><strong>Open Panel Side-by-Side</strong><small>Stack multiple panels at once</small></div>
  <div class="spm-grid">
   ${PANEL_CATALOG.map(p=>`<button type="button" data-pop="${p.id}" class="${dockedMap.has(p.id)?'on':''}">${esc(p.label)}</button>`).join('')}
  </div>
  ${dockedMap.size?'<div class="bar" style="margin:6px 0 0"><button type="button" id="spm-close-all" style="flex:1">Close All Extra Panels</button></div>':''}
 `;
 menu.querySelectorAll('[data-pop]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const id=btn.dataset.pop;
   if(dockedMap.has(id))closePoppedPanel(id);
   else openPoppedPanel(id);
   menu.hidden=true;
  });
 });
 menu.querySelector('#spm-close-all')?.addEventListener('click',()=>{
  [...dockedMap.keys()].forEach(k=>closePoppedPanel(k));
  menu.hidden=true;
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
 if(e.key==='Escape'){const menu=$('split-panel-menu');if(menu&&!menu.hidden)menu.hidden=true}
});

$('popout-presets-btn')?.addEventListener('click',()=>openPoppedPanel('presets-browser'));
$('popout-active-btn')?.addEventListener('click',()=>{
 const curTab=typeof tab!=='undefined'?tab:'grade';
 if(curTab==='tone')openPoppedPanel('presets-browser');
 else openPoppedPanel(curTab);
});

window._totoneOpenPanel=openPoppedPanel;
window._totoneOpenPresetsBrowser=()=>openPoppedPanel('presets-browser');
})();
