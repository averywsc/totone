/* ============================================================================
   Totone Type Lab (v16.7.0) — Variable Font, Curved Path & 3D Chrome Typography
   - 10 Studio Display & Editorial Fonts (Satoshi, Instrument Sans, JetBrains Mono,
     Georgia Serif, Impact Condensed, Monospace, etc.)
   - Variable Font Weight (300..900), Size, Letter Tracking, Slant/Skew, All-Caps
   - 5 Path Layouts: Straight Editorial, Upper Arch, Full Circle Badge, Sine Wave,
     Perspective Tilt
   - 6 3D & Foil Finishes: Matte Ink, 3D Extruded Block, Liquid Chrome 3D,
     24K Gold Foil, Holographic Prism, Kinetic Echo Outline
   - 1-Click Add Transparent Type Layer to Canvas, Send to Merch Mockup & Export SVG
   ============================================================================ */
(function(){
'use strict';

const $=id=>document.getElementById(id);
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const notify=(m,ms=1500)=>{if(typeof showToast==='function')showToast(m,ms)};

const FONTS=[
 {id:'Satoshi, "Instrument Sans", sans-serif',          name:'Satoshi Display'},
 {id:'"Instrument Sans", sans-serif',                   name:'Instrument Sans'},
 {id:'"JetBrains Mono", monospace',                     name:'JetBrains Mono'},
 {id:'Georgia, "Times New Roman", serif',               name:'Editorial Serif'},
 {id:'"Arial Black", Impact, sans-serif',               name:'Heavy Grotesk'},
 {id:'"Trebuchet MS", "Segoe UI", sans-serif',          name:'Swiss Neo'},
 {id:'"Courier New", monospace',                        name:'Typewriter Slab'}
];

const FINISHES=[
 {id:'matte',   name:'Matte Ink'},
 {id:'extrude', name:'3D Extrude'},
 {id:'chrome',  name:'Liquid Chrome'},
 {id:'gold',    name:'24K Gold Foil'},
 {id:'holo',    name:'Holographic'},
 {id:'echo',    name:'Kinetic Echo'}
];

const WARPS=[
 {id:'straight',name:'Straight'},
 {id:'arch',    name:'Upper Arch'},
 {id:'circle',  name:'Circle Badge'},
 {id:'wave',    name:'Sine Wave'},
 {id:'tilt',    name:'3D Tilt'}
];

const tstate={
 text:'TOTONE\nSTUDIO',
 sub:'ATELIER EDITION · 2026',
 font:FONTS[0].id,
 finish:'chrome',
 warp:'straight',
 color:'#f5f4f0',
 sideColor:'#353945',
 size:104,
 weight:800,
 tracking:6,
 slant:0,
 depth:14,
 curve:45,
 upper:true
};

function makeCv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}

function drawTrackedLine(g,str,cx,cy,tracking,mode){
 const chars=[...str];
 if(!chars.length)return;
 const widths=chars.map(ch=>g.measureText(ch).width);
 const totalW=widths.reduce((a,b)=>a+b,0)+tracking*(chars.length-1);
 let x=cx-totalW/2;
 chars.forEach((ch,i)=>{
  const w=widths[i];
  if(mode==='stroke')g.strokeText(ch,x+w/2,cy);
  else g.fillText(ch,x+w/2,cy);
  x+=w+tracking;
 });
}

function drawWarpedTextPass(g,lines,w,h,mode){
 const cx=w/2,cy=h/2;
 const lh=tstate.size*1.02;
 const totalH=lines.length*lh;
 const yStart=cy-totalH/2+lh/2;

 if(tstate.warp==='straight'||tstate.warp==='tilt'){
  g.save();
  if(tstate.warp==='tilt'){
   g.translate(cx,cy);
   g.transform(1,-0.16,tstate.slant/100,1,0,0);
   g.translate(-cx,-cy);
  }else if(tstate.slant){
   g.translate(cx,cy);
   g.transform(1,0,-tstate.slant/100,1,0,0);
   g.translate(-cx,-cy);
  }
  lines.forEach((ln,idx)=>{
   drawTrackedLine(g,ln,cx,yStart+idx*lh,tstate.tracking,mode);
  });
  g.restore();
  return;
 }

 const joined=lines.join(' · ');
 const chars=[...joined];
 if(!chars.length)return;

 if(tstate.warp==='wave'){
  const widths=chars.map(ch=>g.measureText(ch).width);
  const totalW=widths.reduce((a,b)=>a+b,0)+tstate.tracking*(chars.length-1);
  let x=cx-totalW/2;
  const amp=(tstate.curve/100)*tstate.size*0.72;
  chars.forEach((ch,i)=>{
   const ww=widths[i];
   const u=chars.length>1?(i/(chars.length-1)):0.5;
   const wy=cy+Math.sin(u*Math.PI*2)*amp;
   const ang=Math.cos(u*Math.PI*2)*(amp/Math.max(80,totalW))*3.2;
   g.save();g.translate(x+ww/2,wy);g.rotate(ang);
   if(mode==='stroke')g.strokeText(ch,0,0);else g.fillText(ch,0,0);
   g.restore();
   x+=ww+tstate.tracking;
  });
  return;
 }

 // Upper Arch or Full Circle Badge
 const isCircle=tstate.warp==='circle';
 const radius=isCircle?Math.min(w,h)*0.31:Math.max(140,w*(1.15-(tstate.curve/100)*0.72));
 const centerY=isCircle?cy:cy+radius*0.65;
 const span=isCircle?Math.PI*1.82:clamp((tstate.curve/100)*1.7+0.35,0.35,2.2);
 const startAng=-Math.PI/2-span/2;
 const step=chars.length>1?span/(chars.length-1):0;

 chars.forEach((ch,i)=>{
  const ang=startAng+i*step;
  g.save();
  g.translate(cx+Math.cos(ang)*radius,centerY+Math.sin(ang)*radius);
  g.rotate(ang+Math.PI/2);
  if(mode==='stroke')g.strokeText(ch,0,0);else g.fillText(ch,0,0);
  g.restore();
 });
}

function renderTypeArtwork(w=1080,h=720){
 const cv=makeCv(w,h),g=cv.getContext('2d');
 g.clearRect(0,0,w,h);
 const sc=w/1080;
 g.save();
 g.scale(sc,sc);
 const W0=1080,H0=720;

 const raw=(tstate.upper?tstate.text.toUpperCase():tstate.text).trim()||'TOTONE';
 const lines=raw.split(/\r?\n/).filter(Boolean);

 const fStr=`${tstate.weight} ${tstate.size}px ${tstate.font}`;
 g.font=fStr;
 g.textAlign='center';
 g.textBaseline='middle';

 if(tstate.finish==='echo'){
  // Architectural stacked kinetic echo outlines!
  const steps=Math.max(3,Math.round(tstate.depth/2.5));
  for(let i=steps;i>=1;i--){
   g.save();
   g.translate(0,i*10);
   g.strokeStyle=tstate.color;
   g.globalAlpha=clamp(0.14+(1-i/steps)*0.45,0.1,0.7);
   g.lineWidth=3;
   drawWarpedTextPass(g,lines,W0,H0,'stroke');
   g.restore();
  }
  g.fillStyle=tstate.color;
  drawWarpedTextPass(g,lines,W0,H0,'fill');
 }else if(tstate.finish==='extrude'||tstate.finish==='chrome'||tstate.finish==='gold'||tstate.finish==='holo'){
  // Multi-step 3D depth extrusion pass
  const dSteps=Math.max(1,tstate.depth);
  for(let i=dSteps;i>=1;i--){
   g.save();
   g.translate(i*1.15,i*1.45);
   if(tstate.finish==='gold')g.fillStyle='#5c3d0c';
   else if(tstate.finish==='chrome')g.fillStyle='#242a36';
   else if(tstate.finish==='holo')g.fillStyle='#4b2b7a';
   else g.fillStyle=tstate.sideColor;
   drawWarpedTextPass(g,lines,W0,H0,'fill');
   g.restore();
  }

  // Face layer (either flat matte or procedural metallic/chrome foil!)
  const face=makeCv(W0,H0),fg=face.getContext('2d');
  fg.font=fStr;fg.textAlign='center';fg.textBaseline='middle';
  fg.fillStyle=tstate.color;
  drawWarpedTextPass(fg,lines,W0,H0,'fill');

  if(tstate.finish==='chrome'||tstate.finish==='gold'||tstate.finish==='holo'){
   const mId=tstate.finish==='gold'?'gold':tstate.finish==='holo'?'holo':'chrome';
   let tex=null;
   if(window._totoneProducts?.renderMetallic){
    tex=window._totoneProducts.renderMetallic(W0,H0,mId,28,84,22);
   }else{
    tex=makeCv(W0,H0);
    const tg=tex.getContext('2d');
    const gr=tg.createLinearGradient(0,0,0,H0);
    gr.addColorStop(0,'#ffffff');gr.addColorStop(0.5,'#788296');gr.addColorStop(1,'#ffffff');
    tg.fillStyle=gr;tg.fillRect(0,0,W0,H0);
   }
   fg.globalCompositeOperation='source-in';
   fg.drawImage(tex,0,0);
   fg.globalCompositeOperation='source-over';
   // Crisp specular rim highlight
   fg.strokeStyle='rgba(255,255,255,0.52)';fg.lineWidth=2;
   drawWarpedTextPass(fg,lines,W0,H0,'stroke');
  }
  g.drawImage(face,0,0);
 }else{
  g.fillStyle=tstate.color;
  drawWarpedTextPass(g,lines,W0,H0,'fill');
 }

 // Optional editorial subtitle underneath
 if(tstate.sub.trim()&&tstate.warp!=='circle'){
  g.font='600 22px "JetBrains Mono", monospace';
  g.fillStyle=tstate.color;
  g.globalAlpha=0.78;
  drawTrackedLine(g,tstate.sub.trim().toUpperCase(),W0/2,H0-72,6,'fill');
 }
 g.restore();
 return cv;
}

function updateTypePreview(){
 const prev=$('tl-preview');
 if(!prev)return;
 const g=prev.getContext('2d');
 g.fillStyle='#101116';g.fillRect(0,0,prev.width,prev.height);
 // Subtle radial studio spot behind text
 const sp=g.createRadialGradient(prev.width/2,prev.height/2,20,prev.width/2,prev.height/2,prev.width*0.6);
 sp.addColorStop(0,'rgba(255,255,255,0.08)');sp.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=sp;g.fillRect(0,0,prev.width,prev.height);
 const art=renderTypeArtwork(prev.width*2,prev.height*2);
 g.drawImage(art,0,0,prev.width,prev.height);
}

function addTypeLayerToCanvas(){
 const hi=renderTypeArtwork(1440,960);
 if(typeof base==='undefined'||!base){
  if(typeof newBlank==='function')newBlank(1440,1440,'#111216');
 }
 setTimeout(()=>{
  if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
  const d=hi.getContext('2d').getImageData(0,0,hi.width,hi.height);
  const sc=Math.min((W*0.86)/hi.width,(H*0.86)/hi.height);
  const l={
   cv:hi,d,o:null,lk:false,sh:null,ol:null,
   x:W/2,y:H/2,s:sc,r:0,op:1,bm:'source-over',
   fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,
   name:`Type: ${tstate.text.split('\n')[0].slice(0,18)}`
  };
  if(typeof layers!=='undefined'){
   layers.push(l);
   if(typeof active!=='undefined')active=l;
   if(typeof refreshLayers==='function')refreshLayers();
   if(typeof draw==='function')draw();
  }
  notify('Added Type Lab layer to canvas!',1500);
 },60);
}

function exportTypeSvg(){
 const raw=(tstate.upper?tstate.text.toUpperCase():tstate.text).trim()||'TOTONE';
 const lines=raw.split(/\r?\n/).filter(Boolean);
 const esc=s=>s.replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
 const lh=tstate.size*1.05;
 const y0=360-(lines.length-1)*lh/2;
 const texts=lines.map((ln,i)=>`  <text x="540" y="${(y0+i*lh).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-family="${esc(tstate.font)}" font-weight="${tstate.weight}" font-size="${tstate.size}" letter-spacing="${tstate.tracking}" fill="${tstate.color}">${esc(ln)}</text>`).join('\n');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 720" width="1080" height="720">\n${texts}\n</svg>`;
 const blob=new Blob([svg],{type:'image/svg+xml'});
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download='totone-type-lab.svg';a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 notify('Exported crisp .SVG typography!',1400);
}

function buildTypeLabPanel(){
 const host=$('p-typelab');
 if(!host||host.dataset.built)return;
 host.dataset.built='1';

 host.innerHTML=`
  <div class="prod-head">
   <h3>Totone Type Lab</h3>
  </div>
  <div class="prod-stage-wrap">
   <canvas id="tl-preview" width="540" height="360"></canvas>
  </div>
  <label>Headline <textarea id="tl-text" rows="2" style="width:100%;resize:vertical">${tstate.text}</textarea></label>
  <label>Subtitle <input type="text" id="tl-sub" value="${tstate.sub}" placeholder="Optional sub-caption"></label>

  <div class="prod-card-box">
   <h4>Material &amp; 3D Finish</h4>
   <div class="prod-grid" id="tl-finishes">
    ${FINISHES.map(f=>`<button type="button" class="prod-item${f.id===tstate.finish?' on':''}" data-tlf="${f.id}"><strong>${f.name}</strong></button>`).join('')}
   </div>
   <div class="prod-subtabs" id="tl-warps" style="margin-top:8px">
    ${WARPS.map(w=>`<button type="button" class="${w.id===tstate.warp?'on':''}" data-tlw="${w.id}">${w.name}</button>`).join('')}
   </div>
  </div>

  <div class="prod-card-box">
   <h4>Variable Font Axes</h4>
   <label>Font <select id="tl-font">
    ${FONTS.map(f=>`<option value='${f.id.replace(/'/g,'&apos;')}'>${f.name}</option>`).join('')}
   </select></label>
   <div class="up-grid" style="margin:6px 0">
    <label>Ink <input type="color" id="tl-color" value="${tstate.color}"></label>
    <label>3D Side <input type="color" id="tl-side" value="${tstate.sideColor}"></label>
   </div>
   <label class="chk"><input type="checkbox" id="tl-upper" checked> All Caps</label>
   <label>Size <input type="range" id="tl-size" min="36" max="190" value="${tstate.size}"><output>${tstate.size}px</output></label>
   <label>Weight <input type="range" id="tl-weight" min="300" max="900" step="100" value="${tstate.weight}"><output>${tstate.weight}</output></label>
   <label>Tracking <input type="range" id="tl-track" min="-8" max="42" value="${tstate.tracking}"><output>${tstate.tracking}px</output></label>
   <label>Slant / Skew <input type="range" id="tl-slant" min="-28" max="28" value="${tstate.slant}"><output>${tstate.slant}°</output></label>
   <label>3D Extrude Depth <input type="range" id="tl-depth" min="0" max="34" value="${tstate.depth}"><output>${tstate.depth}px</output></label>
   <label>Warp Curve <input type="range" id="tl-curve" min="10" max="100" value="${tstate.curve}"><output>${tstate.curve}%</output></label>
  </div>

  <div class="bar" style="margin-top:8px">
   <button type="button" class="pri" id="tl-to-canvas" style="flex:1">Add to Canvas</button>
   <button type="button" id="tl-to-merch" style="flex:1">Put on Merch</button>
  </div>
  <button type="button" id="tl-export-svg" style="width:100%;margin-top:6px">Export Crisp .SVG</button>
 `;

 $('tl-text')?.addEventListener('input',e=>{tstate.text=e.target.value;updateTypePreview()});
 $('tl-sub')?.addEventListener('input',e=>{tstate.sub=e.target.value;updateTypePreview()});
 $('tl-font')?.addEventListener('change',e=>{tstate.font=e.target.value;updateTypePreview()});
 $('tl-color')?.addEventListener('input',e=>{tstate.color=e.target.value;updateTypePreview()});
 $('tl-side')?.addEventListener('input',e=>{tstate.sideColor=e.target.value;updateTypePreview()});
 $('tl-upper')?.addEventListener('change',e=>{tstate.upper=e.target.checked;updateTypePreview()});

 $('tl-finishes')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-tlf]');if(!b)return;
  tstate.finish=b.dataset.tlf;
  $('tl-finishes').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  updateTypePreview();
 });
 $('tl-warps')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-tlw]');if(!b)return;
  tstate.warp=b.dataset.tlw;
  $('tl-warps').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  updateTypePreview();
 });

 const bindR=(id,key,suf)=>{
  $(id)?.addEventListener('input',e=>{
   tstate[key]=Number(e.target.value);
   if(e.target.nextElementSibling)e.target.nextElementSibling.value=tstate[key]+suf;
   updateTypePreview();
  });
 };
 bindR('tl-size','size','px');
 bindR('tl-weight','weight','');
 bindR('tl-track','tracking','px');
 bindR('tl-slant','slant','°');
 bindR('tl-depth','depth','px');
 bindR('tl-curve','curve','%');

 $('tl-to-canvas')?.addEventListener('click',addTypeLayerToCanvas);
 $('tl-to-merch')?.addEventListener('click',()=>{
  addTypeLayerToCanvas();
  setTimeout(()=>{
   const tBtn=document.querySelector('.tabs button[data-t="products"]');
   if(tBtn){document.querySelector('#cat-tabs button[data-cat="products"]')?.click();tBtn.click()}
   setTimeout(()=>{window._totoneProducts?.refresh();notify('Sent Type Lab artwork to Product Mockup!',1500)},120);
  },120);
 });
 $('tl-export-svg')?.addEventListener('click',exportTypeSvg);

 updateTypePreview();
}

window._totoneTypeLab={
 setColor:hex=>{tstate.color=hex;if($('tl-color'))$('tl-color').value=hex;updateTypePreview()},
 setFont:font=>{tstate.font=font;updateTypePreview()},
 refresh:updateTypePreview
};

function init(){
 buildTypeLabPanel();
 document.querySelectorAll('.tabs button[data-t="typelab"]').forEach(btn=>{
  btn.addEventListener('click',()=>{buildTypeLabPanel();setTimeout(updateTypePreview,30)});
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();
