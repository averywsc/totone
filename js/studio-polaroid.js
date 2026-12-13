/* Totone v16.0.0 - Pro Polaroid, Disposable Camera & Authentic Analog Film Overlay Studio
   - 18 Authentic Film & Instant Stocks (Polaroid SX-70/600/Spectra/B&W/i-Type, Instax, Portra 400, Ektar 100, Superia, CineStill 800T, Contax T2 Flash, QuickSnap, FunSaver, Ilford HP5, Gold 200, Lomo Purple, Aged 1998, Sepia 1974)
   - 10 One-Click Analog Overlay Recipes (SX-70 Golden Leak, 600 Glossy, Instax Flash, CineStill Halation, 120 Portra, Super 8 Burn, Expired 1998 Dust, Contax T2 Flash, 35mm Strip, Clean Grain)
   - Authentic Physical Effects: Red Halation Bloom, Instant Flash Falloff, Polaroid Chemical Spread & Gloss Sheen, Procedural Film Dust/Lint/Scratches, 7 Light Leak Styles, 16 Real Film Frames (incl. 600 Glossy, 120 Medium Format, Super 8, Instax Mini) */
(function(){
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const clamp8=v=>v<0?0:v>255?255:v|0;

/* ========== 1. Super Basic Canvas Expand ========== */
$('exp-run')?.addEventListener('click',()=>{
 if(!base){showToast('Open an image first',1400);return}
 const amt=clamp(Math.round(+$('exp-amt')?.value||120),10,1200);
 const sides=$('exp-sides')?.value||'all';
 const fill=$('exp-fill')?.value||'blur';
 const padL=(sides==='all'||sides==='lr')?amt:0;
 const padR=(sides==='all'||sides==='lr')?amt:0;
 const padT=(sides==='all'||sides==='tb')?amt:0;
 const padB=(sides==='all'||sides==='tb'||sides==='bot')?amt:0;
 const nw=W+padL+padR,nh=H+padT+padB;
 if(nw>6000||nh>6000){showToast('Expanded size exceeds 6000px limit',1800);return}

 pushU(cropSnap());
 polSrc=null;polActive=false;
 const srcCv=bc(W,H);
 srcCv.getContext('2d').putImageData(base,0,0);
 const outCv=bc(nw,nh),g=outCv.getContext('2d');

 if(fill==='white'){g.fillStyle='#ffffff';g.fillRect(0,0,nw,nh)}
 else if(fill==='black'){g.fillStyle='#0e0e10';g.fillRect(0,0,nw,nh)}
 else if(fill==='blur'){
  g.save();
  g.filter='blur(24px) brightness(0.92)';
  const sc=Math.max(nw/W,nh/H)*1.12;
  const dw=W*sc,dh=H*sc;
  g.drawImage(srcCv,(nw-dw)/2,(nh-dh)/2,dw,dh);
  g.restore();
 }else if(fill==='edge'){
  g.drawImage(srcCv,0,0,nw,nh);
  if(padL)g.drawImage(srcCv,0,0,2,H,0,padT,padL,H);
  if(padR)g.drawImage(srcCv,W-2,0,2,H,padL+W,padT,padR,H);
  if(padT)g.drawImage(srcCv,0,0,W,2,padL,0,W,padT);
  if(padB)g.drawImage(srcCv,0,H-2,W,2,padL,padT+H,W,padB);
 }
 g.drawImage(srcCv,padL,padT);

 const im=g.getImageData(0,0,nw,nh);
 W=nw;H=nh;c.width=W;c.height=H;
 base=new ImageData(new Uint8ClampedArray(im.data),W,H);
 orig=new ImageData(new Uint8ClampedArray(im.data),W,H);
 sel=null;
 layers.forEach(l=>{l.x+=padL;l.y+=padT});
 outIm=null;fcache=null;cdirty=true;SCR.clear();jit=null;
 if(zoomV&&$('zoom').value!=='0')c.style.width=W*zoomV+'px';
 film?.rememberPixels();
 CR=tab==='crop'?cropInit():null;
 extract();updInfo();refreshLayers();if(typeof cropInfo==='function')cropInfo();draw();
 showToast(`Expanded canvas to ${W} × ${H} px`,1800);
});

/* ========== 2. 18 Authentic Polaroid, Disposable & 35mm/120 Color Science Stocks ========== */
const POLAROID_STOCKS=[
 {id:'sx70',name:'Polaroid SX-70',tag:'Instant',swatch:'linear-gradient(135deg,#283738,#b8926a,#f4e4c8)',lift:[22,26,28],gain:[1.08,1.02,0.90],mid:[1.04,0.99,0.92],sat:0.88,con:0.94,grain:16,vig:0.22,warmLeak:0.14,bw:false},
 {id:'p600',name:'Polaroid 600',tag:'Instant',swatch:'linear-gradient(135deg,#1a2c38,#799c94,#e8dfd1)',lift:[18,24,26],gain:[1.04,1.03,0.95],mid:[1.02,1.01,0.96],sat:0.92,con:1.02,grain:18,vig:0.24,warmLeak:0.10,bw:false},
 {id:'spectra',name:'Polaroid Spectra',tag:'Warm Instant',swatch:'linear-gradient(135deg,#262432,#c4886c,#f8ebd2)',lift:[20,18,22],gain:[1.10,1.03,0.91],mid:[1.05,1.00,0.93],sat:0.90,con:0.96,grain:17,vig:0.26,warmLeak:0.18,bw:false},
 {id:'p600bw',name:'Polaroid B&W 600',tag:'Instant B&W',swatch:'linear-gradient(135deg,#18191c,#7a7d84,#eceae4)',lift:[22,22,20],gain:[1.06,1.05,1.02],mid:[1.01,1.00,0.98],sat:0,con:1.18,grain:22,vig:0.28,warmLeak:0,bw:true},
 {id:'itype',name:'Polaroid i-Type',tag:'Modern',swatch:'linear-gradient(135deg,#1e242c,#8ea2b4,#f5f2ec)',lift:[12,15,18],gain:[1.03,1.02,0.98],mid:[1.01,1.0,0.99],sat:1.0,con:1.05,grain:12,vig:0.16,warmLeak:0.04,bw:false},
 {id:'instax',name:'Instax Flash',tag:'Instant',swatch:'linear-gradient(135deg,#2d2734,#c4a8bc,#fbf6f8)',lift:[16,16,20],gain:[1.07,1.04,1.08],mid:[1.04,1.02,1.04],sat:0.96,con:1.10,grain:10,vig:0.18,warmLeak:0.06,bw:false},
 {id:'portra400',name:'Portra 400',tag:'120 / 35mm',swatch:'linear-gradient(135deg,#2b2220,#cfa384,#f7e8d8)',lift:[14,13,12],gain:[1.06,1.02,0.95],mid:[1.04,1.01,0.96],sat:0.96,con:0.98,grain:13,vig:0.14,warmLeak:0.08,bw:false},
 {id:'ektar100',name:'Ektar 100',tag:'Vivid 35mm',swatch:'linear-gradient(135deg,#122940,#d65638,#f8c854)',lift:[8,10,12],gain:[1.12,1.04,0.94],mid:[1.06,1.02,0.96],sat:1.24,con:1.12,grain:10,vig:0.16,warmLeak:0.06,bw:false},
 {id:'superia400',name:'Superia 400',tag:'Fuji 35mm',swatch:'linear-gradient(135deg,#102e26,#4ca886,#e0f0e4)',lift:[10,19,16],gain:[1.02,1.06,0.98],mid:[0.98,1.05,1.00],sat:1.08,con:1.06,grain:18,vig:0.18,warmLeak:0.08,bw:false},
 {id:'cinestill',name:'CineStill 800T',tag:'Tungsten',swatch:'linear-gradient(135deg,#0f2238,#3e7ca6,#f29e6d)',lift:[8,18,32],gain:[1.10,1.00,0.96],mid:[0.96,1.02,1.08],sat:1.14,con:1.12,grain:20,vig:0.24,warmLeak:0.22,bw:false},
 {id:'contax',name:'Contax T2 Flash',tag:'Point & Shoot',swatch:'linear-gradient(135deg,#141418,#b8a898,#fffaf2)',lift:[10,11,12],gain:[1.08,1.06,1.02],mid:[1.03,1.02,1.00],sat:1.06,con:1.16,grain:16,vig:0.30,warmLeak:0.05,bw:false},
 {id:'gold200',name:'Kodak Gold 200',tag:'35mm Color',swatch:'linear-gradient(135deg,#3b2410,#d99a3b,#faecc3)',lift:[18,14,8],gain:[1.14,1.06,0.86],mid:[1.07,1.02,0.90],sat:1.16,con:1.06,grain:16,vig:0.20,warmLeak:0.14,bw:false},
 {id:'quicksnap',name:'QuickSnap 400',tag:'Disposable',swatch:'linear-gradient(135deg,#183a2c,#5aa87c,#e8f3dc)',lift:[14,22,18],gain:[1.02,1.06,0.97],mid:[0.97,1.04,0.98],sat:1.12,con:1.08,grain:22,vig:0.26,warmLeak:0.08,bw:false},
 {id:'funsaver',name:'FunSaver 800',tag:'Disposable',swatch:'linear-gradient(135deg,#2b1c12,#d48332,#fce3a6)',lift:[20,16,10],gain:[1.12,1.04,0.88],mid:[1.06,1.01,0.91],sat:1.18,con:1.12,grain:30,vig:0.32,warmLeak:0.18,bw:false},
 {id:'hp5',name:'Ilford HP5',tag:'B&W 400',swatch:'linear-gradient(135deg,#141414,#6c6c6c,#e6e6e6)',lift:[18,18,18],gain:[1.05,1.05,1.05],mid:[1.0,1.0,1.0],sat:0,con:1.22,grain:28,vig:0.28,warmLeak:0,bw:true},
 {id:'lomo',name:'Lomo Purple',tag:'Experimental',swatch:'linear-gradient(135deg,#281038,#8b4ca8,#e6b8d8)',lift:[22,12,26],gain:[1.10,0.88,1.16],mid:[1.08,0.86,1.14],sat:1.15,con:1.10,grain:24,vig:0.30,warmLeak:0.12,bw:false},
 {id:'aged98',name:'Aged 1998 Film',tag:'Expired',swatch:'linear-gradient(135deg,#382a1e,#a8855c,#e8d6b2)',lift:[36,30,22],gain:[1.12,1.01,0.82],mid:[1.08,0.98,0.84],sat:0.74,con:0.86,grain:34,vig:0.38,warmLeak:0.32,bw:false},
 {id:'sepia74',name:'Sepia 1974',tag:'Vintage',swatch:'linear-gradient(135deg,#2a1e14,#8c694a,#e6d4b8)',lift:[26,20,14],gain:[1.15,1.02,0.82],mid:[1.10,0.96,0.78],sat:0.18,con:1.04,grain:24,vig:0.34,warmLeak:0.16,bw:false}
];

/* ========== 3. 10 One-Click Analog Film & Polaroid Overlay Recipes ========== */
const FILM_OVERLAY_RECIPES=[
 {id:'sx70-gold',name:'SX-70 Golden Leak',stock:'sx70',frame:'gloss600',int:92,grain:16,age:20,fage:18,hal:28,flash:10,chem:55,dust:24,leak:'warm',date:false},
 {id:'p600-gloss',name:'Polaroid 600 Glossy',stock:'p600',frame:'gloss600',int:90,grain:18,age:14,fage:10,hal:18,flash:26,chem:68,dust:18,leak:'off',date:false},
 {id:'instax-party',name:'Instax Flash Party',stock:'instax',frame:'instaxmini',int:88,grain:10,age:6,fage:0,hal:16,flash:58,chem:28,dust:8,leak:'off',date:true},
 {id:'cine-hal',name:'CineStill Halation',stock:'cinestill',frame:'none',int:92,grain:22,age:8,fage:0,hal:76,flash:0,chem:0,dust:26,leak:'red',date:false},
 {id:'med120',name:'120 Portra Frame',stock:'portra400',frame:'film120',int:88,grain:14,age:8,fage:0,hal:22,flash:0,chem:0,dust:22,leak:'off',date:false},
 {id:'super8',name:'Super 8 Warm Burn',stock:'gold200',frame:'super8',int:94,grain:28,age:28,fage:16,hal:46,flash:0,chem:18,dust:52,leak:'amber',date:false},
 {id:'exp98',name:'Expired 1998 Dust',stock:'aged98',frame:'aged',int:96,grain:34,age:58,fage:45,hal:34,flash:0,chem:62,dust:64,leak:'double',date:true},
 {id:'contax-flash',name:'Contax T2 Flash',stock:'contax',frame:'none',int:90,grain:16,age:4,fage:0,hal:24,flash:64,chem:0,dust:14,leak:'off',date:true},
 {id:'strip35',name:'35mm Contact Strip',stock:'superia400',frame:'strip35',int:86,grain:20,age:12,fage:0,hal:20,flash:0,chem:0,dust:28,leak:'prism',date:false},
 {id:'clean-grain',name:'Analog Filter Only',stock:'portra400',frame:'none',int:82,grain:16,age:10,fage:0,hal:26,flash:0,chem:0,dust:16,leak:'off',date:false}
];

/* ========== 4. 16 Visual Film & Polaroid Frame Previews ========== */
const FRAME_PREVIEWS=[
 {id:'gloss600',name:'600 Glossy',bg:'#f7f5ef',photo:'#2a2d34',chin:12},
 {id:'classic',name:'Classic White',bg:'#f5f3ec',photo:'#2a2d34',chin:11},
 {id:'aged',name:'Aged Cream',bg:'#e6dcbf',photo:'#3a3126',chin:11},
 {id:'black',name:'Matte Black',bg:'#18181c',photo:'#2f323b',chin:11,dark:true},
 {id:'instaxmini',name:'Instax Mini',bg:'#faf9f6',photo:'#2d2b35',chin:13},
 {id:'wide',name:'Instax Wide',bg:'#f5f3ec',photo:'#2a2d34',chin:7,wide:true},
 {id:'film120',name:'120 Medium',bg:'#0d0d10',photo:'#2c2f38',chin:7,strip:true,dark:true},
 {id:'super8',name:'Super 8',bg:'#101012',photo:'#332c24',chin:6,strip:true,dark:true},
 {id:'strip35',name:'35mm Film',bg:'#111113',photo:'#2a2d34',chin:6,strip:true,dark:true},
 {id:'mint',name:'Duochrome Mint',bg:'#d7e8dc',photo:'#243029',chin:11},
 {id:'blush',name:'Blush Pink',bg:'#f2dce0',photo:'#332528',chin:11},
 {id:'sky',name:'Sky Pastel',bg:'#d6e6f2',photo:'#222c36',chin:11},
 {id:'terra',name:'Terracotta',bg:'#c96f4d',photo:'#2c211d',chin:11,dark:true},
 {id:'gold',name:'Gold Foil',bg:'linear-gradient(135deg,#d4b26a,#f3df9e,#b58e42)',photo:'#2b261c',chin:11},
 {id:'custom',name:'Custom Color',bg:'linear-gradient(135deg,#c9b8a3,#8fa89b,#b896a8)',photo:'#26282e',chin:11},
 {id:'none',name:'Filter Only',bg:'transparent',photo:'#2f7cf6',chin:0,none:true}
];

let selectedStock=POLAROID_STOCKS[0]; // Polaroid SX-70
let polSrc=null; // Clean unframed source image - NEVER overwritten by a framed render!
let polActive=false;
let polTimer=null;
let polRenderSeq=0;
let polOffset={x:0,y:0};
let dustSeed=42;

// Deterministic fast PRNG so dust & scratches stay consistent while tweaking sliders
function mulberry32(seed){
 let a=seed|0;
 return function(){
  a|=0;a=a+0x6D2B79F5|0;
  let t=Math.imul(a^a>>>15,1|a);
  t=t+Math.imul(t^t>>>7,61|t)^t;
  return ((t^t>>>14)>>>0)/4294967296;
 };
}

$('file')?.addEventListener('change',()=>{polSrc=null;polActive=false;polOffset={x:0,y:0}});
window.resetPolaroidStudio=(silent=false)=>{
 const had=polActive&&polSrc;
 if(had&&!silent){clearPolaroid()}
 else{polSrc=null;polActive=false;polOffset={x:0,y:0}}
 if($('pol-int'))$('pol-int').value='88';
 if($('pol-grain'))$('pol-grain').value='14';
 if($('pol-age'))$('pol-age').value='14';
 if($('pol-frame-age'))$('pol-frame-age').value='0';
 if($('pol-halation'))$('pol-halation').value='20';
 if($('pol-flash'))$('pol-flash').value='0';
 if($('pol-chem'))$('pol-chem').value='35';
 if($('pol-dust'))$('pol-dust').value='12';
 if($('pol-leak-style'))$('pol-leak-style').value='off';
 if($('pol-leak'))$('pol-leak').checked=false;
 if($('pol-date'))$('pol-date').checked=false;
 if($('pol-cap'))$('pol-cap').value='';
 if($('pol-capsz'))$('pol-capsz').value='100';
 if($('pol-frame')){$('pol-frame').value='gloss600';syncFrameGrid()}
 document.querySelectorAll('#pol-recipes-grid button.on').forEach(x=>x.classList.remove('on'));
 const clr=$('pol-clear');if(clr)clr.disabled=true;
 if(typeof syncAutoOutputs==='function')syncAutoOutputs();
 window._totoneSyncSliderFills?.();
};

function applyColorScience(im,stock,intensity,extraGrain,ageAmt,leakStyle,flashAmt,chemAmt){
 const d=im.data,w=im.width,h=im.height;
 const t=clamp(intensity/100,0,1);
 if(t<=0)return;
 const grAmt=(stock.grain*(0.5+t*0.5)+extraGrain)*0.65;
 const age=clamp(ageAmt/100,0,1);
 const flash=clamp(flashAmt/100,0,1);
 const chem=clamp(chemAmt/100,0,1);
 const cx=w*0.5,cy=h*0.5,maxD=Math.hypot(cx,cy)||1;
 const con=1+(stock.con-1)*t*(1-age*0.22)+flash*0.14*t;
 const sat=stock.bw?0:1+(stock.sat-1)*t*(1-age*0.32);

 for(let y=0;y<h;y++){
  const dy=y-cy;
  const ny=y/h;
  for(let x=0;x<w;x++){
   const nx=x/w;
   const i=(y*w+x)*4;
   const r0=d[i],g0=d[i+1],b0=d[i+2];
   const lum=0.299*r0+0.587*g0+0.114*b0;
   let r=lum+(r0-lum)*sat;
   let g=lum+(g0-lum)*sat;
   let b=lum+(b0-lum)*sat;
   r=(r-128)*con+128;
   g=(g-128)*con+128;
   b=(b-128)*con+128;
   const lNorm=clamp(lum/255,0,1);
   const midW=4*lNorm*(1-lNorm);
   const hiW=lNorm*lNorm;
   const shW=(1-lNorm)*(1-lNorm);
   r=r*(1+(stock.mid[0]-1)*midW+(stock.gain[0]-1)*hiW)+(stock.lift[0]+age*26)*shW;
   g=g*(1+(stock.mid[1]-1)*midW+(stock.gain[1]-1)*hiW)+(stock.lift[1]+age*18)*shW;
   b=b*(1+(stock.mid[2]-1)*midW+(stock.gain[2]-1)*hiW)+(stock.lift[2]+age*6)*shW;
   if(age>0){r+=age*12*hiW;b-=age*16*hiW}

   const dist=Math.hypot(x-cx,dy)/maxD;
   // Instant Camera On-Axis Flash Falloff (bright crisp center + darker warm corners)
   if(flash>0){
    const fCenter=Math.exp(-dist*dist*3.2)*flash*t;
    const fEdge=clamp((dist-0.36)*1.45,0,1)*flash*0.42*t;
    r=r*(1+fCenter*0.46-fEdge)+fCenter*18;
    g=g*(1+fCenter*0.44-fEdge)+fCenter*16;
    b=b*(1+fCenter*0.40-fEdge)+fCenter*13;
   }

   const vig=1-clamp((dist-0.42)*1.35,0,1)*(stock.vig+age*0.16)*t;
   r*=vig;g*=vig;b*=vig;

   // Polaroid Chemical Emulsion Edge Spread (bottom developer pod seam + subtle corner cyan/warm drift)
   if(chem>0){
    const botEdge=clamp((ny-0.88)/0.12,0,1);
    const wave=0.55+0.45*Math.sin(nx*18+Math.sin(nx*7)*1.8);
    const podBleed=botEdge*botEdge*wave*chem*t;
    r+=podBleed*26;g+=podBleed*34;b+=podBleed*44;
    const sideEdge=clamp((Math.abs(nx-0.5)-0.44)/0.06,0,1);
    const eShift=sideEdge*sideEdge*chem*t;
    r+=eShift*14;g+=eShift*8;b-=eShift*10;
   }

   // Multi-Style Authentic Optical Light Leaks
   if(leakStyle&&leakStyle!=='off'){
    if(leakStyle==='warm'){
     const lx=clamp(1-(nx/0.44),0,1),ly=clamp(1-((1-ny)/0.78),0,1);
     const lk=lx*lx*(0.45+0.55*ly)*(0.45+stock.warmLeak+age*0.25)*t;
     r+=lk*175;g+=lk*72;b+=lk*22;
    }else if(leakStyle==='amber'){
     const rx=clamp((nx-0.62)/0.38,0,1);
     const band=Math.exp(-Math.pow((ny-0.48)*2.1,2));
     const lk=rx*rx*(0.55+0.45*band)*0.85*t;
     r+=lk*190;g+=lk*110;b+=lk*25;
    }else if(leakStyle==='red'){
     const cd=Math.hypot(nx,1-ny);
     const lk=Math.exp(-cd*cd*5.5)*0.92*t;
     r+=lk*205;g+=lk*38;b+=lk*18;
    }else if(leakStyle==='prism'){
     const lx=clamp(1-(nx/0.48),0,1)*t;
     const band=Math.sin(ny*6.5);
     r+=lx*lx*(110+Math.max(0,band)*90);
     g+=lx*lx*(55+Math.abs(Math.cos(ny*5))*85);
     b+=lx*lx*(70+Math.max(0,-band)*130);
    }else if(leakStyle==='double'){
     const l1=clamp(1-(nx/0.34),0,1);
     const l2=clamp((nx-0.72)/0.28,0,1);
     const lk1=l1*l1*0.75*t,lk2=l2*l2*0.68*t;
     r+=lk1*185+lk2*150;g+=lk1*62+lk2*92;b+=lk1*20+lk2*34;
    }else if(leakStyle==='cyan'){
     const td=clamp(1-(ny/0.46),0,1);
     const lk=td*td*(0.5+0.5*nx)*0.65*t;
     r+=lk*24;g+=lk*120;b+=lk*155;
    }
   }

   if(grAmt>0){
    const n=(Math.random()-0.5)*2*grAmt*(0.45+0.55*midW);
    r+=n;g+=n*0.96;b+=n*1.04;
   }
   d[i]=clamp8(r0+(r-r0)*t);
   d[i+1]=clamp8(g0+(g-g0)*t);
   d[i+2]=clamp8(b0+(b-b0)*t);
  }
 }
}

// Authentic Analog Red-Orange Highlight Halation Bloom (CineStill 800T / Backlit Film)
function drawFilmHalation(pg,w,h,halAmt){
 const amt=clamp(halAmt/100,0,1);
 if(amt<=0.01)return;
 const hw=Math.max(64,Math.round(w*0.25)),hh=Math.max(64,Math.round(h*0.25));
 const hCv=bc(hw,hh),hg=hCv.getContext('2d',{willReadFrequently:true});
 hg.drawImage(pg.canvas,0,0,hw,hh);
 const him=hg.getImageData(0,0,hw,hh),hd=him.data;
 for(let i=0;i<hd.length;i+=4){
  const lum=0.299*hd[i]+0.587*hd[i+1]+0.114*hd[i+2];
  const hi=clamp((lum-178)/77,0,1);
  const p=hi*hi;
  hd[i]=clamp8(p*255);
  hd[i+1]=clamp8(p*78);
  hd[i+2]=clamp8(p*24);
  hd[i+3]=clamp8(p*255);
 }
 hg.putImageData(him,0,0);
 pg.save();
 pg.globalCompositeOperation='screen';
 pg.globalAlpha=amt*0.72;
 pg.filter=`blur(${Math.max(4,Math.round(Math.min(w,h)*0.014))}px)`;
 pg.drawImage(hCv,0,0,w,h);
 pg.restore();
}

// Procedural Authentic Film Dust, Lint Fibers & Vertical Emulsion Scratches
function drawFilmDustAndScratches(pg,w,h,dustAmt){
 const amt=clamp(dustAmt/100,0,1);
 if(amt<=0.01)return;
 const rnd=mulberry32(dustSeed+Math.round(w*13+h*7));
 const minD=Math.min(w,h);
 pg.save();
 // Organic light dust specks
 const speckCount=Math.round(amt*130);
 for(let i=0;i<speckCount;i++){
  const x=rnd()*w,y=rnd()*h;
  const r=(0.4+rnd()*1.6)*(minD/900);
  const bright=rnd()>0.22;
  pg.fillStyle=bright?`rgba(255,250,242,${(0.18+rnd()*0.48)*amt})`:`rgba(18,16,14,${(0.16+rnd()*0.32)*amt})`;
  pg.beginPath();
  pg.ellipse(x,y,r*(0.7+rnd()*0.8),r*(0.6+rnd()*0.9),rnd()*Math.PI,0,Math.PI*2);
  pg.fill();
 }
 // Tiny curved film lint fibers
 const fiberCount=Math.round(amt*11);
 pg.lineCap='round';
 for(let i=0;i<fiberCount;i++){
  const x=rnd()*w,y=rnd()*h;
  const len=(8+rnd()*24)*(minD/900);
  const ang=rnd()*Math.PI*2;
  pg.strokeStyle=`rgba(255,248,236,${(0.22+rnd()*0.35)*amt})`;
  pg.lineWidth=Math.max(0.7,(0.6+rnd()*0.8)*(minD/1000));
  pg.beginPath();
  pg.moveTo(x,y);
  pg.quadraticCurveTo(x+Math.cos(ang+0.5)*len*0.5,y+Math.sin(ang+0.5)*len*0.5,x+Math.cos(ang)*len,y+Math.sin(ang)*len);
  pg.stroke();
 }
 // Subtle vertical film transport micro-scratches
 const scratchCount=Math.round(amt*4);
 for(let i=0;i<scratchCount;i++){
  const x=rnd()*w;
  const y0=rnd()*h*0.4;
  const y1=y0+(0.35+rnd()*0.65)*h;
  pg.strokeStyle=`rgba(255,252,245,${(0.08+rnd()*0.16)*amt})`;
  pg.lineWidth=Math.max(0.6,minD/1400);
  pg.beginPath();pg.moveTo(x,y0);pg.lineTo(x+(rnd()-0.5)*2,y1);pg.stroke();
 }
 pg.restore();
}

// Glossy Instant Polaroid Specular Surface Sheen
function drawPolaroidGlossSheen(pg,w,h,chemAmt){
 const amt=clamp(chemAmt/100,0,1);
 if(amt<=0.02)return;
 pg.save();
 pg.globalCompositeOperation='screen';
 const gr=pg.createLinearGradient(0,0,w*0.85,h*0.9);
 gr.addColorStop(0,`rgba(255,255,255,${(0.11*amt).toFixed(3)})`);
 gr.addColorStop(0.26,`rgba(255,255,255,${(0.02*amt).toFixed(3)})`);
 gr.addColorStop(0.48,'rgba(255,255,255,0)');
 gr.addColorStop(0.72,`rgba(255,250,240,${(0.055*amt).toFixed(3)})`);
 gr.addColorStop(1,'rgba(255,255,255,0)');
 pg.fillStyle=gr;
 pg.fillRect(0,0,w,h);
 pg.restore();
}

async function drawDateStamp(g,x,y,photoW,photoH){
 try{if(typeof ensureFont==='function')await ensureFont('Orbitron')}catch{}
 const now=new Date();
 const yy=String(now.getFullYear()).slice(-2);
 const mm=String(now.getMonth()+1).padStart(2,'0');
 const dd=String(now.getDate()).padStart(2,'0');
 const txt=`'${yy}  ${mm}  ${dd}`;
 const sz=Math.max(13,Math.round(Math.min(photoW,photoH)*0.036));
 g.save();
 g.font=`700 ${sz}px "Orbitron","VT323",ui-monospace,monospace`;
 g.textAlign='right';g.textBaseline='bottom';
 const px=x+photoW-sz*0.85,py=y+photoH-sz*0.72;
 g.shadowColor='rgba(255,48,0,0.92)';
 g.shadowBlur=Math.max(6,sz*0.38);
 g.fillStyle='#ff5a1f';
 g.fillText(txt,px,py);
 g.shadowBlur=Math.max(2,sz*0.14);
 g.fillStyle='#ff9a44';
 g.fillText(txt,px,py);
 g.restore();
}

async function renderPolaroidLive(){
 if(!base){showToast('Open an image first',1400);return}
 const seq=++polRenderSeq;
 if(!polSrc){
  pushU(cropSnap());
  polSrc={
   W,H,
   base:new ImageData(new Uint8ClampedArray(base.data),W,H),
   orig:new ImageData(new Uint8ClampedArray(orig.data),W,H)
  };
  polOffset={x:0,y:0};
 }
 polActive=true;
 const sw=polSrc.W,sh=polSrc.H;
 const frameMode=$('pol-frame')?.value||'gloss600';
 const intensity=+$('pol-int')?.value||88;
 const extraGrain=+$('pol-grain')?.value||14;
 const ageAmt=+$('pol-age')?.value||14;
 const frameAge=clamp((+$('pol-frame-age')?.value||0)/100,0,1);
 const halAmt=+$('pol-halation')?.value||0;
 const flashAmt=+$('pol-flash')?.value||0;
 const chemAmt=+$('pol-chem')?.value||0;
 const dustAmt=+$('pol-dust')?.value||0;
 const leakStyle=$('pol-leak-style')?.value||($('pol-leak')?.checked?'warm':'off');
 const dateOn=!!$('pol-date')?.checked;
 const caption=($('pol-cap')?.value||'').trim();
 const fontStyle=$('pol-font')?.value||'sharpie';
 const inkCol=$('pol-ink')?.value||'#1c1b1a';
 const capSizePct=+$('pol-capsz')?.value||100;
 const customCol=$('pol-col')?.value||'#d6d1c4';

 const photoCv=bc(sw,sh),pg=photoCv.getContext('2d',{willReadFrequently:true});
 const im=new ImageData(new Uint8ClampedArray(polSrc.base.data),sw,sh);
 applyColorScience(im,selectedStock,intensity,extraGrain,ageAmt,leakStyle,flashAmt,chemAmt);
 pg.putImageData(im,0,0);
 drawFilmHalation(pg,sw,sh,halAmt);
 drawFilmDustAndScratches(pg,sw,sh,dustAmt);
 if(frameMode==='gloss600'||chemAmt>15)drawPolaroidGlossSheen(pg,sw,sh,frameMode==='gloss600'?Math.max(45,chemAmt):chemAmt);
 if(dateOn)await drawDateStamp(pg,0,0,sw,sh);
 if(seq!==polRenderSeq)return;

 let side=0,top=0,bot=0,nw=sw,nh=sh,outCv=photoCv;
 if(frameMode!=='none'){
  const md=Math.min(sw,sh);
  if(frameMode==='strip35'){
   side=Math.round(md*0.095);top=Math.round(md*0.06);bot=Math.round(md*0.11);
  }else if(frameMode==='film120'){
   side=Math.round(md*0.075);top=Math.round(md*0.085);bot=Math.round(md*0.095);
  }else if(frameMode==='super8'){
   side=Math.round(md*0.11);top=Math.round(md*0.055);bot=Math.round(md*0.055);
  }else if(frameMode==='instaxmini'){
   side=Math.round(md*0.07);top=Math.round(md*0.08);bot=Math.round(md*0.24);
  }else{
   side=Math.round(md*(frameMode==='wide'?0.065:0.075));
   top=side;
   bot=Math.round(md*(frameMode==='wide'?0.22:0.27));
  }
  nw=sw+side*2;nh=sh+top+bot;
  outCv=bc(nw,nh);
  const g=outCv.getContext('2d');

  if(frameMode==='gold'){
   const gr=g.createLinearGradient(0,0,nw,nh);
   gr.addColorStop(0,'#c9a659');gr.addColorStop(0.5,'#f1dd9c');gr.addColorStop(1,'#ad8639');
   g.fillStyle=gr;
  }else{
   const paperCols={
    gloss600:'#f7f5ef',classic:'#f5f3ec',aged:'#e7dec6',black:'#17171a',
    instaxmini:'#faf9f6',wide:'#f5f3ec',mint:'#d7e8dc',blush:'#f2dce0',
    sky:'#d6e6f2',terra:'#c96f4d',strip35:'#101013',film120:'#0d0d10',
    super8:'#0e0e11',custom:customCol
   };
   g.fillStyle=paperCols[frameMode]||'#f5f3ec';
  }
  g.fillRect(0,0,nw,nh);

  // Tactile paper grain + Aged Frame patina
  const pIm=g.getImageData(0,0,nw,nh),pd=pIm.data;
  const totalAge=frameMode==='aged'?Math.max(0.55,frameAge):frameAge;
  const paperNoise=4+totalAge*14;
  for(let i=0;i<pd.length;i+=4){
   const n=(Math.random()-0.5)*paperNoise*2;
   let r=pd[i]+n,gr=pd[i+1]+n,b=pd[i+2]+n;
   if(totalAge>0){r-=totalAge*6;gr-=totalAge*14;b-=totalAge*34}
   pd[i]=clamp8(r);pd[i+1]=clamp8(gr);pd[i+2]=clamp8(b);
  }
  g.putImageData(pIm,0,0);

  if(totalAge>0){
   const rad=g.createRadialGradient(nw/2,nh/2,Math.min(nw,nh)*0.30,nw/2,nh/2,Math.max(nw,nh)*0.72);
   rad.addColorStop(0,'rgba(140,104,52,0)');
   rad.addColorStop(1,`rgba(115,82,38,${(0.28*totalAge).toFixed(3)})`);
   g.fillStyle=rad;g.fillRect(0,0,nw,nh);
  }

  // 35mm sprocket holes + Kodak edge markings
  if(frameMode==='strip35'){
   g.fillStyle='#ececef';
   const hw=Math.max(8,Math.round(side*0.42)),hh=Math.round(hw*1.35),gap=Math.round(hh*1.65);
   for(let y=top;y<nh-top-hh;y+=gap){
    g.beginPath();g.roundRect(Math.round((side-hw)/2),y,hw,hh,3);g.fill();
    g.beginPath();g.roundRect(nw-side+Math.round((side-hw)/2),y,hw,hh,3);g.fill();
   }
   g.fillStyle='rgba(245,168,62,0.82)';
   g.font=`700 ${Math.max(10,Math.round(bot*0.26))}px ui-monospace,Consolas,monospace`;
   g.textAlign='left';g.textBaseline='middle';
   g.fillText(`${selectedStock.name.toUpperCase()}   24A   ▶`,side,top+sh+bot*0.52);
  }

  // 120 Medium Format rebate with Hasselblad V-notches + frame markings
  if(frameMode==='film120'){
   g.fillStyle='rgba(244,178,72,0.82)';
   g.font=`700 ${Math.max(10,Math.round(top*0.30))}px ui-monospace,Consolas,monospace`;
   g.textAlign='left';g.textBaseline='middle';
   g.fillText(`KODAK ${selectedStock.name.toUpperCase()}  ·  120`,side,top*0.48);
   g.textAlign='right';
   g.fillText('12A   ▸',nw-side,top+sh+bot*0.52);
  }

  // Super 8 side perforation
  if(frameMode==='super8'){
   g.fillStyle='#f0ede6';
   const pw=Math.max(10,Math.round(side*0.46)),ph=Math.round(pw*1.45);
   g.beginPath();g.roundRect(Math.round((side-pw)/2),Math.round((nh-ph)/2),pw,ph,Math.max(3,pw*0.2));g.fill();
  }

  // Draw the photo (Super 8 uses rounded film gate corners!)
  if(frameMode==='super8'){
   g.save();
   g.beginPath();g.roundRect(side,top,sw,sh,Math.max(8,md*0.032));g.clip();
   g.drawImage(photoCv,side,top,sw,sh);
   g.restore();
  }else{
   g.drawImage(photoCv,side,top,sw,sh);
  }

  // Medium format Hasselblad V-notch on left edge
  if(frameMode==='film120'){
   const ny=top+sh*0.28,ns=Math.max(5,md*0.012);
   g.fillStyle='#0d0d10';
   g.beginPath();g.moveTo(side-1,ny-ns);g.lineTo(side+ns*1.3,ny);g.lineTo(side-1,ny+ns);g.closePath();g.fill();
  }

  // Polaroid 600 Glossy realistic recessed inner bevel shadow + bottom developer pod ridge
  if(frameMode==='gloss600'){
   g.save();
   const topSh=g.createLinearGradient(0,top,0,top+Math.max(6,side*0.22));
   topSh.addColorStop(0,'rgba(0,0,0,0.22)');topSh.addColorStop(1,'rgba(0,0,0,0)');
   g.fillStyle=topSh;g.fillRect(side,top,sw,Math.max(6,side*0.22));
   const botEdge=g.createLinearGradient(0,top+sh,0,top+sh+Math.max(4,bot*0.06));
   botEdge.addColorStop(0,'rgba(255,255,255,0.65)');botEdge.addColorStop(1,'rgba(255,255,255,0)');
   g.fillStyle=botEdge;g.fillRect(side,top+sh,sw,Math.max(4,bot*0.06));
   // Subtle glossy sheen across entire 600 border too
   const gloss=g.createLinearGradient(0,0,nw,nh);
   gloss.addColorStop(0,'rgba(255,255,255,0.08)');
   gloss.addColorStop(0.5,'rgba(255,255,255,0)');
   gloss.addColorStop(1,'rgba(0,0,0,0.04)');
   g.fillStyle=gloss;g.fillRect(0,0,nw,nh);
   g.restore();
  }

  const isDarkFrame=frameMode==='black'||frameMode==='strip35'||frameMode==='film120'||frameMode==='super8'||frameMode==='terra';
  g.strokeStyle=isDarkFrame?'rgba(255,255,255,0.09)':'rgba(0,0,0,0.14)';
  g.lineWidth=Math.max(1.5,side*0.022);
  if(frameMode!=='super8')g.strokeRect(side,top,sw,sh);

  if(caption){
   const fontMap={
    sharpie:{fam:'Permanent Marker',wt:'400',scale:0.31,tilt:-0.02,bleed:true},
    hand:{fam:'Caveat',wt:'700',scale:0.37,tilt:-0.015,bleed:false},
    pen:{fam:'Gloria Hallelujah',wt:'400',scale:0.26,tilt:-0.01,bleed:false},
    script:{fam:'Satisfy',wt:'400',scale:0.34,tilt:0,bleed:false},
    typewriter:{fam:'Special Elite',wt:'400',scale:0.26,tilt:0,bleed:false},
    mono:{fam:'Space Mono',wt:'700',scale:0.22,tilt:0,bleed:false}
   };
   const fm=fontMap[fontStyle]||fontMap.sharpie;
   try{if(typeof ensureFont==='function')await ensureFont(fm.fam)}catch{}
   if(seq!==polRenderSeq)return;
   const cSz=Math.max(18,Math.round(bot*fm.scale*(capSizePct/100)));
   g.save();
   g.translate(nw/2,top+sh+bot*0.52);
   if(fm.tilt)g.rotate(fm.tilt);
   g.font=`${fm.wt} ${cSz}px "${fm.fam}",cursive,sans-serif`;
   g.textAlign='center';g.textBaseline='middle';
   const useCol=(isDarkFrame&&inkCol==='#1c1b1a')?'#f2f2f5':inkCol;
   g.fillStyle=useCol;
   if(fm.bleed){
    g.shadowColor=useCol;
    g.shadowBlur=Math.max(1.2,cSz*0.035);
    g.globalAlpha=0.92;
   }else{
    g.globalAlpha=0.88;
   }
   g.fillText(caption,0,0,nw-side*2.2);
   g.restore();
  }
 }

 const finalIm=outCv.getContext('2d').getImageData(0,0,nw,nh);
 const dx=side-polOffset.x,dy=top-polOffset.y;
 polOffset={x:side,y:top};
 W=nw;H=nh;c.width=W;c.height=H;
 base=new ImageData(new Uint8ClampedArray(finalIm.data),W,H);
 orig=new ImageData(new Uint8ClampedArray(finalIm.data),W,H);
 sel=null;
 if(dx||dy)layers.forEach(l=>{l.x+=dx;l.y+=dy});
 outIm=null;fcache=null;cdirty=true;SCR.clear();jit=null;
 if(zoomV&&$('zoom').value!=='0')c.style.width=W*zoomV+'px';
 film?.rememberPixels();
 CR=tab==='crop'?cropInit():null;
 extract();updInfo();refreshLayers();if(typeof cropInfo==='function')cropInfo();draw();
 const clr=$('pol-clear');if(clr)clr.disabled=false;
}

function schedulePolaroid(){
 if(!base)return;
 clearTimeout(polTimer);
 polTimer=setTimeout(renderPolaroidLive,45);
}

function clearPolaroid(){
 if(!polSrc||!polActive)return;
 pushU(cropSnap());
 const dx=-polOffset.x,dy=-polOffset.y;
 W=polSrc.W;H=polSrc.H;c.width=W;c.height=H;
 base=new ImageData(new Uint8ClampedArray(polSrc.base.data),W,H);
 orig=new ImageData(new Uint8ClampedArray(polSrc.orig.data),W,H);
 if(dx||dy)layers.forEach(l=>{l.x+=dx;l.y+=dy});
 polSrc=null;polActive=false;polOffset={x:0,y:0};
 outIm=null;fcache=null;cdirty=true;SCR.clear();jit=null;
 if(zoomV&&$('zoom').value!=='0')c.style.width=W*zoomV+'px';
 film?.rememberPixels();
 CR=tab==='crop'?cropInit():null;
 extract();updInfo();refreshLayers();if(typeof cropInfo==='function')cropInfo();draw();
 const clr=$('pol-clear');if(clr)clr.disabled=true;
 showToast('Removed Polaroid / Film look',1400);
}

/* Build 10 One-Click Analog Film & Polaroid Overlay Recipes */
const recGrid=$('pol-recipes-grid');
if(recGrid){
 recGrid.innerHTML=FILM_OVERLAY_RECIPES.map(r=>`<button type="button" class="pol-rec-chip" data-pr="${r.id}">${r.name}</button>`).join('');
 recGrid.addEventListener('click',e=>{
  const b=e.target.closest('[data-pr]');if(!b)return;
  const r=FILM_OVERLAY_RECIPES.find(x=>x.id===b.dataset.pr);if(!r)return;
  recGrid.querySelectorAll('.pol-rec-chip').forEach(x=>x.classList.toggle('on',x===b));
  const st=POLAROID_STOCKS.find(x=>x.id===r.stock)||POLAROID_STOCKS[0];
  selectedStock=st;
  $('pol-stock-grid')?.querySelectorAll('.pol-stock').forEach(x=>x.classList.toggle('on',x.dataset.ps===st.id));
  if($('pol-frame'))$('pol-frame').value=r.frame;
  if($('pol-int'))$('pol-int').value=String(r.int);
  if($('pol-grain'))$('pol-grain').value=String(r.grain);
  if($('pol-age'))$('pol-age').value=String(r.age);
  if($('pol-frame-age'))$('pol-frame-age').value=String(r.fage);
  if($('pol-halation'))$('pol-halation').value=String(r.hal);
  if($('pol-flash'))$('pol-flash').value=String(r.flash);
  if($('pol-chem'))$('pol-chem').value=String(r.chem);
  if($('pol-dust'))$('pol-dust').value=String(r.dust);
  if($('pol-leak-style'))$('pol-leak-style').value=r.leak;
  if($('pol-date'))$('pol-date').checked=!!r.date;
  syncFrameGrid();
  if(typeof syncAutoOutputs==='function')syncAutoOutputs();
  window._totoneSyncSliderFills?.();
  renderPolaroidLive();
 });
}

/* Build 18 Stock Cards - 1-Click Instant Switch! */
const grid=$('pol-stock-grid');
if(grid){
 grid.innerHTML=POLAROID_STOCKS.map((st,idx)=>`<button type="button" class="pol-stock${idx===0?' on':''}" data-ps="${st.id}"><i style="background:${st.swatch}"></i><span>${st.name}</span><small>${st.tag}</small></button>`).join('');
 grid.addEventListener('click',e=>{
  const b=e.target.closest('[data-ps]');if(!b)return;
  const st=POLAROID_STOCKS.find(x=>x.id===b.dataset.ps);if(!st)return;
  selectedStock=st;
  grid.querySelectorAll('.pol-stock').forEach(x=>x.classList.toggle('on',x===b));
  const fr=$('pol-frame');
  if(fr){
   if(['quicksnap','funsaver','hp5','cinestill','gold200','lomo','portra400','ektar100','superia400','contax'].includes(st.id)){
    if(!polActive)fr.value='none';
   }else if(st.id==='aged98'||st.id==='sepia74'){
    if(fr.value==='none')fr.value='aged';
   }else if(fr.value==='none'){
    fr.value='gloss600';
   }
   syncFrameGrid();
  }
  renderPolaroidLive();
 });
}

/* Build 16 Visual Polaroid & Analog Frame Preview Cards */
const frameGrid=$('pol-frame-grid');
function syncFrameGrid(){
 const val=$('pol-frame')?.value||'gloss600';
 frameGrid?.querySelectorAll('.pol-fcard').forEach(b=>b.classList.toggle('on',b.dataset.pf===val));
 const colRow=$('pol-col-row');
 if(colRow)colRow.hidden=val!=='custom';
}
if(frameGrid){
 frameGrid.innerHTML=FRAME_PREVIEWS.map(f=>`<button type="button" class="pol-fcard${f.id==='gloss600'?' on':''}" data-pf="${f.id}"><span class="pf-mini${f.wide?' wide':''}${f.none?' none':''}${f.strip?' strip':''}" style="background:${f.bg};padding-bottom:${f.chin}px"><i style="background:${f.photo}"></i></span><small>${f.name}</small></button>`).join('');
 frameGrid.addEventListener('click',e=>{
  const b=e.target.closest('[data-pf]');if(!b)return;
  const fr=$('pol-frame');
  if(fr){fr.value=b.dataset.pf;syncFrameGrid();renderPolaroidLive()}
 });
}
$('pol-frame')?.addEventListener('change',()=>{syncFrameGrid();renderPolaroidLive()});
syncFrameGrid();

/* Live-updating sliders, toggles, font, ink & caption */
['pol-int','pol-grain','pol-age','pol-frame-age','pol-halation','pol-flash','pol-chem','pol-dust','pol-capsz','pol-col','pol-ink'].forEach(id=>{
 $(id)?.addEventListener('input',()=>{
  if(polActive||base)schedulePolaroid();
 });
});
['pol-leak','pol-leak-style','pol-date','pol-font'].forEach(id=>{
 $(id)?.addEventListener('change',()=>{
  if(base)renderPolaroidLive();
 });
});
$('pol-dust-seed')?.addEventListener('click',()=>{
 dustSeed=(dustSeed*1664525+1013904223)>>>0;
 if(base)renderPolaroidLive();
});
$('pol-cap')?.addEventListener('input',()=>{
 if(base)schedulePolaroid();
});
document.querySelectorAll('#pol-ink-swatches button').forEach(btn=>{
 btn.addEventListener('click',()=>{
  const ink=$('pol-ink');
  if(ink){ink.value=btn.dataset.ink;if(base)renderPolaroidLive()}
 });
});
$('pol-clear')?.addEventListener('click',()=>window.resetPolaroidStudio(false));
$('pol-reset-top')?.addEventListener('click',()=>window.resetPolaroidStudio(false));
window.openPolaroidMode=()=>{
 document.querySelector('#cat-tabs button[data-cat="color"]')?.click();
 document.querySelector('.tabs button[data-t="film"]')?.click();
 setTimeout(()=>$('polaroid-studio')?.scrollIntoView({behavior:'smooth',block:'start'}),60);
};
})();
