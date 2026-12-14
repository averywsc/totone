/* ============================================================================
   Totone Products, Mockups, Recolor & Metallic Studio (v16.6.0)
   100% Local Offline Canvas Engine:
   - 8 Studio-Lit Product Mockups (T-Shirt, Hoodie, Mug with cylindrical wrap,
     Framed Poster with glass glare, Canvas Tote, Phone Case, Cap, Die-Cut Sticker)
   - Direct Drag-to-Position & Wheel-to-Scale Interactive Mockup Stage
   - Interactive HSL Recolor Brush (preserves shadows/folds), Eyedropper Selective
     Color Swap, and Brand Duotone Recolor
   - Procedural Metallic & Foil Shader Engine (24K Gold, Brushed Silver, Liquid
     Chrome, Rose Gold, Holographic Prism, Antique Brass, Matte Gunmetal) with
     3D Alpha/Edge Bevel Embossing
   ============================================================================ */
(function(){
'use strict';

const $=id=>document.getElementById(id);
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const notify=(m,ms=1600)=>{if(typeof showToast==='function')showToast(m,ms)};

function hexToRgb(hex){
 const h=String(hex||'#ffffff').replace('#','').trim();
 const n=parseInt(h.length===3?h.split('').map(c=>c+c).join(''):h,16);
 if(Number.isNaN(n))return [255,255,255];
 return [(n>>16)&255,(n>>8)&255,n&255];
}
function rgbToHex(r,g,b){
 return '#'+[r,g,b].map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
}
function rgbToHsl(r,g,b){
 r/=255;g/=255;b/=255;
 const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2;
 let h=0,s=0;
 if(max!==min){
  const d=max-min;
  s=l>0.5?d/(2-max-min):d/(max+min);
  switch(max){
   case r:h=(g-b)/d+(g<b?6:0);break;
   case g:h=(b-r)/d+2;break;
   case b:h=(r-g)/d+4;break;
  }
  h/=6;
 }
 return [h,s,l];
}
function hslToRgb(h,s,l){
 h=((h%1)+1)%1;
 if(s===0){const v=Math.round(l*255);return [v,v,v]}
 const q=l<0.5?l*(1+s):l+s-l*s,p=2*l-q;
 const f=t=>{
  if(t<0)t+=1;if(t>1)t-=1;
  if(t<1/6)return p+(q-p)*6*t;
  if(t<1/2)return q;
  if(t<2/3)return p+(q-p)*(2/3-t)*6;
  return p;
 };
 return [Math.round(f(h+1/3)*255),Math.round(f(h)*255),Math.round(f(h-1/3)*255)];
}
function shiftColor(hex,amt){
 const [r,g,b]=hexToRgb(hex);
 return `rgb(${clamp(Math.round(r+amt),0,255)},${clamp(Math.round(g+amt),0,255)},${clamp(Math.round(b+amt),0,255)})`;
}
function makeCv(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}

/* ============================================================================
   1. STATE & CURATED PRESETS
   ============================================================================ */
const PRODUCTS=[
 {id:'tshirt',  name:'T-Shirt',    sub:'Heavyweight Tee'},
 {id:'hoodie',  name:'Hoodie',     sub:'Boxy Pullover'},
 {id:'mug',     name:'Coffee Mug', sub:'3D Ceramic Wrap'},
 {id:'poster',  name:'Poster',     sub:'Museum Frame'},
 {id:'tote',    name:'Tote Bag',   sub:'Woven Cotton'},
 {id:'phone',   name:'Phone Case', sub:'Matte Snap'},
 {id:'cap',     name:'Cap',        sub:'Embroidered Patch'},
 {id:'sticker', name:'Sticker',    sub:'Die-Cut Vinyl'}
];

const GARMENT_SWATCHES=[
 {name:'Obsidian',   hex:'#17181c'},
 {name:'Heavy Cream',hex:'#ece5d5'},
 {name:'Bone White', hex:'#f6f6f4'},
 {name:'Washed Navy',hex:'#222e42'},
 {name:'Forest Pine',hex:'#1f3a2e'},
 {name:'Heather',    hex:'#9b9ea6'},
 {name:'Terracotta', hex:'#a84b36'},
 {name:'Sage',       hex:'#7b8d7e'},
 {name:'Slate Blue', hex:'#455d78'}
];

const METALS=[
 {id:'gold',    name:'24K Gold Foil',   stops:['#5c3d0c','#c8962e','#fff0a8','#d49e32','#6e480d','#f7dc7e'], grain:0.22, sat:1.0},
 {id:'silver',  name:'Brushed Silver',  stops:['#565a62','#b8bec8','#f4f7fb','#949ba6','#5d626b','#e5eaf2'], grain:0.42, sat:0.05},
 {id:'chrome',  name:'Liquid Chrome',   stops:['#141820','#e8eef8','#242c38','#ffffff','#404a5c','#cfd9e8'], grain:0.06, sat:0.12},
 {id:'rosegold',name:'Rose Gold',       stops:['#6a3832','#cf8c7e','#ffe3d8','#c4796c','#723c36','#f4c0b2'], grain:0.24, sat:0.85},
 {id:'holo',    name:'Holographic',     stops:['#ff7ad9','#72f2ff','#ffe97d','#9f8cff','#6dffb8','#ff85b3'], grain:0.15, sat:1.25},
 {id:'brass',   name:'Antique Brass',   stops:['#483614','#a37d32','#ebd28c','#856422','#3f2f12','#ccb064'], grain:0.35, sat:0.8},
 {id:'gunmetal',name:'Matte Gunmetal',  stops:['#171a20','#3e4552','#697282','#2b303a','#13161b','#515a68'], grain:0.32, sat:0.08}
];

const DUOTONES=[
 {id:'obsidian-gold', name:'Obsidian Gold',   dark:'#141210', light:'#f2cf7c'},
 {id:'cobalt-paper',  name:'Cobalt Studio',   dark:'#10265c', light:'#f2efe6'},
 {id:'terracotta',    name:'Terracotta Warm', dark:'#3d1912', light:'#f2b385'},
 {id:'acid-noir',     name:'Acid Noir',       dark:'#111413', light:'#d2ff4d'},
 {id:'cyber-cyan',    name:'Cyber Cyan',      dark:'#0b1726', light:'#66e8ff'},
 {id:'editorial-ink', name:'Editorial Ink',   dark:'#1c1b1a', light:'#f4f2ec'}
];

const state={
 subtab:'mockups',
 product:'tshirt',
 color:'#17181c',
 backdrop:'dark',
 finish:'screen',
 scale:58,
 ox:0,
 oy:0,
 rot:0,
 opacity:96,
 folds:65,
 gloss:45,
 artCv:null,
 artSource:'auto',
 dragging:false,
 dragStartX:0,
 dragStartY:0,
 dragOrigOx:0,
 dragOrigOy:0,
 // Recolor
 brushOn:false,
 brushColor:'#c94c38',
 brushSize:48,
 brushSoft:70,
 brushStrength:85,
 brushMode:'color',
 swapTarget:'#3a6ea5',
 swapReplace:'#d9534f',
 swapTol:34,
 swapFeather:22,
 swapKeepLuma:true,
 eyedropActive:false,
 duoDark:'#141210',
 duoLight:'#f2cf7c',
 // Metallic
 metalId:'gold',
 metalTarget:'alpha', // 'alpha' | 'full'
 metalAngle:35,
 metalContrast:72,
 metalGrain:35,
 metalBevel:48,
 metalOpacity:92
};

/* ---------- Artwork Capture / Sample Studio Graphic ---------- */
function buildSampleArtwork(){
 const c=makeCv(760,760),g=c.getContext('2d');
 g.clearRect(0,0,760,760);
 // Sleek minimalist monochrome + geometric streetwear/editorial emblem
 g.save();
 g.translate(380,380);
 g.strokeStyle='#f5f3ee';g.lineWidth=14;
 g.beginPath();g.arc(0,0,260,0,Math.PI*2);g.stroke();
 g.lineWidth=4;g.setLineDash([12,10]);
 g.beginPath();g.arc(0,0,224,0,Math.PI*2);g.stroke();
 g.setLineDash([]);
 // Aperture blades motif
 for(let i=0;i<6;i++){
  g.save();g.rotate(i*Math.PI/3);
  g.strokeStyle='#f5f3ee';g.lineWidth=10;
  g.beginPath();g.moveTo(0,-145);g.lineTo(95,-45);g.stroke();
  g.restore();
 }
 g.fillStyle='#f5f3ee';
 g.font='700 108px "Satoshi","Instrument Sans",system-ui,sans-serif';
 g.textAlign='center';g.textBaseline='middle';
 g.fillText('TOTONE',0,8);
 g.font='600 28px "JetBrains Mono",monospace';
 g.fillStyle='rgba(245,243,238,0.85)';
 g.fillText('ATELIER EDITION · 01',0,110);
 g.restore();
 return c;
}

function captureActiveArtwork(){
 // Grab active layer if it has alpha transparency, otherwise grab the full composited canvas
 if(typeof active!=='undefined'&&active&&active.cv){
  const c=makeCv(active.cv.width,active.cv.height);
  c.getContext('2d').drawImage(active.cv,0,0);
  state.artCv=c;state.artSource='layer';
  return c;
 }
 const mainCv=$('c');
 if(mainCv&&mainCv.width>0&&mainCv.height>0&&typeof base!=='undefined'&&base){
  const c=makeCv(mainCv.width,mainCv.height);
  c.getContext('2d').drawImage(mainCv,0,0);
  state.artCv=c;state.artSource='canvas';
  return c;
 }
 if(!state.artCv)state.artCv=buildSampleArtwork();
 return state.artCv;
}

/* ============================================================================
   2. PROCEDURAL METALLIC & FOIL SHADER ENGINE
   ============================================================================ */
function renderMetallicTexture(w,h,metalId,angleDeg,contrastPct,grainPct){
 const m=METALS.find(x=>x.id===metalId)||METALS[0];
 const cv=makeCv(w,h),g=cv.getContext('2d');
 const rad=(angleDeg*Math.PI)/180;
 const dx=Math.cos(rad)*w*0.65,dy=Math.sin(rad)*h*0.65;
 const gr=g.createLinearGradient(w/2-dx,h/2-dy,w/2+dx,h/2+dy);
 m.stops.forEach((col,i)=>gr.addColorStop(i/(m.stops.length-1),col));
 g.fillStyle=gr;
 g.fillRect(0,0,w,h);

 // Cross-specular studio reflection band for liquid / metallic depth
 const band=g.createLinearGradient(w/2-dy,h/2+dx,w/2+dy,h/2-dx);
 const cAlpha=clamp(contrastPct/100,0.1,1)*0.48;
 band.addColorStop(0,'rgba(0,0,0,'+(cAlpha*0.7).toFixed(3)+')');
 band.addColorStop(0.28,'rgba(255,255,255,'+cAlpha.toFixed(3)+')');
 band.addColorStop(0.50,'rgba(0,0,0,'+(cAlpha*0.45).toFixed(3)+')');
 band.addColorStop(0.74,'rgba(255,255,255,'+(cAlpha*0.85).toFixed(3)+')');
 band.addColorStop(1,'rgba(0,0,0,'+(cAlpha*0.6).toFixed(3)+')');
 g.globalCompositeOperation='overlay';
 g.fillStyle=band;g.fillRect(0,0,w,h);
 g.globalCompositeOperation='source-over';

 // Fine anisotropic brushed lines & foil micro-flake grain
 const gAmt=(grainPct/100)*0.9+m.grain*0.45;
 if(gAmt>0.03){
  const lines=Math.min(480,Math.round(h*0.55));
  let s=12345;
  const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
  g.save();
  g.translate(w/2,h/2);g.rotate(rad);g.translate(-w/2,-h/2);
  for(let i=0;i<lines;i++){
   const y=(rnd()*h*1.4)-h*0.2;
   const dark=rnd()>0.5;
   g.strokeStyle=dark?`rgba(0,0,0,${(gAmt*0.14*rnd()).toFixed(3)})`:`rgba(255,255,255,${(gAmt*0.18*rnd()).toFixed(3)})`;
   g.lineWidth=1+rnd()*1.5;
   g.beginPath();g.moveTo(-w*0.2,y);g.lineTo(w*1.2,y);g.stroke();
  }
  // Micro foil sparkles for Gold / Holo / Rose Gold
  if(metalId==='gold'||metalId==='holo'||metalId==='rosegold'){
   const sparks=Math.round(280*gAmt);
   for(let i=0;i<sparks;i++){
    const sx=rnd()*w,sy=rnd()*h;
    g.fillStyle=`rgba(255,255,255,${(0.18+rnd()*0.38).toFixed(3)})`;
    g.fillRect(sx,sy,1.5+rnd()*2,1.5+rnd()*2);
   }
  }
  g.restore();
 }
 return cv;
}

function renderMetallicOnSource(srcCv,metalId,angleDeg,contrastPct,grainPct,bevelPct){
 const w=srcCv.width,h=srcCv.height;
 const out=makeCv(w,h),g=out.getContext('2d');
 const tex=renderMetallicTexture(w,h,metalId,angleDeg,contrastPct,grainPct);
 g.drawImage(srcCv,0,0);
 g.globalCompositeOperation='source-in';
 g.drawImage(tex,0,0);
 // Optional 3D Embossed Bevel edge highlight + shadow
 if(bevelPct>2){
  const bOff=Math.max(1,Math.round(Math.min(w,h)*0.0045*(bevelPct/50)));
  const hi=makeCv(w,h),hg=hi.getContext('2d');
  hg.drawImage(srcCv,0,0);
  hg.globalCompositeOperation='source-out';
  hg.drawImage(srcCv,bOff,bOff);
  hg.globalCompositeOperation='source-in';
  hg.fillStyle=`rgba(255,255,255,${(0.55*(bevelPct/100)).toFixed(3)})`;
  hg.fillRect(0,0,w,h);

  const sh=makeCv(w,h),sg=sh.getContext('2d');
  sg.drawImage(srcCv,0,0);
  sg.globalCompositeOperation='source-out';
  sg.drawImage(srcCv,-bOff,-bOff);
  sg.globalCompositeOperation='source-in';
  sg.fillStyle=`rgba(0,0,0,${(0.58*(bevelPct/100)).toFixed(3)})`;
  sg.fillRect(0,0,w,h);

  g.globalCompositeOperation='source-atop';
  g.drawImage(hi,0,0);
  g.drawImage(sh,0,0);
 }
 g.globalCompositeOperation='source-over';
 return out;
}

/* ============================================================================
   3. STUDIO-LIT PRODUCT MOCKUP RENDERER (8 High-Craft Products)
   ============================================================================ */
function drawBackdrop(g,w,h,kind){
 if(kind==='transparent'){g.clearRect(0,0,w,h);return}
 if(kind==='dark'){
  const bg=g.createRadialGradient(w*0.5,h*0.36,w*0.06,w*0.5,h*0.5,w*0.82);
  bg.addColorStop(0,'#282b33');bg.addColorStop(0.55,'#15171c');bg.addColorStop(1,'#0b0c0f');
  g.fillStyle=bg;g.fillRect(0,0,w,h);
 }else if(kind==='plaster'){
  const bg=g.createRadialGradient(w*0.45,h*0.3,w*0.05,w*0.5,h*0.5,w*0.82);
  bg.addColorStop(0,'#efe8dc');bg.addColorStop(0.65,'#dcd2c2');bg.addColorStop(1,'#bfb3a0');
  g.fillStyle=bg;g.fillRect(0,0,w,h);
 }else if(kind==='concrete'){
  const bg=g.createRadialGradient(w*0.5,h*0.35,w*0.08,w*0.5,h*0.5,w*0.8);
  bg.addColorStop(0,'#989ca3');bg.addColorStop(0.65,'#6f747c');bg.addColorStop(1,'#4d5158');
  g.fillStyle=bg;g.fillRect(0,0,w,h);
 }else if(kind==='daylight'){
  const bg=g.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,'#f7f8fa');bg.addColorStop(1,'#dfe4ec');
  g.fillStyle=bg;g.fillRect(0,0,w,h);
 }
 // Subtle studio floor shadow plane
 const fl=g.createRadialGradient(w*0.5,h*0.86,w*0.04,w*0.5,h*0.86,w*0.44);
 fl.addColorStop(0,'rgba(0,0,0,0.34)');fl.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=fl;g.fillRect(0,h*0.62,w,h*0.38);
}

function buildPreparedArtwork(artCv,finish){
 if(!artCv)return buildSampleArtwork();
 if(finish==='gold-foil')return renderMetallicOnSource(artCv,'gold',32,78,28,55);
 if(finish==='chrome-foil')return renderMetallicOnSource(artCv,'chrome',28,88,12,62);
 if(finish==='distressed'){
  const c=makeCv(artCv.width,artCv.height),g=c.getContext('2d');
  g.drawImage(artCv,0,0);
  // Subtle vintage crackle / print wear knockouts
  g.globalCompositeOperation='destination-out';
  let s=55123;
  const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
  for(let i=0;i<650;i++){
   g.fillStyle=`rgba(0,0,0,${(0.18+rnd()*0.42).toFixed(2)})`;
   g.fillRect(rnd()*c.width,rnd()*c.height,1.5+rnd()*5,1+rnd()*2.5);
  }
  g.globalCompositeOperation='source-over';
  return c;
 }
 if(finish==='embroidered'){
  const c=makeCv(artCv.width,artCv.height),g=c.getContext('2d');
  g.drawImage(artCv,0,0);
  g.globalCompositeOperation='source-atop';
  // Diagonal satin stitch texture
  g.strokeStyle='rgba(255,255,255,0.16)';g.lineWidth=1.5;
  for(let i=-c.height;i<c.width+c.height;i+=5){
   g.beginPath();g.moveTo(i,0);g.lineTo(i-c.height*0.45,c.height);g.stroke();
  }
  g.strokeStyle='rgba(0,0,0,0.16)';
  for(let i=-c.height+2;i<c.width+c.height;i+=5){
   g.beginPath();g.moveTo(i,0);g.lineTo(i-c.height*0.45,c.height);g.stroke();
  }
  g.globalCompositeOperation='source-over';
  return c;
 }
 return artCv;
}

function drawClothFoldsOverlay(g,w,h,strength){
 const s=clamp(strength/100,0,1);
 if(s<=0.01)return;
 g.save();
 // Soft studio directional highlight + organic drapery folds
 const topLight=g.createLinearGradient(0,h*0.1,w,h*0.9);
 topLight.addColorStop(0,`rgba(255,255,255,${(0.16*s).toFixed(3)})`);
 topLight.addColorStop(0.45,'rgba(255,255,255,0)');
 topLight.addColorStop(1,`rgba(0,0,0,${(0.32*s).toFixed(3)})`);
 g.fillStyle=topLight;g.fillRect(0,0,w,h);

 // Vertical organic fabric crease waves
 const folds=[
  {x:0.28,w:0.08,a:0.15},
  {x:0.43,w:0.06,a:0.11},
  {x:0.59,w:0.07,a:0.13},
  {x:0.74,w:0.09,a:0.17}
 ];
 folds.forEach(f=>{
  const fx=w*f.x,fw=w*f.w;
  const fg=g.createLinearGradient(fx-fw,0,fx+fw,0);
  fg.addColorStop(0,'rgba(0,0,0,0)');
  fg.addColorStop(0.38,`rgba(0,0,0,${(f.a*s).toFixed(3)})`);
  fg.addColorStop(0.55,`rgba(255,255,255,${(f.a*0.55*s).toFixed(3)})`);
  fg.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=fg;g.fillRect(fx-fw,0,fw*2,h);
 });
 g.restore();
}

function drawFabricMicroWeave(g,w,h,alpha=0.045){
 g.save();
 g.fillStyle=`rgba(255,255,255,${alpha})`;
 for(let y=0;y<h;y+=4)g.fillRect(0,y,w,1);
 g.fillStyle=`rgba(0,0,0,${alpha*1.1})`;
 for(let x=0;x<w;x+=4)g.fillRect(x,0,1,h);
 g.restore();
}

function drawPlacedArtwork(g,art,cx,cy,boxW,boxH,opts){
 const aspect=art.width/Math.max(1,art.height);
 const sc=opts.scale/100;
 let dw=boxW*sc,dh=dw/aspect;
 if(dh>boxH*sc*1.35){dh=boxH*sc*1.35;dw=dh*aspect}
 const dx=cx+(opts.ox/100)*boxW*0.55;
 const dy=cy+(opts.oy/100)*boxH*0.55;
 g.save();
 g.translate(dx,dy);
 g.rotate((opts.rot*Math.PI)/180);
 g.globalAlpha=clamp(opts.opacity/100,0.05,1);
 if(opts.finish==='screen'){
  // Soft realistic ink integration over fabric
  g.globalCompositeOperation='source-over';
 }
 if(opts.finish==='embroidered'){
  g.shadowColor='rgba(0,0,0,0.35)';g.shadowBlur=4;g.shadowOffsetY=2;
 }
 g.drawImage(art,-dw/2,-dh/2,dw,dh);
 g.restore();
}

/* --- Individual Product Silhouette & Lighting Renderers (Normalized 1000x1000 coord space) --- */
function renderProductMockup(size=1024){
 const cv=makeCv(size,size),g=cv.getContext('2d');
 drawBackdrop(g,size,size,state.backdrop);
 const art=buildPreparedArtwork(state.artCv||captureActiveArtwork(),state.finish);
 const s=size/1000;
 g.save();
 g.scale(s,s);

 const col=state.color;
 const [cr,cg,cb]=hexToRgb(col);
 const isDark=(cr*0.299+cg*0.587+cb*0.114)<110;
 const seamCol=isDark?'rgba(255,255,255,0.12)':'rgba(0,0,0,0.14)';

 if(state.product==='tshirt'||state.product==='hoodie'){
  const isHoodie=state.product==='hoodie';
  const body=new Path2D();
  if(!isHoodie){
   // Heavyweight Boxy T-Shirt Silhouette
   body.moveTo(395,126);
   body.quadraticCurveTo(500,175,605,126); // collar opening
   body.lineTo(742,162); // right shoulder
   body.lineTo(902,330); // right sleeve outer
   body.lineTo(792,438); // right cuff
   body.lineTo(724,358); // right armpit
   body.lineTo(732,872); // right torso
   body.quadraticCurveTo(500,892,268,872); // bottom hem
   body.lineTo(276,358); // left armpit
   body.lineTo(208,438); // left cuff
   body.lineTo(98,330);  // left sleeve outer
   body.lineTo(258,162); // left shoulder
   body.closePath();
  }else{
   // Boxy Pullover Hoodie Silhouette
   body.moveTo(368,176);
   body.quadraticCurveTo(500,224,632,176);
   body.lineTo(748,214);
   body.lineTo(896,520);
   body.lineTo(848,798);
   body.lineTo(746,796);
   body.lineTo(734,462);
   body.lineTo(732,866);
   body.quadraticCurveTo(500,884,268,866);
   body.lineTo(266,462);
   body.lineTo(254,796);
   body.lineTo(152,798);
   body.lineTo(104,520);
   body.lineTo(252,214);
   body.closePath();
  }

  // Soft studio drop shadow behind garment
  g.save();
  g.shadowColor='rgba(0,0,0,0.48)';g.shadowBlur=48;g.shadowOffsetY=26;
  g.fillStyle=col;g.fill(body);
  g.restore();

  // Clip strictly inside garment silhouette
  g.save();
  g.clip(body);
  // Subtle 3D cylindrical torso gradient
  const bodyGrad=g.createLinearGradient(160,0,840,0);
  bodyGrad.addColorStop(0,shiftColor(col,-28));
  bodyGrad.addColorStop(0.24,shiftColor(col,8));
  bodyGrad.addColorStop(0.52,shiftColor(col,16));
  bodyGrad.addColorStop(0.80,shiftColor(col,-6));
  bodyGrad.addColorStop(1,shiftColor(col,-34));
  g.fillStyle=bodyGrad;g.fillRect(0,0,1000,1000);
  drawFabricMicroWeave(g,1000,1000,isDark?0.03:0.045);

  // Place artwork cleanly on chest!
  drawPlacedArtwork(g,art,500,isHoodie?465:445,390,410,state);

  // Shade BOTH garment AND artwork together with realistic cloth folds!
  drawClothFoldsOverlay(g,1000,1000,state.folds);

  // Realistic collar rib, sleeve seams, hem stitching & hoodie kangaroo pocket
  g.strokeStyle=seamCol;g.lineWidth=2.5;
  if(!isHoodie){
   // Ribbed crew neck band
   g.fillStyle=shiftColor(col,-18);
   g.beginPath();g.moveTo(372,118);g.quadraticCurveTo(500,196,628,118);g.lineTo(605,126);g.quadraticCurveTo(500,175,395,126);g.closePath();g.fill();
   g.strokeStyle=seamCol;g.lineWidth=3;
   g.beginPath();g.moveTo(374,132);g.quadraticCurveTo(500,206,626,132);g.stroke();
   // Shoulder & bottom double stitch
   g.setLineDash([6,4]);
   g.beginPath();g.moveTo(270,846);g.quadraticCurveTo(500,866,730,846);g.stroke();
   g.setLineDash([]);
  }else{
   // Ribbed waist hem
   g.fillStyle=shiftColor(col,-12);
   g.fillRect(260,806,480,82);
   g.strokeStyle=seamCol;g.lineWidth=2;
   for(let rx=275;rx<725;rx+=11){g.beginPath();g.moveTo(rx,808);g.lineTo(rx,880);g.stroke()}
   // Kangaroo front pocket
   g.fillStyle=shiftColor(col,-8);
   g.beginPath();g.moveTo(352,630);g.lineTo(648,630);g.lineTo(686,796);g.lineTo(314,796);g.closePath();g.fill();
   g.strokeStyle=seamCol;g.lineWidth=2.5;g.stroke();
   // Drawstrings
   g.strokeStyle=isDark?'rgba(235,235,240,0.55)':'rgba(30,30,36,0.45)';
   g.lineWidth=7;g.lineCap='round';
   g.beginPath();g.moveTo(454,230);g.quadraticCurveTo(446,315,450,378);g.stroke();
   g.beginPath();g.moveTo(546,230);g.quadraticCurveTo(554,315,550,378);g.stroke();
  }
  g.restore();

  // Hoodie upper hood drape drawn cleanly behind/over collar
  if(isHoodie){
   g.save();
   g.fillStyle=shiftColor(col,-14);
   g.beginPath();
   g.moveTo(358,195);
   g.quadraticCurveTo(332,76,500,66);
   g.quadraticCurveTo(668,76,642,195);
   g.quadraticCurveTo(500,256,358,195);
   g.closePath();g.fill();
   // Inner hood shadow cavity
   const hc=g.createRadialGradient(500,140,18,500,160,128);
   hc.addColorStop(0,shiftColor(col,-54));hc.addColorStop(1,shiftColor(col,-18));
   g.fillStyle=hc;
   g.beginPath();g.ellipse(500,152,102,62,0,0,Math.PI*2);g.fill();
   g.strokeStyle=seamCol;g.lineWidth=2.5;g.stroke();
   g.restore();
  }

 }else if(state.product==='mug'){
  // 11oz Glossy Ceramic Coffee Mug with TRUE Cylindrical Horizontal Wrap!
  const mx=215,my=245,mw=460,mh=540;
  // Ceramic Handle on right
  g.save();
  g.shadowColor='rgba(0,0,0,0.42)';g.shadowBlur=32;g.shadowOffsetY=18;
  g.strokeStyle=shiftColor(col,-6);g.lineWidth=54;g.lineCap='round';
  g.beginPath();
  g.moveTo(mx+mw-12,my+102);
  g.bezierCurveTo(mx+mw+185,my+88,mx+mw+185,my+428,mx+mw-12,my+420);
  g.stroke();
  g.shadowColor='transparent';
  g.strokeStyle='rgba(255,255,255,0.22)';g.lineWidth=12;
  g.beginPath();
  g.moveTo(mx+mw+6,my+102);
  g.bezierCurveTo(mx+mw+165,my+96,mx+mw+165,my+412,mx+mw+6,my+414);
  g.stroke();
  g.restore();

  // Mug cylindrical body silhouette
  const mugPath=new Path2D();
  mugPath.moveTo(mx,my+28);
  mugPath.quadraticCurveTo(mx+mw/2,my+66,mx+mw,my+28);
  mugPath.lineTo(mx+mw,my+mh-28);
  mugPath.quadraticCurveTo(mx+mw/2,my+mh+26,mx,my+mh-28);
  mugPath.closePath();

  g.save();
  g.shadowColor='rgba(0,0,0,0.46)';g.shadowBlur=44;g.shadowOffsetY=28;
  g.fillStyle=col;g.fill(mugPath);
  g.restore();

  g.save();
  g.clip(mugPath);
  // Cylindrical ceramic studio shading
  const cgGrad=g.createLinearGradient(mx,0,mx+mw,0);
  cgGrad.addColorStop(0,shiftColor(col,-42));
  cgGrad.addColorStop(0.18,shiftColor(col,18));
  cgGrad.addColorStop(0.36,shiftColor(col,34));
  cgGrad.addColorStop(0.68,shiftColor(col,-4));
  cgGrad.addColorStop(0.90,shiftColor(col,-36));
  cgGrad.addColorStop(1,shiftColor(col,-54));
  g.fillStyle=cgGrad;g.fillRect(mx,my,mw,mh+40);

  // Cylindrical 3D Wrap: slice artwork into 56 vertical strips with foreshortening & curve!
  const flat=makeCv(520,520),fg=flat.getContext('2d');
  drawPlacedArtwork(fg,art,260,260,360,360,state);
  const strips=64;
  const wrapW=mw*0.86,wrapX0=mx+(mw-wrapW)/2,wrapY0=my+88,wrapH=mh-165;
  for(let i=0;i<strips;i++){
   const u0=i/strips,u1=(i+1)/strips,um=(u0+u1)/2;
   const ang=(um-0.5)*Math.PI*0.88;
   const x0=mx+mw/2+Math.sin((u0-0.5)*Math.PI*0.88)*(mw*0.48);
   const x1=mx+mw/2+Math.sin((u1-0.5)*Math.PI*0.88)*(mw*0.48);
   const curveY=Math.cos(ang)*16-16;
   g.drawImage(flat,u0*520,0,(u1-u0)*520,520,x0,wrapY0+curveY,Math.max(1.2,x1-x0+0.6),wrapH);
  }

  // Glossy ceramic specular reflection strips + cylindrical shadow pass
  const gls=clamp(state.gloss/100,0,1);
  const spec=g.createLinearGradient(mx,0,mx+mw,0);
  spec.addColorStop(0,'rgba(0,0,0,0.42)');
  spec.addColorStop(0.16,'rgba(255,255,255,'+(0.05*gls).toFixed(3)+')');
  spec.addColorStop(0.24,'rgba(255,255,255,'+(0.52*gls).toFixed(3)+')');
  spec.addColorStop(0.32,'rgba(255,255,255,'+(0.08*gls).toFixed(3)+')');
  spec.addColorStop(0.74,'rgba(0,0,0,0.06)');
  spec.addColorStop(0.88,'rgba(255,255,255,'+(0.16*gls).toFixed(3)+')');
  spec.addColorStop(1,'rgba(0,0,0,0.48)');
  g.fillStyle=spec;g.fillRect(mx,my,mw,mh+40);
  g.restore();

  // Top ceramic rim + hollow coffee interior
  g.save();
  g.fillStyle=shiftColor(col,16);
  g.beginPath();g.ellipse(mx+mw/2,my+28,mw/2,36,0,0,Math.PI*2);g.fill();
  const inner=g.createRadialGradient(mx+mw/2,my+36,12,mx+mw/2,my+28,mw*0.48);
  inner.addColorStop(0,shiftColor(col,-65));inner.addColorStop(1,shiftColor(col,-22));
  g.fillStyle=inner;
  g.beginPath();g.ellipse(mx+mw/2,my+28,mw/2-14,25,0,0,Math.PI*2);g.fill();
  g.restore();

 }else if(state.product==='poster'){
  // Museum Gallery Framed Poster with Archival Mat & Diagonal Glass Glare!
  const fx=175,fy=105,fw=650,fh=790,bezel=32,mat=56;
  g.save();
  g.shadowColor='rgba(0,0,0,0.52)';g.shadowBlur=54;g.shadowOffsetY=32;g.shadowOffsetX=10;
  g.fillStyle=col;g.fillRect(fx,fy,fw,fh);
  g.restore();

  // Beveled frame sheen
  const fgr=g.createLinearGradient(fx,fy,fx+fw,fy+fh);
  fgr.addColorStop(0,'rgba(255,255,255,0.18)');fgr.addColorStop(0.5,'rgba(255,255,255,0)');fgr.addColorStop(1,'rgba(0,0,0,0.3)');
  g.fillStyle=fgr;g.fillRect(fx,fy,fw,fh);

  // Archival off-white museum mat board
  const mx=fx+bezel,my=fy+bezel,mw=fw-bezel*2,mh=fh-bezel*2;
  g.fillStyle='#f4f1e8';g.fillRect(mx,my,mw,mh);
  // Subtle inner bezel shadow on mat
  g.strokeStyle='rgba(0,0,0,0.22)';g.lineWidth=4;g.strokeRect(mx+2,my+2,mw-4,mh-4);

  // Artwork recessed opening
  const ax=mx+mat,ay=my+mat,aw=mw-mat*2,ah=mh-mat*2;
  g.save();
  g.beginPath();g.rect(ax,ay,aw,ah);g.clip();
  g.fillStyle='#191a1f';g.fillRect(ax,ay,aw,ah);
  drawPlacedArtwork(g,art,ax+aw/2,ay+ah/2,aw*1.25,ah*1.25,state);
  g.restore();
  // Recessed mat window bevel
  g.strokeStyle='rgba(0,0,0,0.28)';g.lineWidth=3;g.strokeRect(ax,ay,aw,ah);

  // Realistic Diagonal Gallery Glass Reflection Glare!
  const gls=clamp(state.gloss/100,0,1);
  if(gls>0.02){
   g.save();
   g.beginPath();g.rect(mx,my,mw,mh);g.clip();
   const gl=g.createLinearGradient(mx,my,mx+mw,my+mh*0.7);
   gl.addColorStop(0,'rgba(255,255,255,0)');
   gl.addColorStop(0.28,`rgba(255,255,255,${(0.20*gls).toFixed(3)})`);
   gl.addColorStop(0.36,`rgba(255,255,255,${(0.04*gls).toFixed(3)})`);
   gl.addColorStop(0.50,`rgba(255,255,255,${(0.11*gls).toFixed(3)})`);
   gl.addColorStop(0.62,'rgba(255,255,255,0)');
   g.fillStyle=gl;g.fillRect(mx,my,mw,mh);
   g.restore();
  }

 }else if(state.product==='tote'){
  // Heavy Woven Cotton Canvas Tote Bag
  // Shoulder straps
  g.save();
  g.strokeStyle=shiftColor(col,-10);g.lineWidth=36;g.lineCap='round';
  g.beginPath();g.moveTo(356,330);g.bezierCurveTo(350,86,650,86,644,330);g.stroke();
  g.strokeStyle=seamCol;g.lineWidth=2;g.setLineDash([6,4]);
  g.beginPath();g.moveTo(356,330);g.bezierCurveTo(350,86,650,86,644,330);g.stroke();
  g.setLineDash([]);
  g.restore();

  const bag=new Path2D();
  bag.moveTo(230,315);bag.lineTo(770,315);
  bag.lineTo(748,876);bag.quadraticCurveTo(500,896,252,876);bag.closePath();
  g.save();
  g.shadowColor='rgba(0,0,0,0.45)';g.shadowBlur=44;g.shadowOffsetY=24;
  g.fillStyle=col;g.fill(bag);
  g.restore();

  g.save();
  g.clip(bag);
  const bgG=g.createLinearGradient(230,0,770,0);
  bgG.addColorStop(0,shiftColor(col,-22));bgG.addColorStop(0.5,shiftColor(col,12));bgG.addColorStop(1,shiftColor(col,-26));
  g.fillStyle=bgG;g.fillRect(220,310,560,600);
  drawFabricMicroWeave(g,1000,1000,0.065);
  drawPlacedArtwork(g,art,500,600,390,390,state);
  drawClothFoldsOverlay(g,1000,1000,state.folds);
  // Top hem stitch
  g.strokeStyle=seamCol;g.lineWidth=2.5;g.setLineDash([7,5]);
  g.beginPath();g.moveTo(230,352);g.lineTo(770,352);g.stroke();
  g.setLineDash([]);
  g.restore();

 }else if(state.product==='phone'){
  // Matte Snap Phone Case with Raised Dual-Lens Camera Island
  const px=286,py=112,pw=428,ph=780,rad=68;
  g.save();
  g.shadowColor='rgba(0,0,0,0.52)';g.shadowBlur=48;g.shadowOffsetY=28;
  g.fillStyle=col;g.beginPath();g.roundRect(px,py,pw,ph,rad);g.fill();
  g.restore();

  g.save();
  g.beginPath();g.roundRect(px,py,pw,ph,rad);g.clip();
  const pg=g.createLinearGradient(px,py,px+pw,py+ph);
  pg.addColorStop(0,shiftColor(col,18));pg.addColorStop(0.5,col);pg.addColorStop(1,shiftColor(col,-24));
  g.fillStyle=pg;g.fillRect(px,py,pw,ph);
  drawPlacedArtwork(g,art,500,560,360,460,state);
  // Soft matte specular rim
  const gls=clamp(state.gloss/100,0,1);
  const sp=g.createLinearGradient(px,py,px+pw,py+ph*0.6);
  sp.addColorStop(0,`rgba(255,255,255,${(0.24*gls).toFixed(3)})`);
  sp.addColorStop(0.45,'rgba(255,255,255,0)');
  sp.addColorStop(1,`rgba(0,0,0,${(0.22*gls).toFixed(3)})`);
  g.fillStyle=sp;g.fillRect(px,py,pw,ph);
  g.restore();

  // Raised Camera Island (Top-Left)
  const cx=px+32,cy=py+32,cw=162,ch=168;
  g.save();
  g.shadowColor='rgba(0,0,0,0.45)';g.shadowBlur=16;g.shadowOffsetY=8;
  g.fillStyle='#121318';g.beginPath();g.roundRect(cx,cy,cw,ch,34);g.fill();
  g.strokeStyle='rgba(255,255,255,0.16)';g.lineWidth=3;g.stroke();
  g.shadowColor='transparent';
  [[cx+50,cy+50],[cx+50,cy+118],[cx+116,cy+84]].forEach(([lx,ly],idx)=>{
   const r=idx<2?26:22;
   g.fillStyle='#242730';g.beginPath();g.arc(lx,ly,r,0,Math.PI*2);g.fill();
   g.fillStyle='#0a0c12';g.beginPath();g.arc(lx,ly,r*0.72,0,Math.PI*2);g.fill();
   g.fillStyle='rgba(120,175,255,0.34)';g.beginPath();g.arc(lx-5,ly-5,r*0.26,0,Math.PI*2);g.fill();
  });
  g.restore();

 }else if(state.product==='cap'){
  // Structured Baseball / Dad Cap with Curved Crown & Brim
  // Curved front brim
  g.save();
  g.shadowColor='rgba(0,0,0,0.48)';g.shadowBlur=40;g.shadowOffsetY=24;
  g.fillStyle=shiftColor(col,-22);
  g.beginPath();g.ellipse(500,662,330,118,0,0,Math.PI*2);g.fill();
  g.restore();
  // Crown dome
  const crown=new Path2D();
  crown.moveTo(192,630);
  crown.bezierCurveTo(186,255,342,204,500,204);
  crown.bezierCurveTo(658,204,814,255,808,630);
  crown.quadraticCurveTo(500,564,192,630);
  crown.closePath();

  g.save();
  g.shadowColor='rgba(0,0,0,0.38)';g.shadowBlur=26;g.shadowOffsetY=14;
  g.fillStyle=col;g.fill(crown);
  g.restore();

  g.save();
  g.clip(crown);
  const cg=g.createRadialGradient(450,330,40,500,450,360);
  cg.addColorStop(0,shiftColor(col,22));cg.addColorStop(0.65,col);cg.addColorStop(1,shiftColor(col,-36));
  g.fillStyle=cg;g.fillRect(160,180,680,500);
  drawFabricMicroWeave(g,1000,1000,0.055);
  // Panel seam lines
  g.strokeStyle=seamCol;g.lineWidth=2.5;
  g.beginPath();g.moveTo(500,204);g.lineTo(500,600);g.stroke();
  g.beginPath();g.moveTo(500,204);g.quadraticCurveTo(320,360,295,606);g.stroke();
  g.beginPath();g.moveTo(500,204);g.quadraticCurveTo(680,360,705,606);g.stroke();
  drawPlacedArtwork(g,art,500,425,280,220,state);
  drawClothFoldsOverlay(g,1000,1000,state.folds*0.6);
  g.restore();
  // Top crown button
  g.fillStyle=shiftColor(col,-8);g.beginPath();g.ellipse(500,204,26,12,0,0,Math.PI*2);g.fill();

 }else if(state.product==='sticker'){
  // Die-Cut Glossy Vinyl Sticker with Crisp White Border & Peel Shadow!
  const flat=makeCv(820,820),fg=flat.getContext('2d');
  drawPlacedArtwork(fg,art,410,410,580,580,state);
  // Build clean die-cut white vinyl outline by radial offset dilate
  const dil=makeCv(820,820),dg=dil.getContext('2d');
  const rad=22;
  for(let a=0;a<24;a++){
   const ang=a*Math.PI*2/24;
   dg.drawImage(flat,Math.cos(ang)*rad,Math.sin(ang)*rad);
  }
  dg.globalCompositeOperation='source-in';
  dg.fillStyle='#f9f9fb';dg.fillRect(0,0,820,820);

  g.save();
  g.shadowColor='rgba(0,0,0,0.48)';g.shadowBlur=38;g.shadowOffsetY=24;g.shadowOffsetX=8;
  g.drawImage(dil,90,90);
  g.restore();
  g.drawImage(flat,90,90);
  // Glossy vinyl sheen sweep
  const gls=clamp(state.gloss/100,0,1);
  if(gls>0.02){
   const sh=makeCv(820,820),sg=sh.getContext('2d');
   sg.drawImage(dil,0,0);
   sg.globalCompositeOperation='source-in';
   const gr=sg.createLinearGradient(0,0,820,820);
   gr.addColorStop(0,'rgba(255,255,255,0)');
   gr.addColorStop(0.35,`rgba(255,255,255,${(0.32*gls).toFixed(3)})`);
   gr.addColorStop(0.45,'rgba(255,255,255,0)');
   sg.fillStyle=gr;sg.fillRect(0,0,820,820);
   g.drawImage(sh,90,90);
  }
 }

 g.restore();
 return cv;
}

function updateMockupPreview(){
 const prev=$('prod-preview');
 if(!prev)return;
 const rendered=renderProductMockup(640);
 const pg=prev.getContext('2d');
 pg.clearRect(0,0,prev.width,prev.height);
 pg.drawImage(rendered,0,0,prev.width,prev.height);
}

/* ============================================================================
   4. PRO DESIGN RECOLOR ENGINE (Selective Color Swap + Duotone + HSL Brush!)
   ============================================================================ */
function runSelectiveColorSwap(){
 if(typeof base==='undefined'||!base){notify('Open a photo or design first');return}
 const [tr,tg,tb]=hexToRgb(state.swapTarget);
 const [nr,ng,nb]=hexToRgb(state.swapReplace);
 const [nh,ns,nl]=rgbToHsl(nr,ng,nb);
 const tol=state.swapTol*2.55;
 const fth=Math.max(1,state.swapFeather*2.55);

 const targetCanvas=(typeof active!=='undefined'&&active&&active.cv)?active.cv:base;
 const g=targetCanvas.getContext('2d');
 const im=g.getImageData(0,0,targetCanvas.width,targetCanvas.height),d=im.data;
 if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));

 let changed=0;
 for(let i=0;i<d.length;i+=4){
  if(d[i+3]<6)continue;
  const dr=d[i]-tr,dg=d[i+1]-tg,db=d[i+2]-tb;
  const dist=Math.sqrt(dr*dr*0.3+dg*dg*0.59+db*db*0.11)*1.732;
  if(dist>tol+fth)continue;
  const w=dist<=tol?1:1-(dist-tol)/fth;
  let rr,rg,rb;
  if(state.swapKeepLuma){
   const [,os,ol]=rgbToHsl(d[i],d[i+1],d[i+2]);
   const outS=ns<0.04?ns:lerp(os,ns,0.82);
   [rr,rg,rb]=hslToRgb(nh,outS,clamp(ol*(0.82+nl*0.36),0.02,0.98));
  }else{
   rr=nr;rg=ng;rb=nb;
  }
  d[i]=Math.round(lerp(d[i],rr,w));
  d[i+1]=Math.round(lerp(d[i+1],rg,w));
  d[i+2]=Math.round(lerp(d[i+2],rb,w));
  changed++;
 }
 g.putImageData(im,0,0);
 if(typeof active!=='undefined'&&active&&active.cv===targetCanvas){
  active.d=g.getImageData(0,0,targetCanvas.width,targetCanvas.height);
 }
 if(typeof draw==='function')draw();
 if(typeof refreshLayers==='function')refreshLayers();
 notify(changed>0?`Recolored ${(changed/1000).toFixed(1)}k pixels`:'No pixels matched tolerance — increase Tolerance or pick target color',1800);
}

