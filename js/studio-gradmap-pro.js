// Totone 10x Gradient Map Studio (v8.5.0)
// 16 live visual gradient map presets, real-time Hue Rotation & Saturation shift across all stops,
// Reverse / Evenly Distribute / Auto-Sample Shadow-to-Highlight from Photo / Copy CSS gradient.
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const toast=(m,ms=1400)=>{if(typeof showToast==='function')showToast(m,ms)};

 const GM_PRESETS=[
  {name:'Infrared Aero',cols:['#140818','#7e1038','#e62e5c','#ffd6e0'],pos:[0,38,74,100]},
  {name:'Cyanotype',cols:['#081426','#133a63','#4e89b8','#eef4f8'],pos:[0,36,72,100]},
  {name:'Kodak Gold',cols:['#1c120c','#6c3a1f','#d88c3a','#fff2cc'],pos:[0,34,70,100]},
  {name:'Cyber Neon',cols:['#0b0720','#2d1b69','#00c2d1','#ff4fa3'],pos:[0,32,68,100]},
  {name:'Thermal Heat',cols:['#0c0824','#5f167f','#df3b3b','#fff066'],pos:[0,35,70,100]},
  {name:'Noir Silver',cols:['#090a0c','#30343b','#9aa0aa','#f5f7fa'],pos:[0,35,72,100]},
  {name:'Sunset Cinema',cols:['#1a1026','#6e2c52','#e06c4e','#ffe3a3'],pos:[0,33,68,100]},
  {name:'Acid Chrome',cols:['#0d1412','#1e4a3b','#96e055','#f4ffe0'],pos:[0,34,72,100]},
  {name:'Emerald Film',cols:['#081814','#144d3e','#5ca684','#e5f2e8'],pos:[0,36,70,100]},
  {name:'Warm Sepia',cols:['#1b140e','#5e4633','#b59676','#f6efe4'],pos:[0,36,72,100]},
  {name:'Cobalt Night',cols:['#060d1f','#132d6b','#3b76e8','#d6e6ff'],pos:[0,35,70,100]},
  {name:'Rose Quartz',cols:['#241219','#7a3b52','#d8889e','#fdf0f3'],pos:[0,36,72,100]},
  {name:'Desert Dune',cols:['#241914','#7a523c','#cfa076','#f7ebdc'],pos:[0,35,70,100]},
  {name:'Neon Tokyo',cols:['#0b0d1c','#212a63','#d92672','#6ee7f0'],pos:[0,32,68,100]},
  {name:'Editorial Cream',cols:['#1c1a17','#585147','#b3a999','#f5f1e8'],pos:[0,36,72,100]},
  {name:'Solarize Pop',cols:['#f5f0e6','#e04832','#1d3557','#0b0c10'],pos:[0,33,68,100]}
 ];

 let baseStops=null,basePos=null;

 function hexToRgb(h){
  const m=(h||'#000000').replace('#','');
  const n=parseInt(m.length===3?m.split('').map(x=>x+x).join(''):m,16)||0;
  return [(n>>16)&255,(n>>8)&255,n&255];
 }
 function rgbToHex(r,g,b){
  return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
 }
 function rgbToHsl(r,g,b){
  r/=255;g/=255;b/=255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;
  let h=0,s=0,l=(mx+mn)/2;
  if(d!==0){
   s=l>0.5?d/(2-mx-mn):d/(mx+mn);
   if(mx===r)h=((g-b)/d+(g<b?6:0));
   else if(mx===g)h=((b-r)/d+2);
   else h=((r-g)/d+4);
   h*=60;
  }
  return [h,s,l];
 }
 function hslToRgb(h,s,l){
  h=((h%360)+360)%360;
  const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
  let r=0,g=0,b=0;
  if(h<60){r=c;g=x}else if(h<120){r=x;g=c}else if(h<180){g=c;b=x}
  else if(h<240){g=x;b=c}else if(h<300){r=x;b=c}else{r=c;b=x}
  return [(r+m)*255,(g+m)*255,(b+m)*255];
 }

 function applyGradient(cols,pos){
  if(typeof setStops==='function'){
   const en=$('gradient-enabled');
   if(en)en.checked=true;
   setStops([...cols],[...pos],true);
   baseStops=[...cols];basePos=[...pos];
   if($('gm-hue-shift')){$('gm-hue-shift').value=0;const o=$('gm-hue-shift').nextElementSibling;if(o)o.textContent='0°'}
   if($('gm-sat-shift')){$('gm-sat-shift').value=0;const o=$('gm-sat-shift').nextElementSibling;if(o)o.textContent='0%'}
  }
 }

 function captureCurrentStops(){
  if(typeof stops!=='undefined'&&Array.isArray(stops)&&stops.length>=2){
   baseStops=[...stops];
   basePos=Array.isArray(stopPos)&&stopPos.length===stops.length?[...stopPos]:stops.map((_,i)=>Math.round((i/(stops.length-1))*100));
   return true;
  }
  return false;
 }

 function applyStopShift(){
  if(!baseStops&&!captureCurrentStops())return;
  const dh=+$('gm-hue-shift')?.value||0;
  const ds=(+$('gm-sat-shift')?.value||0)/100;
  const shifted=baseStops.map(hex=>{
   const [r,g,b]=hexToRgb(hex);
   const [h,s,l]=rgbToHsl(r,g,b);
   const [nr,ng,nb]=hslToRgb(h+dh,Math.max(0,Math.min(1,s+ds)),l);
   return rgbToHex(nr,ng,nb);
  });
  if(typeof setStops==='function'){
   if($('gradient-enabled'))$('gradient-enabled').checked=true;
   setStops(shifted,[...basePos],true);
  }
 }

 function sampleGradientFromImage(img){
  const t=document.createElement('canvas');t.width=64;t.height=64;
  t.getContext('2d').drawImage(img,0,0,64,64);
  const d=t.getContext('2d').getImageData(0,0,64,64).data;
  const buckets=[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
  for(let i=0;i<d.length;i+=4){
   if(d[i+3]<128)continue;
   const lum=0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2];
   const b=Math.min(3,Math.floor(lum/64));
   buckets[b][0]+=d[i];buckets[b][1]+=d[i+1];buckets[b][2]+=d[i+2];buckets[b][3]++;
  }
  const fallback=['#14151a','#4e5461','#9ea6b5','#f2f4f7'];
  const cols=buckets.map((bk,i)=>bk[3]?rgbToHex(bk[0]/bk[3],bk[1]/bk[3],bk[2]/bk[3]):fallback[i]);
  applyGradient(cols,[0,34,68,100]);
  toast('Copied 4-stop gradient map from reference photo');
 }

 // Reinhard LAB statistical color grade transfer (100% local)
 function rgbToLabApprox(r,g,b){
  r/=255;g/=255;b/=255;
  const L=0.3811*r+0.5783*g+0.0402*b;
  const M=0.1967*r+0.7244*g+0.0782*b;
  const S=0.0241*r+0.1288*g+0.8444*b;
  const l=Math.log10(Math.max(1e-4,L)),m=Math.log10(Math.max(1e-4,M)),s=Math.log10(Math.max(1e-4,S));
  return [
   0.57735*(l+m+s),
   0.40825*(l+m-2*s),
   0.70711*(l-m)
  ];
 }
 function labApproxToRgb(L,A,B){
  const l=0.57735*L+0.40825*A+0.70711*B;
  const m=0.57735*L+0.40825*A-0.70711*B;
  const s=0.57735*L-0.81650*A;
  const L1=Math.pow(10,l),M1=Math.pow(10,m),S1=Math.pow(10,s);
  return [
   Math.max(0,Math.min(255,Math.round((4.4679*L1-3.5873*M1+0.1193*S1)*255))),
   Math.max(0,Math.min(255,Math.round((-1.2186*L1+2.3809*M1-0.1624*S1)*255))),
   Math.max(0,Math.min(255,Math.round((0.0497*L1-0.2439*M1+1.2045*S1)*255)))
  ];
 }
 function computeLabStats(data,step=4){
  let sL=0,sA=0,sB=0,n=0;
  for(let i=0;i<data.length;i+=4*step){
   if(data[i+3]<128)continue;
   const [l,a,b]=rgbToLabApprox(data[i],data[i+1],data[i+2]);
   sL+=l;sA+=a;sB+=b;n++;
  }
  if(!n)return {m:[0,0,0],sd:[1,1,1]};
  const mL=sL/n,mA=sA/n,mB=sB/n;
  let vL=0,vA=0,vB=0;
  for(let i=0;i<data.length;i+=4*step){
   if(data[i+3]<128)continue;
   const [l,a,b]=rgbToLabApprox(data[i],data[i+1],data[i+2]);
   vL+=(l-mL)*(l-mL);vA+=(a-mA)*(a-mA);vB+=(b-mB)*(b-mB);
  }
  return {m:[mL,mA,mB],sd:[Math.max(0.01,Math.sqrt(vL/n)),Math.max(0.01,Math.sqrt(vA/n)),Math.max(0.01,Math.sqrt(vB/n))]};
 }

 function copyColorGradeFromRef(refImg,mix,toneOnly){
  if(typeof base==='undefined'||!base){toast('Open an image to edit first.');return}
  const refCv=document.createElement('canvas');refCv.width=128;refCv.height=128;
  refCv.getContext('2d').drawImage(refImg,0,0,128,128);
  const refStats=computeLabStats(refCv.getContext('2d').getImageData(0,0,128,128).data,1);
  const srcStats=computeLabStats(base.data,4);
  if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
  const d=base.data;
  const rL=Math.min(2.2,refStats.sd[0]/srcStats.sd[0]);
  const rA=Math.min(2.2,refStats.sd[1]/srcStats.sd[1]);
  const rB=Math.min(2.2,refStats.sd[2]/srcStats.sd[2]);
  for(let i=0;i<d.length;i+=4){
   if(d[i+3]===0)continue;
   const [l,a,b]=rgbToLabApprox(d[i],d[i+1],d[i+2]);
   const nL=(l-srcStats.m[0])*rL+refStats.m[0];
   const nA=toneOnly?a:(a-srcStats.m[1])*rA+refStats.m[1];
   const nB=toneOnly?b:(b-srcStats.m[2])*rB+refStats.m[2];
   const [nr,ng,nb]=labApproxToRgb(nL,nA,nB);
   d[i]=Math.round(d[i]*(1-mix)+nr*mix);
   d[i+1]=Math.round(d[i+1]*(1-mix)+ng*mix);
   d[i+2]=Math.round(d[i+2]*(1-mix)+nb*mix);
  }
  if(typeof draw==='function')draw(true);
  toast(toneOnly?'Copied contrast and tone from reference photo':'Copied color grade from reference photo');
 }

 function initGradMapPro(){
  const grid=$('gm-pro-presets');
  if(!grid)return;
  grid.innerHTML='';
  GM_PRESETS.forEach(p=>{
   const btn=document.createElement('button');
   btn.type='button';
   btn.className='gm-pre-card';
   const cssStops=p.cols.map((c,i)=>`${c} ${p.pos[i]}%`).join(', ');
   btn.innerHTML=`<span class="gm-pre-bar" style="background:linear-gradient(90deg,${cssStops})"></span><small>${p.name}</small>`;
   btn.addEventListener('click',()=>{
    applyGradient(p.cols,p.pos);
    if(typeof toast==='function')toast('Applied '+p.name);
   });
   grid.appendChild(btn);
  });

  $('gm-hue-shift')?.addEventListener('input',e=>{
   const o=e.target.nextElementSibling;if(o)o.textContent=(+e.target.value>0?'+':'')+e.target.value+'°';
   applyStopShift();
  });
  $('gm-sat-shift')?.addEventListener('input',e=>{
   const o=e.target.nextElementSibling;if(o)o.textContent=(+e.target.value>0?'+':'')+e.target.value+'%';
   applyStopShift();
  });
  $('gm-pro-reverse')?.addEventListener('click',()=>{
   if(!captureCurrentStops())return;
   const revCols=[...baseStops].reverse();
   const revPos=[...basePos].reverse().map(p=>100-p);
   applyGradient(revCols,revPos);
  });
  $('gm-pro-even')?.addEventListener('click',()=>{
   if(!captureCurrentStops())return;
   const evenPos=baseStops.map((_,i)=>Math.round((i/(baseStops.length-1))*100));
   applyGradient(baseStops,evenPos);
  });
  $('gm-pro-sample')?.addEventListener('click',()=>$('gm-sample-file')?.click());
  $('gm-sample-file')?.addEventListener('change',e=>{
   const f=e.target.files?.[0];if(!f)return;
   const img=new Image();
   img.onload=()=>{sampleGradientFromImage(img);URL.revokeObjectURL(img.src)};
   img.src=URL.createObjectURL(f);
   e.target.value='';
  });

  // Top Header Complete Reset Photo / Look button
  $('hdr-reset-look')?.addEventListener('click',()=>$('rlook')?.click());

  // Copy Look from Another Photo section (Color -> Grade)
  let clRefImg=null;
  $('cl-ref-btn')?.addEventListener('click',()=>$('cl-ref-file')?.click());
  $('cl-ref-file')?.addEventListener('change',e=>{
   const f=e.target.files?.[0];if(!f)return;
   const img=new Image();
   img.onload=()=>{
    clRefImg=img;
    if($('cl-ref-info'))$('cl-ref-info').hidden=false;
    if($('cl-ref-name'))$('cl-ref-name').textContent=f.name;
    const th=$('cl-ref-thumb');
    if(th){const g=th.getContext('2d');g.clearRect(0,0,th.width,th.height);g.drawImage(img,0,0,th.width,th.height)}
    // Extract 6 dominant luminance-sorted swatches
    const sc=document.createElement('canvas');sc.width=48;sc.height=48;
    sc.getContext('2d').drawImage(img,0,0,48,48);
    const d=sc.getContext('2d').getImageData(0,0,48,48).data;
    const bks=Array.from({length:6},()=>[0,0,0,0]);
    for(let i=0;i<d.length;i+=4){
     if(d[i+3]<128)continue;
     const l=0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2];
     const bi=Math.min(5,Math.floor(l/43));
     bks[bi][0]+=d[i];bks[bi][1]+=d[i+1];bks[bi][2]+=d[i+2];bks[bi][3]++;
    }
    const swWrap=$('cl-swatches');
    if(swWrap){
     swWrap.innerHTML='';
     bks.forEach(bk=>{
      if(!bk[3])return;
      const hx=rgbToHex(bk[0]/bk[3],bk[1]/bk[3],bk[2]/bk[3]);
      const b=document.createElement('button');
      b.type='button';b.style.background=hx;b.title='Click to copy '+hx.toUpperCase();
      b.addEventListener('click',()=>{navigator.clipboard?.writeText(hx);toast('Copied '+hx.toUpperCase())});
      swWrap.appendChild(b);
     });
    }
    URL.revokeObjectURL(img.src);
   };
   img.src=URL.createObjectURL(f);
   e.target.value='';
  });
  $('cl-mix')?.addEventListener('input',e=>{const o=e.target.nextElementSibling;if(o)o.textContent=e.target.value+'%'});
  $('cl-match-grade')?.addEventListener('click',()=>{
   if(!clRefImg){toast('Upload a reference photo first.');return}
   copyColorGradeFromRef(clRefImg,(+$('cl-mix')?.value||80)/100,false);
  });
  $('cl-match-tone')?.addEventListener('click',()=>{
   if(!clRefImg){toast('Upload a reference photo first.');return}
   copyColorGradeFromRef(clRefImg,(+$('cl-mix')?.value||80)/100,true);
  });
  $('cl-match-gm')?.addEventListener('click',()=>{
   if(!clRefImg){toast('Upload a reference photo first.');return}
   sampleGradientFromImage(clRefImg);
  });
  $('gm-pro-css')?.addEventListener('click',()=>{
   if(!captureCurrentStops()){if(typeof toast==='function')toast('Enable a gradient map first.');return}
   const css=`linear-gradient(90deg, ${baseStops.map((c,i)=>`${c} ${basePos[i]}%`).join(', ')})`;
   navigator.clipboard?.writeText(css).then(()=>{
    if(typeof toast==='function')toast('Copied CSS linear-gradient to clipboard');
   }).catch(()=>{if(typeof toast==='function')toast(css)});
  });

  // Quick Export Presets (#ex-quick-presets)
  document.querySelectorAll('#ex-quick-presets [data-exp]').forEach(btn=>{
   btn.addEventListener('click',()=>{
    const p=btn.dataset.exp,f=$('exf'),s=$('exs'),q=$('exq'),limOn=$('ex-limit-on'),limVal=$('ex-limit-val'),limUnit=$('ex-limit-unit');
    if(!f||!s||!q)return;
    if(p==='discord'){f.value='webp';s.value='-2048';q.value=88;if(limOn)limOn.checked=true;if(limVal)limVal.value='9.5';if(limUnit)limUnit.value='MB'}
    else if(p==='ig'){f.value='jpg';s.value='-2048';q.value=95;if(limOn)limOn.checked=false}
    else if(p==='web'){f.value='webp';s.value='-2048';q.value=82;if(limOn)limOn.checked=false}
    else if(p==='print'){f.value='png';s.value='1';q.value=100;if(limOn)limOn.checked=false}
    [f,s,q,limOn].forEach(el=>el?.dispatchEvent(new Event('change',{bubbles:true})));
    q.dispatchEvent(new Event('input',{bubbles:true}));
    if(typeof toast==='function')toast('Export preset: '+btn.textContent);
   });
  });
 }

 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initGradMapPro);
 else initGradMapPro();
})();
