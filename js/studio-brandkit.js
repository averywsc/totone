/* ============================================================================
   Totone Palette & Brand Kit Studio (v16.7.0)
   - True K-Means++ Color Extraction from any loaded RAW/Photo Canvas
   - 6 Semantic Brand Roles (Primary, Secondary, Accent, Surface, Ink, Muted)
   - Real-Time WCAG 2.1 Accessibility Contrast Checker (AAA / AA / Fail ratios)
   - Font Pairing Preview & Live Mini Identity Card
   - 1-Click Sync Brand Kit into Vector, Type Lab, Recolor & Product Mockups
   - Export/Import portable `.totone-brand` JSON + Generate 1920x1080 Brand Sheet
   ============================================================================ */
(function(){
'use strict';

const $=id=>document.getElementById(id);
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const notify=(m,ms=1500)=>{if(typeof showToast==='function')showToast(m,ms)};
const STORE_KEY='totone_brand_kit_v1';

function hexToRgb(hex){
 const h=String(hex||'#ffffff').replace('#','').trim();
 const n=parseInt(h.length===3?h.split('').map(c=>c+c).join(''):h,16);
 if(Number.isNaN(n))return [255,255,255];
 return [(n>>16)&255,(n>>8)&255,n&255];
}
function rgbToHex(r,g,b){
 return '#'+[r,g,b].map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
}
function relLuminance(hex){
 const [r,g,b]=hexToRgb(hex).map(v=>{
  const s=v/255;return s<=0.03928?s/12.92:Math.pow((s+0.055)/1.055,2.4);
 });
 return 0.2126*r+0.7152*g+0.0722*b;
}
function contrastRatio(hexA,hexB){
 const la=relLuminance(hexA),lb=relLuminance(hexB);
 return (Math.max(la,lb)+0.05)/(Math.min(la,lb)+0.05);
}
function wcagBadge(ratio){
 if(ratio>=7)return {lvl:'AAA',cls:'bk-aaa'};
 if(ratio>=4.5)return {lvl:'AA',cls:'bk-aa'};
 if(ratio>=3)return {lvl:'AA Large',cls:'bk-aal'};
 return {lvl:'Fail',cls:'bk-fail'};
}

const STARTER_KITS=[
 {id:'mono',       name:'Monochrome Studio', colors:{primary:'#ffffff',secondary:'#24252c',accent:'#d6d8e0',surface:'#0e0f13',ink:'#f5f6f8',muted:'#8b8e99'}, headFont:'Satoshi', bodyFont:'Instrument Sans'},
 {id:'terracotta', name:'Warm Terracotta',   colors:{primary:'#c85a3a',secondary:'#2d221c',accent:'#e8b268',surface:'#f6f0e4',ink:'#241b16',muted:'#7c6b5e'}, headFont:'Georgia', bodyFont:'Instrument Sans'},
 {id:'cobalt',     name:'Swiss Cobalt',      colors:{primary:'#1847c7',secondary:'#101420',accent:'#ff5c38',surface:'#f4f5f7',ink:'#12151f',muted:'#656c7d'}, headFont:'Instrument Sans', bodyFont:'JetBrains Mono'},
 {id:'forest',     name:'Nordic Forest',     colors:{primary:'#264e3e',secondary:'#14211b',accent:'#d9b76c',surface:'#eff2ec',ink:'#18241e',muted:'#63726a'}, headFont:'Georgia', bodyFont:'Instrument Sans'},
 {id:'obsidian',   name:'Obsidian Gold',     colors:{primary:'#deb458',secondary:'#1b1b20',accent:'#f5dc9b',surface:'#101014',ink:'#f7f4ec',muted:'#8e8a80'}, headFont:'Satoshi', bodyFont:'Instrument Sans'},
 {id:'tokyo',      name:'Tokyo Editorial',   colors:{primary:'#e63946',secondary:'#161822',accent:'#3ad4e8',surface:'#0d0e14',ink:'#f4f5f9',muted:'#878b9e'}, headFont:'Satoshi', bodyFont:'JetBrains Mono'}
];

const ROLES=[
 {key:'primary',  label:'Primary'},
 {key:'secondary',label:'Secondary'},
 {key:'accent',   label:'Accent'},
 {key:'surface',  label:'Surface'},
 {key:'ink',      label:'Ink'},
 {key:'muted',    label:'Muted'}
];

let kit={
 name:'Totone Atelier',
 colors:{...STARTER_KITS[0].colors},
 headFont:'Satoshi',
 bodyFont:'Instrument Sans'
};

try{
 const saved=JSON.parse(localStorage.getItem(STORE_KEY)||'null');
 if(saved&&saved.colors)kit={...kit,...saved,colors:{...kit.colors,...saved.colors}};
}catch{}

function saveKit(){
 try{localStorage.setItem(STORE_KEY,JSON.stringify(kit))}catch{}
}

/* ---------- True K-Means++ Palette Extraction from Canvas ---------- */
function extractFromCanvas(){
 const mainCv=$('c');
 if(!mainCv||!mainCv.width||typeof base==='undefined'||!base){
  notify('Open a photo or RAW image first to extract its palette');return;
 }
 const sw=96,sh=Math.max(24,Math.round(sw*(mainCv.height/mainCv.width)));
 const tmp=document.createElement('canvas');tmp.width=sw;tmp.height=sh;
 tmp.getContext('2d').drawImage(mainCv,0,0,sw,sh);
 const d=tmp.getContext('2d').getImageData(0,0,sw,sh).data;

 const pts=[];
 for(let i=0;i<d.length;i+=4){
  if(d[i+3]>128)pts.push([d[i],d[i+1],d[i+2]]);
 }
 if(pts.length<6){notify('Not enough pixels to extract palette');return}

 // Deterministic k-means++ seeding for 6 distinct clusters
 const k=6;
 const centers=[pts[Math.floor(pts.length/2)].slice()];
 while(centers.length<k){
  let bestPt=pts[0],bestD=-1;
  for(let i=0;i<pts.length;i+=2){
   const p=pts[i];
   let minD=1e12;
   for(const c of centers){
    const dd=(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2;
    if(dd<minD)minD=dd;
   }
   if(minD>bestD){bestD=minD;bestPt=p}
  }
  centers.push(bestPt.slice());
 }

 // 8 Lloyd iterations
 for(let iter=0;iter<8;iter++){
  const sums=Array.from({length:k},()=>[0,0,0,0]);
  for(const p of pts){
   let bi=0,bd=1e12;
   for(let j=0;j<k;j++){
    const c=centers[j];
    const dd=(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2;
    if(dd<bd){bd=dd;bi=j}
   }
   sums[bi][0]+=p[0];sums[bi][1]+=p[1];sums[bi][2]+=p[2];sums[bi][3]++;
  }
  for(let j=0;j<k;j++){
   if(sums[j][3]>0){
    centers[j]=[sums[j][0]/sums[j][3],sums[j][1]/sums[j][3],sums[j][2]/sums[j][3]];
   }
  }
 }

 // Sort extracted colors by luminance & chroma to assign 6 DISTINCT semantic roles!
 const hexes=centers.map(c=>({
  c,
  hex:rgbToHex(c[0],c[1],c[2]),
  lum:0.299*c[0]+0.587*c[1]+0.114*c[2],
  sat:Math.max(c[0],c[1],c[2])-Math.min(c[0],c[1],c[2])
 }));
 const used=new Set();
 const pick=(arr,fallback)=>{
  const hit=arr.find(x=>!used.has(x.hex));
  if(hit){used.add(hit.hex);return hit}
  return fallback;
 };
 const byLum=[...hexes].sort((a,b)=>a.lum-b.lum);
 const bySat=[...hexes].sort((a,b)=>b.sat-a.sat);

 const surf=pick(byLum,byLum[0]);
 const prim=pick(bySat,bySat[0]);
 const accObj=pick(bySat,bySat[1]||bySat[0]);
 const sec=pick(byLum,byLum[1]||byLum[0]);
 const mut=pick(byLum.slice().reverse(),byLum[2]||byLum[0]);

 // Ensure Accent maintains crisp AA-Large+ contrast (>= 3.5:1) against dark Surface!
 let accHex=accObj.hex;
 if(contrastRatio(accHex,surf.hex)<3.5){
  const [ar,ag,ab]=accObj.c;
  const lift=surf.lum<128?1.45:0.55;
  accHex=rgbToHex(
   Math.min(248,Math.max(24,ar*lift+(surf.lum<128?48:-30))),
   Math.min(248,Math.max(24,ag*lift+(surf.lum<128?42:-30))),
   Math.min(248,Math.max(24,ab*lift+(surf.lum<128?36:-30)))
  );
 }
 // Ensure Muted has readable subtle contrast against Surface and never duplicates Accent!
 let mutHex=mut.hex;
 if(mutHex===accHex||contrastRatio(mutHex,surf.hex)<2.8){
  mutHex=surf.lum<128?'#9ea3b0':'#5c6370';
 }

 kit.colors.surface=surf.hex;
 kit.colors.secondary=sec.hex;
 kit.colors.muted=mutHex;
 kit.colors.ink=byLum[5].lum>180?byLum[5].hex:(surf.lum<128?'#f5f5f7':'#111318');
 kit.colors.primary=prim.hex;
 kit.colors.accent=accHex;

 saveKit();
 renderBrandKitUI();
 notify('Extracted 6-color brand palette from photo!',1600);
}

/* ---------- Generate 1920x1080 Brand Guidelines Sheet Directly on Canvas! ---------- */
function generateBrandSheetOnCanvas(){
 const cv=document.createElement('canvas');
 cv.width=1920;cv.height=1080;
 const g=cv.getContext('2d');
 const c=kit.colors;

 g.fillStyle=c.surface;g.fillRect(0,0,1920,1080);

 // Top accent hairline
 g.fillStyle=c.primary;g.fillRect(96,86,88,6);
 g.fillStyle=c.muted;g.font='600 22px "JetBrains Mono",monospace';
 g.fillText('BRAND IDENTITY GUIDELINES  ·  TOTONE BRAND KIT',96,136);

 // Brand title specimen
 g.fillStyle=c.ink;
 g.font=`700 104px "${kit.headFont}", system-ui, sans-serif`;
 g.fillText(kit.name||'Brand System',96,256);

 g.fillStyle=c.muted;
 g.font=`400 30px "${kit.bodyFont}", system-ui, sans-serif`;
 g.fillText(`Heading: ${kit.headFont}   ·   Body: ${kit.bodyFont}`,96,318);

 // 6 Large Palette Swatch Cards
 const swW=264,swH=300,gap=28,x0=96,y0=390;
 ROLES.forEach((role,i)=>{
  const hx=c[role.key];
  const x=x0+i*(swW+gap);
  g.save();
  g.fillStyle=hx;
  g.beginPath();g.roundRect(x,y0,swW,swH,18);g.fill();
  g.strokeStyle='rgba(128,128,128,0.25)';g.lineWidth=2;g.stroke();
  const textCol=contrastRatio('#ffffff',hx)>=4.5?'#ffffff':'#111216';
  g.fillStyle=textCol;
  g.font='700 24px "Satoshi",system-ui,sans-serif';
  g.fillText(role.label,x+22,y0+swH-58);
  g.font='500 20px "JetBrains Mono",monospace';
  g.globalAlpha=0.85;
  g.fillText(hx.toUpperCase(),x+22,y0+swH-26);
  g.restore();
 });

 // Bottom WCAG Contrast & Typography Specimen Cards
 const by=748,bh=244;
 g.fillStyle=c.secondary;
 g.beginPath();g.roundRect(96,by,840,bh,18);g.fill();
 const secInk=contrastRatio('#ffffff',c.secondary)>=4.5?'#ffffff':'#111216';
 g.fillStyle=secInk;
 g.font=`700 54px "${kit.headFont}",system-ui,sans-serif`;
 g.fillText('Aa Bb Cc 0123456789',136,by+98);
 g.font=`400 26px "${kit.bodyFont}",system-ui,sans-serif`;
 g.globalAlpha=0.82;
 g.fillText('Clean hierarchy built for print, web, and merch.',136,by+156);
 g.globalAlpha=1;

 // Accent CTA chip specimen
 g.fillStyle=c.primary;
 g.beginPath();g.roundRect(136,by+180,210,44,22);g.fill();
 g.fillStyle=contrastRatio('#ffffff',c.primary)>=4.5?'#ffffff':'#111216';
 g.font='700 18px "Satoshi",system-ui,sans-serif';
 g.textAlign='center';g.textBaseline='middle';
 g.fillText('PRIMARY ACTION',241,by+202);
 g.textAlign='left';g.textBaseline='alphabetic';

 // WCAG Scorecard on right
 g.fillStyle=c.secondary;
 g.beginPath();g.roundRect(972,by,852,bh,18);g.fill();
 g.fillStyle=secInk;
 g.font='700 24px "Satoshi",system-ui,sans-serif';
 g.fillText('WCAG 2.1 CONTRAST AUDIT',1012,by+52);

 const pairs=[
  ['Ink on Surface',c.ink,c.surface],
  ['Primary on Surface',c.primary,c.surface],
  ['Accent on Surface',c.accent,c.surface],
  ['White on Primary','#ffffff',c.primary]
 ];
 pairs.forEach(([lbl,fg,bg],idx)=>{
  const r=contrastRatio(fg,bg),b=wcagBadge(r);
  const py=by+100+idx*34;
  g.fillStyle=secInk;g.font='500 21px "Instrument Sans",sans-serif';
  g.fillText(lbl,1012,py);
  g.font='700 21px "JetBrains Mono",monospace';
  g.textAlign='right';
  g.fillText(`${r.toFixed(2)}:1  [${b.lvl}]`,1784,py);
  g.textAlign='left';
 });

 cv.toBlob(blob=>{
  if(blob&&typeof load==='function'){
   load(blob,`${(kit.name||'brand').toLowerCase().replace(/[^a-z0-9]+/g,'-')}-guidelines.png`);
   notify('Generated 1920×1080 Brand Guidelines Sheet on canvas!',1800);
  }
 },'image/png');
}

function syncKitToTools(){
 window._totoneVector?.setFill?.(kit.colors.primary);
 window._totoneVector?.setStroke?.(kit.colors.accent);
 window._totoneTypeLab?.setColor?.(kit.colors.primary);
 if($('prod-color')){
  $('prod-color').value=kit.colors.secondary;
  $('prod-color').dispatchEvent(new Event('input',{bubbles:true}));
 }
 if($('prod-brush-color')){
  $('prod-brush-color').value=kit.colors.primary;
  $('prod-brush-color').dispatchEvent(new Event('input',{bubbles:true}));
 }
 notify('Synced Brand Kit to Vector, Type Lab & Product Mockups!',1600);
}

/* ---------- Panel Builder & Live UI Refresh (#p-brandkit) ---------- */
function renderBrandKitUI(){
 const host=$('p-brandkit');
 if(!host)return;
 const c=kit.colors;

 // Swatch role rows
 const swBox=$('bk-swatches');
 if(swBox){
  swBox.innerHTML=ROLES.map(r=>`
   <div class="bk-sw-row">
    <input type="color" class="bk-pick" data-bkr="${r.key}" value="${c[r.key]}">
    <div class="bk-sw-meta">
     <span class="bk-role">${r.label}</span>
     <button type="button" class="bk-hex" data-copy="${c[r.key]}" title="Copy hex">${c[r.key].toUpperCase()}</button>
    </div>
   </div>
  `).join('');
 }

 // WCAG Contrast Matrix
 const wcagBox=$('bk-wcag');
 if(wcagBox){
  const checks=[
   ['Ink / Surface',c.ink,c.surface],
   ['Primary / Surface',c.primary,c.surface],
   ['Accent / Surface',c.accent,c.surface],
   ['White / Primary','#ffffff',c.primary]
  ];
  wcagBox.innerHTML=checks.map(([lbl,fg,bg])=>{
   const ratio=contrastRatio(fg,bg),b=wcagBadge(ratio);
   return `<div class="bk-wcag-row">
    <span class="bk-dot" style="background:${fg};border-color:${bg}"></span>
    <span class="bk-wlbl">${lbl}</span>
    <span class="bk-wrat">${ratio.toFixed(1)}:1</span>
    <span class="bk-badge ${b.cls}">${b.lvl}</span>
   </div>`;
  }).join('');
 }

 // Live Mini Brand Card Preview
 const card=$('bk-live-card');
 if(card){
  card.style.background=c.surface;
  card.style.color=c.ink;
  card.style.borderColor=c.secondary;
  const btnInk=contrastRatio('#ffffff',c.primary)>=4.5?'#ffffff':'#111216';
  card.innerHTML=`
   <div style="font:600 10px 'JetBrains Mono',monospace;color:${c.muted};letter-spacing:.08em">BRAND PREVIEW</div>
   <div style="font:700 20px '${kit.headFont}',system-ui,sans-serif;margin:4px 0 3px;color:${c.ink}">${kit.name||'Brand Name'}</div>
   <div style="font:400 11.5px '${kit.bodyFont}',system-ui,sans-serif;color:${c.muted};margin-bottom:10px">Consistent color, type &amp; merch across every touchpoint.</div>
   <div style="display:flex;gap:6px;align-items:center">
    <span style="padding:4px 10px;border-radius:999px;background:${c.primary};color:${btnInk};font:600 10.5px '${kit.bodyFont}',sans-serif">Primary CTA</span>
    <span style="padding:4px 9px;border-radius:999px;background:${c.secondary};color:${c.accent};font:600 10.5px 'JetBrains Mono',monospace">ACCENT</span>
   </div>
  `;
 }
}

function buildBrandKitPanel(){
 const host=$('p-brandkit');
 if(!host||host.dataset.built)return;
 host.dataset.built='1';

 host.innerHTML=`
  <div class="prod-head">
   <h3>Palette &amp; Brand Kit</h3>
  </div>
  <div id="bk-live-card" class="bk-live-card"></div>

  <div class="bar" style="margin:6px 0">
   <button type="button" class="pri" id="bk-extract" style="flex:1">Extract from Photo</button>
   <button type="button" id="bk-sync" style="flex:1">Sync to Studio</button>
  </div>

  <div class="prod-card-box">
   <h4>Identity &amp; Font Pairing</h4>
   <label>Brand Name <input type="text" id="bk-name" value="${kit.name}"></label>
   <div class="up-grid" style="margin-top:6px">
    <label>Heading <select id="bk-hfont">
     <option value="Satoshi">Satoshi</option>
     <option value="Instrument Sans">Instrument Sans</option>
     <option value="Georgia">Editorial Serif</option>
     <option value="JetBrains Mono">JetBrains Mono</option>
    </select></label>
    <label>Body <select id="bk-bfont">
     <option value="Instrument Sans">Instrument Sans</option>
     <option value="Satoshi">Satoshi</option>
     <option value="JetBrains Mono">JetBrains Mono</option>
     <option value="Georgia">Serif</option>
    </select></label>
   </div>
  </div>

  <div class="prod-card-box">
   <h4>Color System (Click Hex to Copy)</h4>
   <div id="bk-swatches" class="bk-sw-grid"></div>
  </div>

  <div class="prod-card-box">
   <h4>Starter Brand Kits</h4>
   <div class="prod-duo-grid" id="bk-starters">
    ${STARTER_KITS.map(s=>`<button type="button" class="prod-duo-btn" data-sk="${s.id}"><span class="prod-duo-bar" style="background:linear-gradient(90deg,${s.colors.surface} 0%,${s.colors.primary} 50%,${s.colors.accent} 100%)"></span><span>${s.name}</span></button>`).join('')}
   </div>
  </div>

  <div class="prod-card-box">
   <h4>WCAG 2.1 Contrast Checker</h4>
   <div id="bk-wcag" class="bk-wcag"></div>
  </div>

  <button type="button" class="pri" id="bk-sheet" style="width:100%;margin-top:6px">Create Brand Guidelines Sheet</button>
  <div class="bar" style="margin-top:6px">
   <button type="button" id="bk-export" style="flex:1">Export .totone-brand</button>
   <button type="button" id="bk-import" style="flex:1">Import Kit</button>
   <input type="file" id="bk-import-file" accept=".json,.totone-brand" hidden>
  </div>
 `;

 if($('bk-hfont'))$('bk-hfont').value=kit.headFont;
 if($('bk-bfont'))$('bk-bfont').value=kit.bodyFont;

 $('bk-name')?.addEventListener('input',e=>{kit.name=e.target.value;saveKit();renderBrandKitUI()});
 $('bk-hfont')?.addEventListener('change',e=>{kit.headFont=e.target.value;saveKit();renderBrandKitUI()});
 $('bk-bfont')?.addEventListener('change',e=>{kit.bodyFont=e.target.value;saveKit();renderBrandKitUI()});

 $('bk-swatches')?.addEventListener('input',e=>{
  const inp=e.target.closest('[data-bkr]');if(!inp)return;
  kit.colors[inp.dataset.bkr]=inp.value;
  saveKit();renderBrandKitUI();
 });
 $('bk-swatches')?.addEventListener('click',e=>{
  const cp=e.target.closest('[data-copy]');if(!cp)return;
  navigator.clipboard?.writeText(cp.dataset.copy).catch(()=>{});
  notify(`Copied ${cp.dataset.copy.toUpperCase()}`,1100);
 });

 $('bk-starters')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-sk]');if(!b)return;
  const st=STARTER_KITS.find(x=>x.id===b.dataset.sk);if(!st)return;
  kit.colors={...st.colors};kit.headFont=st.headFont;kit.bodyFont=st.bodyFont;
  if($('bk-hfont'))$('bk-hfont').value=kit.headFont;
  if($('bk-bfont'))$('bk-bfont').value=kit.bodyFont;
  saveKit();renderBrandKitUI();
  notify(`Loaded "${st.name}" kit`,1200);
 });

 $('bk-extract')?.addEventListener('click',extractFromCanvas);
 $('bk-sync')?.addEventListener('click',syncKitToTools);
 $('bk-sheet')?.addEventListener('click',generateBrandSheetOnCanvas);

 $('bk-export')?.addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify(kit,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=`${(kit.name||'totone').toLowerCase().replace(/[^a-z0-9]+/g,'-')}.totone-brand`;
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  notify('Exported .totone-brand kit!',1400);
 });
 $('bk-import')?.addEventListener('click',()=>$('bk-import-file')?.click());
 $('bk-import-file')?.addEventListener('change',async e=>{
  const f=e.target.files?.[0];if(!f)return;
  try{
   const parsed=JSON.parse(await f.text());
   if(parsed&&parsed.colors){
    kit={...kit,...parsed,colors:{...kit.colors,...parsed.colors}};
    if($('bk-name'))$('bk-name').value=kit.name;
    saveKit();renderBrandKitUI();
    notify(`Imported "${kit.name}" Brand Kit!`,1500);
   }
  }catch{notify('Invalid .totone-brand file',1800)}
  e.target.value='';
 });

 renderBrandKitUI();
}

window._totoneBrandKit={
 get:()=>kit,
 extract:extractFromCanvas,
 sync:syncKitToTools,
 refresh:renderBrandKitUI
};

function init(){
 buildBrandKitPanel();
 document.querySelectorAll('.tabs button[data-t="brandkit"]').forEach(btn=>{
  btn.addEventListener('click',()=>{buildBrandKitPanel();setTimeout(renderBrandKitUI,20)});
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();