function runBrandDuotone(darkHex,lightHex){
 if(typeof base==='undefined'||!base){notify('Open a photo or design first');return}
 const [dr,dg,db]=hexToRgb(darkHex);
 const [lr,lg,lb]=hexToRgb(lightHex);
 const targetCanvas=(typeof active!=='undefined'&&active&&active.cv)?active.cv:base;
 const g=targetCanvas.getContext('2d');
 const im=g.getImageData(0,0,targetCanvas.width,targetCanvas.height),d=im.data;
 if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
 for(let i=0;i<d.length;i+=4){
  if(d[i+3]<6)continue;
  const lum=(d[i]*0.299+d[i+1]*0.587+d[i+2]*0.114)/255;
  const t=lum*lum*(3-2*lum);
  d[i]=Math.round(lerp(dr,lr,t));
  d[i+1]=Math.round(lerp(dg,lg,t));
  d[i+2]=Math.round(lerp(db,lb,t));
 }
 g.putImageData(im,0,0);
 if(typeof active!=='undefined'&&active&&active.cv===targetCanvas){
  active.d=g.getImageData(0,0,targetCanvas.width,targetCanvas.height);
 }
 if(typeof draw==='function')draw();
 notify('Applied brand palette recolor',1400);
}

/* ---------- Interactive HSL Recolor Brush (Directly Over Main Canvas!) ---------- */
let rcPainting=false,rcLast=null,rcStrokeLayer=null,rcPushed=false;

function canvasCoordsFromEvent(e){
 const mainCv=$('c');
 if(!mainCv)return null;
 const r=mainCv.getBoundingClientRect();
 if(!r.width||!r.height)return null;
 return {
  x:(e.clientX-r.left)*(mainCv.width/r.width),
  y:(e.clientY-r.top)*(mainCv.height/r.height)
 };
}

function paintRecolorDab(targetCv,x,y){
 const g=targetCv.getContext('2d');
 const rad=Math.max(4,state.brushSize*(targetCv.width/900));
 const soft=clamp(state.brushSoft/100,0.05,0.98);
 const alpha=clamp((state.brushStrength/100)*0.45,0.04,0.92);
 const [r,gr,b]=hexToRgb(state.brushColor);

 g.save();
 // Preserve original transparency if painting on a cutout layer
 if(typeof active!=='undefined'&&active&&active.cv===targetCv){
  g.globalCompositeOperation='source-atop';
 }
 const blend=state.brushMode==='hue'?'hue':state.brushMode==='tint'?'multiply':state.brushMode==='vivid'?'overlay':'color';
 g.globalCompositeOperation=blend;
 const grad=g.createRadialGradient(x,y,rad*(1-soft)*0.6,x,y,rad);
 grad.addColorStop(0,`rgba(${r},${gr},${b},${alpha.toFixed(3)})`);
 grad.addColorStop(1,`rgba(${r},${gr},${b},0)`);
 g.fillStyle=grad;
 g.beginPath();g.arc(x,y,rad,0,Math.PI*2);g.fill();
 g.restore();
}

function setupRecolorCanvasHooks(){
 const mainCv=$('c');
 if(!mainCv||mainCv._prodRecolorBound)return;
 mainCv._prodRecolorBound=true;

 mainCv.addEventListener('pointerdown',e=>{
  if(state.eyedropActive){
   e.preventDefault();e.stopImmediatePropagation();
   const pt=canvasCoordsFromEvent(e);
   if(pt){
    const px=mainCv.getContext('2d').getImageData(clamp(Math.round(pt.x),0,mainCv.width-1),clamp(Math.round(pt.y),0,mainCv.height-1),1,1).data;
    state.swapTarget=rgbToHex(px[0],px[1],px[2]);
    if($('prod-swap-target'))$('prod-swap-target').value=state.swapTarget;
    state.eyedropActive=false;
    $('prod-eyedrop-btn')?.classList.remove('on');
    mainCv.style.cursor='';
    notify(`Picked target color ${state.swapTarget}`,1300);
   }
   return;
  }
  if(!state.brushOn||e.button!==0)return;
  if(typeof base==='undefined'||!base){notify('Open a photo first to use Recolor Brush');return}
  e.preventDefault();e.stopImmediatePropagation();
  const pt=canvasCoordsFromEvent(e);
  if(!pt)return;
  rcPainting=true;
  rcLast=pt;
  rcStrokeLayer=(typeof active!=='undefined'&&active&&active.cv)?active.cv:base;
  if(!rcPushed&&typeof pushU==='function'&&typeof mkSnap==='function'){
   pushU(mkSnap('p'));rcPushed=true;
  }
  paintRecolorDab(rcStrokeLayer,pt.x,pt.y);
  if(typeof draw==='function')draw();
 },true);

 window.addEventListener('pointermove',e=>{
  if(!rcPainting||!rcStrokeLayer)return;
  const pt=canvasCoordsFromEvent(e);
  if(!pt)return;
  const dist=Math.hypot(pt.x-rcLast.x,pt.y-rcLast.y);
  const step=Math.max(4,state.brushSize*0.22);
  const n=Math.max(1,Math.ceil(dist/step));
  for(let i=1;i<=n;i++){
   paintRecolorDab(rcStrokeLayer,lerp(rcLast.x,pt.x,i/n),lerp(rcLast.y,pt.y,i/n));
  }
  rcLast=pt;
  if(typeof draw==='function')draw();
 });

 window.addEventListener('pointerup',()=>{
  if(!rcPainting)return;
  rcPainting=false;rcPushed=false;
  if(typeof active!=='undefined'&&active&&active.cv===rcStrokeLayer){
   active.d=rcStrokeLayer.getContext('2d').getImageData(0,0,rcStrokeLayer.width,rcStrokeLayer.height);
  }
  rcStrokeLayer=null;
  if(typeof refreshLayers==='function')refreshLayers();
 });
}

function setRecolorBrush(on){
 state.brushOn=!!on;
 const btn=$('prod-brush-toggle');
 if(btn){
  btn.classList.toggle('on',state.brushOn);
  btn.textContent=state.brushOn?'Recolor Brush: ON (Paint on Canvas)':'Enable Recolor Brush';
 }
 const mainCv=$('c');
 if(mainCv)mainCv.style.cursor=state.brushOn?'crosshair':'';
 if(state.brushOn)notify('Recolor Brush active — paint directly on your image!',1700);
}

/* ============================================================================
   5. METALLIC APPLY TO CANVAS / ARTWORK
   ============================================================================ */
function updateMetallicPreview(){
 const cv=$('prod-metal-preview');
 if(!cv)return;
 const g=cv.getContext('2d');
 g.clearRect(0,0,cv.width,cv.height);
 const tex=renderMetallicTexture(cv.width,cv.height,state.metalId,state.metalAngle,state.metalContrast,state.metalGrain);
 g.drawImage(tex,0,0);
 // Crisp sample wordmark embossed onto swatch preview
 g.save();
 g.fillStyle='rgba(0,0,0,0.32)';
 g.font='700 22px "Satoshi",system-ui,sans-serif';
 g.textAlign='center';g.textBaseline='middle';
 const m=METALS.find(x=>x.id===state.metalId)||METALS[0];
 g.fillText(m.name.toUpperCase(),cv.width/2+1,cv.height/2+1);
 g.fillStyle='rgba(255,255,255,0.92)';
 g.fillText(m.name.toUpperCase(),cv.width/2,cv.height/2);
 g.restore();
}

function applyMetallicToProject(){
 if(typeof base==='undefined'||!base){notify('Open an image or create a canvas first');return}
 if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
 const m=METALS.find(x=>x.id===state.metalId)||METALS[0];
 const op=clamp(state.metalOpacity/100,0.1,1);

 if(state.metalTarget==='alpha'&&typeof active!=='undefined'&&active&&active.cv){
  const foilCv=renderMetallicOnSource(active.cv,state.metalId,state.metalAngle,state.metalContrast,state.metalGrain,state.metalBevel);
  const g=active.cv.getContext('2d');
  g.save();g.globalAlpha=op;g.drawImage(foilCv,0,0);g.restore();
  active.d=g.getImageData(0,0,active.cv.width,active.cv.height);
  if(typeof refreshLayers==='function')refreshLayers();
  if(typeof draw==='function')draw();
  notify(`Applied ${m.name} foil to active layer`,1500);
  return;
 }

 // Otherwise add as a high-res blended metallic texture layer over the full canvas!
 const tex=renderMetallicTexture(W,H,state.metalId,state.metalAngle,state.metalContrast,state.metalGrain);
 const d=tex.getContext('2d').getImageData(0,0,W,H);
 const l={
  cv:tex,d,o:null,lk:false,sh:null,ol:null,
  x:W/2,y:H/2,s:1,r:0,op,
  bm:state.metalTarget==='alpha'?'hard-light':'overlay',
  fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,
  name:`${m.name} Texture`
 };
 if(typeof layers!=='undefined'){
  layers.push(l);
  if(typeof active!=='undefined')active=l;
  if(typeof refreshLayers==='function')refreshLayers();
  if(typeof draw==='function')draw();
 }
 notify(`Added ${m.name} layer`,1500);
}

/* ============================================================================
   6. APPLY MOCKUP TO MAIN CANVAS & EXPORT 2048px PNG
   ============================================================================ */
function applyMockupToCanvas(){
 const hi=renderProductMockup(1400);
 const applyNow=()=>{
  if(typeof load==='function'){
   hi.toBlob(b=>{
    if(b)load(b,`totone-${state.product}-mockup.png`);
    notify(`Loaded ${state.product} mockup onto canvas`,1600);
   },'image/png');
  }else if(typeof base!=='undefined'&&base){
   base.width=hi.width;base.height=hi.height;
   base.getContext('2d').drawImage(hi,0,0);
   if(typeof draw==='function')draw();
  }
 };
 applyNow();
}

function exportMockupPng(){
 const hi=renderProductMockup(2048);
 hi.toBlob(blob=>{
  if(!blob)return;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=`totone-${state.product}-mockup-2048px.png`;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  notify('Exported 2048×2048 product mockup PNG',1600);
 },'image/png');
}

/* ============================================================================
   7. UI BUILDER & EVENT WIRING FOR #p-products
   ============================================================================ */
const QUICK_STUDIO_OVERLAYS=[
 {id:'window-blinds', name:'Window Blinds',   sub:'Sun & Shadow'},
 {id:'palm-gobo',     name:'Palm Leaf Gobo',  sub:'Botanical Shadow'},
 {id:'arch-sun',      name:'Arch Sunlight',   sub:'Studio Beam'},
 {id:'shrink-wrap',   name:'Shrink Wrap',     sub:'Vinyl Glare'},
 {id:'gold-flakes',   name:'Gold Foil Leaf',  sub:'Metallic Flakes'},
 {id:'brushed-metal', name:'Brushed Metal',   sub:'Anisotropic'},
 {id:'holo-glaze',    name:'Holo Prism',      sub:'Iridescent'},
 {id:'cotton-weave',  name:'Cotton Canvas',   sub:'Fabric Weave'}
];

function buildProductsPanel(){
 const host=$('p-products');
 if(!host||host.dataset.built)return;
 host.dataset.built='1';

 host.innerHTML=`
  <div class="prod-head">
   <h3>Products &amp; Materials</h3>
   <div class="prod-subtabs" id="prod-subtabs" role="tablist">
    <button type="button" class="on" data-pst="mockups">Mockups</button>
    <button type="button" data-pst="recolor">Recolor</button>
    <button type="button" data-pst="metallic">Metallic</button>
    <button type="button" data-pst="overlays">Overlays</button>
   </div>
  </div>

  <!-- SUBTAB 1: MOCKUPS -->
  <div class="prod-pane" data-pp="mockups">
   <div class="prod-stage-wrap">
    <canvas id="prod-preview" width="640" height="640" title="Drag to move artwork · Scroll to resize"></canvas>
    <span class="prod-stage-hint">Drag artwork · Scroll to zoom</span>
   </div>
   <div class="bar" style="margin:6px 0">
    <button type="button" class="pri" id="prod-use-canvas" style="flex:1">Use Canvas</button>
    <button type="button" id="prod-upload-art" style="flex:1">Upload PNG</button>
    <button type="button" id="prod-sample-art" title="Load sample Totone graphic">Sample</button>
    <input type="file" id="prod-art-file" accept="image/*" hidden>
   </div>
   <div class="prod-grid" id="prod-picker">
    ${PRODUCTS.map(p=>`<button type="button" class="prod-item${p.id===state.product?' on':''}" data-prod="${p.id}"><strong>${p.name}</strong><small>${p.sub}</small></button>`).join('')}
   </div>
   <div class="prod-sec">
    <div class="prod-row-lbl"><span>Product Color</span><input type="color" id="prod-color" value="${state.color}"></div>
    <div class="prod-swatches" id="prod-swatches">
     ${GARMENT_SWATCHES.map(sw=>`<button type="button" class="prod-sw${sw.hex===state.color?' on':''}" data-hex="${sw.hex}" title="${sw.name}" style="background:${sw.hex}"></button>`).join('')}
    </div>
   </div>
   <div class="up-grid" style="margin:6px 0">
    <label>Backdrop <select id="prod-backdrop">
     <option value="dark" selected>Dark Studio</option>
     <option value="plaster">Warm Plaster</option>
     <option value="concrete">Concrete Gallery</option>
     <option value="daylight">Soft Daylight</option>
     <option value="transparent">Transparent PNG</option>
    </select></label>
    <label>Print Finish <select id="prod-finish">
     <option value="screen" selected>Screen Print</option>
     <option value="embroidered">Embroidered</option>
     <option value="distressed">Vintage Distressed</option>
     <option value="gold-foil">24K Gold Foil</option>
     <option value="chrome-foil">Liquid Chrome</option>
    </select></label>
   </div>
   <label>Artwork Scale <input type="range" id="prod-scale" min="18" max="135" value="${state.scale}"><output>${state.scale}%</output></label>
   <label>Rotate <input type="range" id="prod-rot" min="-45" max="45" value="${state.rot}"><output>0°</output></label>
   <label>Fold &amp; Lighting Depth <input type="range" id="prod-folds" min="0" max="100" value="${state.folds}"><output>${state.folds}%</output></label>
   <label>Gloss / Glass Glare <input type="range" id="prod-gloss" min="0" max="100" value="${state.gloss}"><output>${state.gloss}%</output></label>
   <div class="bar" style="margin-top:8px">
    <button type="button" class="pri" id="prod-apply-canvas" style="flex:1">Send to Canvas</button>
    <button type="button" id="prod-export-png" style="flex:1">Export 2048px PNG</button>
   </div>
  </div>

  <!-- SUBTAB 2: RECOLOR & BRUSH -->
  <div class="prod-pane" data-pp="recolor" hidden>
   <div class="prod-card-box">
    <h4>Interactive Recolor Brush</h4>
    <p class="note">Paint directly over shirts, logos, or backgrounds. Preserves real folds, shadows &amp; highlights.</p>
    <button type="button" class="pri" id="prod-brush-toggle" style="width:100%;margin-bottom:8px">Enable Recolor Brush</button>
    <div class="prod-row-lbl"><span>Brush Color</span><input type="color" id="prod-brush-color" value="${state.brushColor}"></div>
    <div class="prod-swatches" id="prod-brush-swatches">
     ${['#c94c38','#e69d35','#2e8555','#2f6fe4','#8a4ce0','#e0569c','#ece5d5','#1c1f26'].map(hx=>`<button type="button" class="prod-sw${hx===state.brushColor?' on':''}" data-bhex="${hx}" style="background:${hx}"></button>`).join('')}
    </div>
    <label>Blend <select id="prod-brush-mode">
     <option value="color" selected>Color (Keep Shading)</option>
     <option value="hue">Hue Shift Only</option>
     <option value="tint">Multiply Tint</option>
     <option value="vivid">Vivid Glaze</option>
    </select></label>
    <label>Brush Size <input type="range" id="prod-brush-size" min="8" max="180" value="${state.brushSize}"><output>${state.brushSize}px</output></label>
    <label>Softness <input type="range" id="prod-brush-soft" min="5" max="100" value="${state.brushSoft}"><output>${state.brushSoft}%</output></label>
    <label>Strength <input type="range" id="prod-brush-str" min="10" max="100" value="${state.brushStrength}"><output>${state.brushStrength}%</output></label>
   </div>

   <div class="prod-card-box">
    <h4>Selective Color Swap</h4>
    <div class="up-grid" style="margin-bottom:6px">
     <label>Target <input type="color" id="prod-swap-target" value="${state.swapTarget}"></label>
     <label>Replace <input type="color" id="prod-swap-replace" value="${state.swapReplace}"></label>
    </div>
    <button type="button" id="prod-eyedrop-btn" style="width:100%;margin-bottom:6px">Pick Target Color from Canvas</button>
    <label>Tolerance <input type="range" id="prod-swap-tol" min="5" max="85" value="${state.swapTol}"><output>${state.swapTol}%</output></label>
    <label>Edge Feather <input type="range" id="prod-swap-fth" min="0" max="50" value="${state.swapFeather}"><output>${state.swapFeather}%</output></label>
    <label class="chk"><input type="checkbox" id="prod-swap-luma" checked> Preserve Shadows &amp; Texture</label>
    <button type="button" class="pri" id="prod-swap-apply" style="width:100%;margin-top:6px">Apply Color Swap</button>
   </div>

   <div class="prod-card-box">
    <h4>Brand Palette Duotone</h4>
    <div class="prod-duo-grid" id="prod-duo-grid">
     ${DUOTONES.map(d=>`<button type="button" class="prod-duo-btn" data-dark="${d.dark}" data-light="${d.light}"><span class="prod-duo-bar" style="background:linear-gradient(90deg,${d.dark},${d.light})"></span><span>${d.name}</span></button>`).join('')}
    </div>
   </div>
  </div>

  <!-- SUBTAB 3: METALLIC & FOIL -->
  <div class="prod-pane" data-pp="metallic" hidden>
   <canvas id="prod-metal-preview" width="320" height="96"></canvas>
   <div class="prod-metal-grid" id="prod-metal-grid">
    ${METALS.map(m=>`<button type="button" class="prod-metal-btn${m.id===state.metalId?' on':''}" data-mid="${m.id}"><span class="prod-metal-sw" style="background:linear-gradient(125deg,${m.stops.join(',')})"></span><span>${m.name}</span></button>`).join('')}
   </div>
   <label>Apply To <select id="prod-metal-target">
    <option value="alpha" selected>Active Artwork / Logo (Clip to Alpha)</option>
    <option value="full">Full Canvas (Blended Sheen Layer)</option>
   </select></label>
   <label>Light Angle <input type="range" id="prod-metal-angle" min="0" max="360" value="${state.metalAngle}"><output>${state.metalAngle}°</output></label>
   <label>Sheen Contrast <input type="range" id="prod-metal-con" min="15" max="100" value="${state.metalContrast}"><output>${state.metalContrast}%</output></label>
   <label>Brushed Grain <input type="range" id="prod-metal-grain" min="0" max="100" value="${state.metalGrain}"><output>${state.metalGrain}%</output></label>
   <label>3D Foil Bevel <input type="range" id="prod-metal-bevel" min="0" max="100" value="${state.metalBevel}"><output>${state.metalBevel}%</output></label>
   <label>Opacity <input type="range" id="prod-metal-op" min="15" max="100" value="${state.metalOpacity}"><output>${state.metalOpacity}%</output></label>
   <button type="button" class="pri" id="prod-metal-apply" style="width:100%;margin-top:8px">Apply Metallic Texture</button>
  </div>

  <!-- SUBTAB 4: STUDIO OVERLAYS QUICK LAUNCH -->
  <div class="prod-pane" data-pp="overlays" hidden>
   <p class="note">One-click architectural lighting shadows, plastic shrink-wrap, gold leaf &amp; cotton weave overlays.</p>
   <div class="prod-grid" id="prod-ov-quick">
    ${QUICK_STUDIO_OVERLAYS.map(o=>`<button type="button" class="prod-item" data-qov="${o.id}"><strong>${o.name}</strong><small>${o.sub}</small></button>`).join('')}
   </div>
   <button type="button" id="prod-open-all-ov" style="width:100%;margin-top:8px">Open Full Overlays Library (36+)</button>
  </div>
 `;

 // Subtab switcher
 $('prod-subtabs')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-pst]');if(!b)return;
  state.subtab=b.dataset.pst;
  $('prod-subtabs').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  host.querySelectorAll('.prod-pane').forEach(p=>p.hidden=p.dataset.pp!==state.subtab);
  if(state.subtab==='mockups')updateMockupPreview();
  if(state.subtab==='metallic')updateMetallicPreview();
  if(state.subtab!=='recolor'&&state.brushOn)setRecolorBrush(false);
 });

 // Product picker
 $('prod-picker')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-prod]');if(!b)return;
  state.product=b.dataset.prod;
  state.ox=0;state.oy=0;
  $('prod-picker').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  updateMockupPreview();
 });

 // Garment color swatches & hex picker
 $('prod-swatches')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-hex]');if(!b)return;
  state.color=b.dataset.hex;
  if($('prod-color'))$('prod-color').value=state.color;
  $('prod-swatches').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  updateMockupPreview();
 });
 $('prod-color')?.addEventListener('input',e=>{state.color=e.target.value;updateMockupPreview()});
 $('prod-backdrop')?.addEventListener('change',e=>{state.backdrop=e.target.value;updateMockupPreview()});
 $('prod-finish')?.addEventListener('change',e=>{state.finish=e.target.value;updateMockupPreview()});

 // Artwork sources
 $('prod-use-canvas')?.addEventListener('click',()=>{captureActiveArtwork();updateMockupPreview();notify('Synced active canvas onto mockup',1200)});
 $('prod-sample-art')?.addEventListener('click',()=>{state.artCv=buildSampleArtwork();state.artSource='sample';updateMockupPreview();notify('Loaded studio sample graphic',1200)});
 $('prod-upload-art')?.addEventListener('click',()=>$('prod-art-file')?.click());
 $('prod-art-file')?.addEventListener('change',e=>{
  const f=e.target.files?.[0];if(!f)return;
  const img=new Image();
  img.onload=()=>{
   const c=makeCv(img.naturalWidth,img.naturalHeight);
   c.getContext('2d').drawImage(img,0,0);
   state.artCv=c;state.artSource='upload';
   updateMockupPreview();
   notify(`Placed "${f.name}" on mockup`,1400);
   URL.revokeObjectURL(img.src);
  };
  img.src=URL.createObjectURL(f);
  e.target.value='';
 });

 // Mockup sliders
 const bindSlider=(id,key,suffix,cb)=>{
  $(id)?.addEventListener('input',e=>{
   state[key]=Number(e.target.value);
   if(e.target.nextElementSibling)e.target.nextElementSibling.value=state[key]+suffix;
   cb();
  });
 };
 bindSlider('prod-scale','scale','%',updateMockupPreview);
 bindSlider('prod-rot','rot','°',updateMockupPreview);
 bindSlider('prod-folds','folds','%',updateMockupPreview);
 bindSlider('prod-gloss','gloss','%',updateMockupPreview);

 // Direct interactive drag & wheel zoom on mockup preview!
 const prev=$('prod-preview');
 if(prev){
  prev.addEventListener('pointerdown',e=>{
   state.dragging=true;
   state.dragStartX=e.clientX;state.dragStartY=e.clientY;
   state.dragOrigOx=state.ox;state.dragOrigOy=state.oy;
   prev.setPointerCapture?.(e.pointerId);
  });
  prev.addEventListener('pointermove',e=>{
   if(!state.dragging)return;
   const r=prev.getBoundingClientRect();
   state.ox=clamp(state.dragOrigOx+((e.clientX-state.dragStartX)/r.width)*180,-90,90);
   state.oy=clamp(state.dragOrigOy+((e.clientY-state.dragStartY)/r.height)*180,-90,90);
   updateMockupPreview();
  });
  prev.addEventListener('pointerup',()=>{state.dragging=false});
  prev.addEventListener('wheel',e=>{
   e.preventDefault();
   state.scale=clamp(Math.round(state.scale+(e.deltaY<0?5:-5)),18,135);
   if($('prod-scale')){$('prod-scale').value=state.scale;if($('prod-scale').nextElementSibling)$('prod-scale').nextElementSibling.value=state.scale+'%'}
   updateMockupPreview();
  },{passive:false});
 }

 $('prod-apply-canvas')?.addEventListener('click',applyMockupToCanvas);
 $('prod-export-png')?.addEventListener('click',exportMockupPng);

 // Recolor Brush controls
 $('prod-brush-toggle')?.addEventListener('click',()=>setRecolorBrush(!state.brushOn));
 $('prod-brush-color')?.addEventListener('input',e=>{state.brushColor=e.target.value});
 $('prod-brush-swatches')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-bhex]');if(!b)return;
  state.brushColor=b.dataset.bhex;
  if($('prod-brush-color'))$('prod-brush-color').value=state.brushColor;
  $('prod-brush-swatches').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
 });
 $('prod-brush-mode')?.addEventListener('change',e=>{state.brushMode=e.target.value});
 bindSlider('prod-brush-size','brushSize','px',()=>{});
 bindSlider('prod-brush-soft','brushSoft','%',()=>{});
 bindSlider('prod-brush-str','brushStrength','%',()=>{});

 // Selective color swap
 $('prod-swap-target')?.addEventListener('input',e=>{state.swapTarget=e.target.value});
 $('prod-swap-replace')?.addEventListener('input',e=>{state.swapReplace=e.target.value});
 bindSlider('prod-swap-tol','swapTol','%',()=>{});
 bindSlider('prod-swap-fth','swapFeather','%',()=>{});
 $('prod-swap-luma')?.addEventListener('change',e=>{state.swapKeepLuma=e.target.checked});
 $('prod-swap-apply')?.addEventListener('click',runSelectiveColorSwap);
 $('prod-eyedrop-btn')?.addEventListener('click',e=>{
  state.eyedropActive=!state.eyedropActive;
  e.currentTarget.classList.toggle('on',state.eyedropActive);
  if($('c'))$('c').style.cursor=state.eyedropActive?'crosshair':'';
  if(state.eyedropActive)notify('Click any pixel on your image to sample target color',1600);
 });

 // Brand duotone
 $('prod-duo-grid')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-dark]');if(!b)return;
  runBrandDuotone(b.dataset.dark,b.dataset.light);
 });

 // Metallic controls
 $('prod-metal-grid')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-mid]');if(!b)return;
  state.metalId=b.dataset.mid;
  $('prod-metal-grid').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  updateMetallicPreview();
 });
 $('prod-metal-target')?.addEventListener('change',e=>{state.metalTarget=e.target.value});
 bindSlider('prod-metal-angle','metalAngle','°',updateMetallicPreview);
 bindSlider('prod-metal-con','metalContrast','%',updateMetallicPreview);
 bindSlider('prod-metal-grain','metalGrain','%',updateMetallicPreview);
 bindSlider('prod-metal-bevel','metalBevel','%',updateMetallicPreview);
 bindSlider('prod-metal-op','metalOpacity','%',updateMetallicPreview);
 $('prod-metal-apply')?.addEventListener('click',applyMetallicToProject);

 // Quick studio overlays
 $('prod-ov-quick')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-qov]');if(!b)return;
  if(typeof window._totoneApplyStudioOverlay==='function'){
   window._totoneApplyStudioOverlay(b.dataset.qov);
  }else{
   document.querySelector('.tabs button[data-t="glints"]')?.click();
  }
 });
 $('prod-open-all-ov')?.addEventListener('click',()=>{
  document.querySelector('#cat-tabs button[data-cat="edit"]')?.click();
  document.querySelector('.tabs button[data-t="glints"]')?.click();
 });

 setupRecolorCanvasHooks();
 state.artCv=buildSampleArtwork();
 updateMockupPreview();
 updateMetallicPreview();
}

function openProductSubtab(subtab,productId){
 buildProductsPanel();
 if(productId){
  state.product=productId;
  $('prod-picker')?.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.prod===productId));
 }
 if(subtab){
  const btn=$('prod-subtabs')?.querySelector(`[data-pst="${subtab}"]`);
  if(btn)btn.click();
 }
 if(typeof base!=='undefined'&&base&&state.artSource==='auto'){
  captureActiveArtwork();
 }
 updateMockupPreview();
}

window._totoneProducts={
 open:openProductSubtab,
 refresh:()=>{captureActiveArtwork();updateMockupPreview()},
 renderMockup:renderProductMockup,
 renderMetallic:renderMetallicTexture
};

function init(){
 buildProductsPanel();
 document.querySelectorAll('.tabs button[data-t="products"], #cat-tabs button[data-cat="products"]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   buildProductsPanel();
   setTimeout(()=>{
    if(typeof base!=='undefined'&&base&&state.artSource!=='upload')captureActiveArtwork();
    updateMockupPreview();
    updateMetallicPreview();
   },30);
  });
 });
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();
