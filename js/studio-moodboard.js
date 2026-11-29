// Totone Custom Mood Board & Photo Board Studio (v8.6.0)
// Unlimited photo upload with Smart Auto-Layout (Grid, Masonry, Polaroid Scatter, Template)
// + Global Preset & Edit Sync across all photos + per-frame zoom/pan/tilt + editable Totone layers
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const notify=(msg,ms=1600)=>{if(typeof showToast==='function')showToast(msg,ms)};

 const BOARDS=[
  {
   id:'editorial-wide',name:'Editorial Mood Board',cat:'wide',w:1920,h:1080,
   bg:'#f5f3ee',bgStyle:'paper',radius:10,borderW:0,borderCol:'#ffffff',shadow:22,tape:false,
   title:'MOOD BOARD',sub:'CURATED VISUAL DIRECTION',font:'serif',
   palette:['#2e3328','#6d765b','#b5b09c','#d7d1c4','#8f7a62'],
   slots:[
    {x:0.04,y:0.07,w:0.22,h:0.56,rot:0,ph:'#7d8768'},
    {x:0.28,y:0.07,w:0.24,h:0.42,rot:0,ph:'#b8b0a1'},
    {x:0.54,y:0.07,w:0.28,h:0.42,rot:0,ph:'#505946'},
    {x:0.28,y:0.52,w:0.26,h:0.40,rot:0,ph:'#9d9485'},
    {x:0.56,y:0.52,w:0.26,h:0.40,rot:0,ph:'#3c4235'}
   ],
   titleBox:{x:0.04,y:0.70,w:0.22,align:'left'},
   swatchBar:{x:0.86,y:0.14,w:0.09,h:0.72,dir:'v'}
  },
  {
   id:'scrapbook-wide',name:'Scrapbook & Washi Tape',cat:'wide',w:1920,h:1080,
   bg:'#f7f5f0',bgStyle:'dotgrid',radius:4,borderW:10,borderCol:'#ffffff',shadow:36,tape:true,
   title:'visual notes',sub:'texture, light, silhouette',font:'hand',
   palette:['#2c2926','#786c5e','#c4b7a6','#e0d8cc','#4c5749'],
   slots:[
    {x:0.06,y:0.10,w:0.24,h:0.48,rot:-3.5,ph:'#8c7e6f'},
    {x:0.32,y:0.08,w:0.27,h:0.44,rot:2.2,ph:'#b5a795'},
    {x:0.62,y:0.11,w:0.31,h:0.46,rot:-1.8,ph:'#4f473f'},
    {x:0.16,y:0.54,w:0.28,h:0.38,rot:2.8,ph:'#a89f91'},
    {x:0.48,y:0.53,w:0.32,h:0.39,rot:-2.4,ph:'#6c6256'}
   ],
   titleBox:{x:0.83,y:0.68,w:0.14,align:'center'},
   swatchBar:null
  },
  {
   id:'bento-warm',name:'Minimalist Bento Palette',cat:'wide',w:1920,h:1080,
   bg:'#ece7df',bgStyle:'linen',radius:14,borderW:0,borderCol:'#ffffff',shadow:12,tape:false,
   title:'',sub:'',font:'sans',
   palette:['#6e5440','#a18268','#cbb59f','#dfd3c5','#48382c'],
   slots:[
    {x:0.04,y:0.06,w:0.30,h:0.42,rot:0,ph:'#9e8570'},
    {x:0.36,y:0.06,w:0.30,h:0.48,rot:0,ph:'#b9a592'},
    {x:0.68,y:0.06,w:0.28,h:0.34,rot:0,ph:'#7d6857'},
    {x:0.04,y:0.51,w:0.30,h:0.31,rot:0,ph:'#c7b5a3'},
    {x:0.36,y:0.57,w:0.30,h:0.36,rot:0,ph:'#6c5848'},
    {x:0.68,y:0.43,w:0.28,h:0.50,rot:0,ph:'#aa9582'}
   ],
   titleBox:null,
   swatchBar:{x:0.04,y:0.85,w:0.30,h:0.08,dir:'h'}
  },
  {
   id:'polaroid-pinboard',name:'Polaroid Pinboard',cat:'wide',w:1920,h:1080,
   bg:'#1e1f23',bgStyle:'charcoal',radius:3,borderW:14,borderCol:'#faf8f4',shadow:55,tape:true,
   title:'ANALOG ARCHIVE',sub:'35MM INSTANT FRAMES',font:'mono',
   palette:['#d8c7b2','#917d68','#544d46','#2c2d32','#ebe6de'],
   slots:[
    {x:0.05,y:0.13,w:0.21,h:0.52,rot:-4,ph:'#6c6258',polaroid:true},
    {x:0.28,y:0.10,w:0.21,h:0.52,rot:2.5,ph:'#8a7a68',polaroid:true},
    {x:0.51,y:0.14,w:0.21,h:0.52,rot:-2,ph:'#50565c',polaroid:true},
    {x:0.74,y:0.10,w:0.21,h:0.52,rot:3.2,ph:'#948374',polaroid:true}
   ],
   titleBox:{x:0.05,y:0.78,w:0.45,align:'left'},
   swatchBar:{x:0.56,y:0.79,w:0.39,h:0.08,dir:'h'}
  },
  {
   id:'film-contact',name:'35mm Contact Sheet',cat:'wide',w:1920,h:1280,
   bg:'#141518',bgStyle:'charcoal',radius:2,borderW:4,borderCol:'#24262b',shadow:0,tape:false,
   title:'TOTONE 400 ROLL 08',sub:'CONTACT PROOF SHEET',font:'mono',
   palette:['#d4a359','#8b6c42','#4a4d54','#26282e','#eceae4'],
   slots:[
    {x:0.05,y:0.12,w:0.28,h:0.36,rot:0,ph:'#494e54'},
    {x:0.36,y:0.12,w:0.28,h:0.36,rot:0,ph:'#68635c'},
    {x:0.67,y:0.12,w:0.28,h:0.36,rot:0,ph:'#3c4249'},
    {x:0.05,y:0.52,w:0.28,h:0.36,rot:0,ph:'#5a534c'},
    {x:0.36,y:0.52,w:0.28,h:0.36,rot:0,ph:'#464c52'},
    {x:0.67,y:0.52,w:0.28,h:0.36,rot:0,ph:'#746b60'}
   ],
   titleBox:{x:0.05,y:0.03,w:0.55,align:'left'},
   swatchBar:null
  },
  {
   id:'gallery-diptych',name:'Museum Diptych',cat:'wide',w:1920,h:1080,
   bg:'#f3f1ec',bgStyle:'paper',radius:0,borderW:0,borderCol:'#ffffff',shadow:18,tape:false,
   title:'SERIES 01 LIGHT STUDY',sub:'GALLERY EDITION',font:'serif',
   palette:['#222426','#686b6e','#a8aaad','#d4d3cf','#eceae4'],
   slots:[
    {x:0.06,y:0.10,w:0.42,h:0.72,rot:0,ph:'#7d8287'},
    {x:0.52,y:0.10,w:0.42,h:0.72,rot:0,ph:'#9a958c'}
   ],
   titleBox:{x:0.06,y:0.87,w:0.88,align:'center'},
   swatchBar:null
  },
  {
   id:'ig-grid-3x3',name:'3x3 Aesthetic Grid',cat:'social',w:1080,h:1080,
   bg:'#f4f2ee',bgStyle:'solid',radius:4,borderW:0,borderCol:'#ffffff',shadow:0,tape:false,
   title:'MOODBOARD',sub:'CLEAN 3x3',font:'sans',
   palette:['#33363b','#6b727d','#a8afb8','#d5d8dc','#eceef0'],
   slots:[
    {x:0.03,y:0.03,w:0.30,h:0.30,rot:0,ph:'#78808a'},
    {x:0.35,y:0.03,w:0.30,h:0.30,rot:0,ph:'#9aa2ab'},
    {x:0.67,y:0.03,w:0.30,h:0.30,rot:0,ph:'#5f6770'},
    {x:0.03,y:0.35,w:0.30,h:0.30,rot:0,ph:'#b0b5bc'},
    {x:0.67,y:0.35,w:0.30,h:0.30,rot:0,ph:'#858d96'},
    {x:0.03,y:0.67,w:0.30,h:0.30,rot:0,ph:'#6c737c'},
    {x:0.35,y:0.67,w:0.30,h:0.30,rot:0,ph:'#9ca3ac'},
    {x:0.67,y:0.67,w:0.30,h:0.30,rot:0,ph:'#525962'}
   ],
   titleBox:{x:0.35,y:0.45,w:0.30,align:'center'},
   swatchBar:null
  },
  {
   id:'lookbook-4x5',name:'Modern Living Lookbook',cat:'social',w:1080,h:1350,
   bg:'#f6f3ee',bgStyle:'paper',radius:10,borderW:0,borderCol:'#ffffff',shadow:16,tape:false,
   title:'MODERN LIVING',sub:'INTERIOR MOOD BOARD',font:'serif',
   palette:['#3a3530','#706256','#a69280','#d2c4b4','#ebe3d9'],
   slots:[
    {x:0.05,y:0.16,w:0.42,h:0.28,rot:0,ph:'#9d8a78'},
    {x:0.50,y:0.16,w:0.34,h:0.28,rot:0,ph:'#726458'},
    {x:0.05,y:0.46,w:0.50,h:0.32,rot:0,ph:'#b6a595'},
    {x:0.58,y:0.46,w:0.26,h:0.48,rot:0,ph:'#584d44'},
    {x:0.05,y:0.80,w:0.50,h:0.14,rot:0,ph:'#8a7a6b'}
   ],
   titleBox:{x:0.05,y:0.05,w:0.90,align:'left'},
   swatchBar:{x:0.87,y:0.16,w:0.08,h:0.78,dir:'v'}
  },
  {
   id:'editorial-4x5',name:'4-Photo Magazine Story',cat:'social',w:1080,h:1350,
   bg:'#ffffff',bgStyle:'solid',radius:6,borderW:0,borderCol:'#ffffff',shadow:14,tape:false,
   title:'MOOD Board',sub:'COLLECTION 2026',font:'serif',
   palette:['#202022','#6b5446','#a88d77','#d4c4b5','#efefef'],
   slots:[
    {x:0.06,y:0.17,w:0.52,h:0.44,rot:0,ph:'#8a7465'},
    {x:0.61,y:0.17,w:0.33,h:0.20,rot:0,ph:'#b8a596'},
    {x:0.61,y:0.40,w:0.33,h:0.21,rot:0,ph:'#66564b'},
    {x:0.06,y:0.64,w:0.88,h:0.22,rot:0,ph:'#a08d7e'}
   ],
   titleBox:{x:0.06,y:0.05,w:0.88,align:'center'},
   swatchBar:{x:0.22,y:0.89,w:0.56,h:0.06,dir:'h'}
  },
  {
   id:'vision-collage',name:'Vision Board Collage',cat:'social',w:1080,h:1350,
   bg:'#f2efe9',bgStyle:'graph',radius:8,borderW:8,borderCol:'#ffffff',shadow:32,tape:true,
   title:'VISION 2026',sub:'DREAM CREATE BUILD',font:'hand',
   palette:['#2d3b42','#65808a','#a9bcc2','#d8d2c6','#9c7c63'],
   slots:[
    {x:0.05,y:0.05,w:0.44,h:0.28,rot:-2.5,ph:'#748b94'},
    {x:0.52,y:0.06,w:0.43,h:0.26,rot:2.0,ph:'#9c8876'},
    {x:0.06,y:0.35,w:0.38,h:0.28,rot:1.8,ph:'#556b73'},
    {x:0.48,y:0.35,w:0.46,h:0.30,rot:-2.0,ph:'#b3a89a'},
    {x:0.06,y:0.66,w:0.44,h:0.28,rot:-1.5,ph:'#879ca3'},
    {x:0.54,y:0.67,w:0.40,h:0.27,rot:2.5,ph:'#6f6458'}
   ],
   titleBox:{x:0.25,y:0.44,w:0.50,align:'center',badge:true},
   swatchBar:null
  }
 ];

 let cur=null,selSlot=0,bgImg=null,dragState=null;

 function cloneBoard(tpl){
  return {
   id:tpl.id,name:tpl.name,w:tpl.w,h:tpl.h,
   bg:tpl.bg,bgStyle:tpl.bgStyle||'solid',
   radius:tpl.radius??8,borderW:tpl.borderW??0,borderCol:tpl.borderCol||'#ffffff',
   shadow:tpl.shadow??18,tape:!!tpl.tape,
   title:tpl.title||'',sub:tpl.sub||'',font:tpl.font||'serif',
   palette:[...(tpl.palette||['#2a2a2e','#666a70','#a4a8ae','#d4d6da','#f0f1f3'])],
   titleBox:tpl.titleBox?{...tpl.titleBox}:null,
   swatchBar:tpl.swatchBar?{...tpl.swatchBar}:null,
   // Global Look & Edit applied to ALL photos on the board simultaneously
   globalLook:'none',globalBright:100,globalCon:100,globalSat:100,globalWarm:0,
   slots:tpl.slots.map(s=>({...s,img:null,zoom:1,ox:0,oy:0,fit:'cover',filter:'none'}))
  };
 }

 // Smart Auto-Layout Engine: arranges ANY number of photos cleanly across the board
 function autoArrangeSlots(images,mode){
  if(!cur||!images.length)return;
  const n=images.length;
  const hasTitle=!!(cur.title||cur.sub);
  const topY=hasTitle?0.15:0.05;
  const botY=cur.swatchBar?0.87:0.95;
  const usableH=Math.max(0.45,botY-topY);
  const marginX=0.04,usableW=1-marginX*2;
  const gap=n>12?0.012:n>6?0.018:0.024;
  const aspect=cur.w/cur.h;
  const newSlots=[];

  if(mode==='polaroid'){
   const cols=Math.max(2,Math.ceil(Math.sqrt(n*aspect*0.85)));
   const rows=Math.ceil(n/cols);
   const cw=(usableW-gap*(cols-1))/cols;
   const ch=(usableH-gap*(rows-1))/rows;
   const tilts=[-3.8,2.6,-2.1,3.2,-1.6,2.9];
   images.forEach((im,i)=>{
    const r=Math.floor(i/cols),c=i%cols;
    const rowItems=r===rows-1?(n-r*cols):cols;
    const rowOff=(cols-rowItems)*(cw+gap)*0.5;
    newSlots.push({
     x:marginX+rowOff+c*(cw+gap),
     y:topY+r*(ch+gap),
     w:cw*0.92,h:ch*0.78,
     rot:tilts[i%tilts.length],polaroid:true,
     ph:'#7d8590',img:im,zoom:1,ox:0,oy:0,fit:'cover',filter:'none'
    });
   });
   cur.borderW=Math.max(10,cur.borderW);cur.borderCol='#faf8f4';cur.shadow=Math.max(38,cur.shadow);
  }else if(mode==='masonry'){
   // Balanced column masonry respecting each image's real aspect ratio
   const cols=Math.max(2,Math.min(6,Math.round(Math.sqrt(n*aspect*0.9))));
   const colW=(usableW-gap*(cols-1))/cols;
   const colY=new Array(cols).fill(0);
   const items=[];
   images.forEach((im,i)=>{
    const iw=im.naturalWidth||im.width||4,ih=im.naturalHeight||im.height||3;
    const ratio=Math.max(0.55,Math.min(1.85,ih/iw));
    let bestC=0;
    for(let c=1;c<cols;c++)if(colY[c]<colY[bestC])bestC=c;
    const hNorm=(colW*aspect)*ratio;
    items.push({col:bestC,y:colY[bestC],h:hNorm,im});
    colY[bestC]+=hNorm+gap;
   });
   const maxColH=Math.max(...colY)-gap;
   const scaleY=maxColH>0?usableH/maxColH:1;
   items.forEach(it=>{
    newSlots.push({
     x:marginX+it.col*(colW+gap),
     y:topY+it.y*scaleY,
     w:colW,h:Math.max(0.08,it.h*scaleY),
     rot:0,ph:'#7d8590',img:it.im,zoom:1,ox:0,oy:0,fit:'cover',filter:'none'
    });
   });
  }else{
   // Clean balanced grid (centers last row automatically)
   const cols=Math.max(1,Math.ceil(Math.sqrt(n*aspect)));
   const rows=Math.ceil(n/cols);
   const cw=(usableW-gap*(cols-1))/cols;
   const ch=(usableH-gap*(rows-1))/rows;
   images.forEach((im,i)=>{
    const r=Math.floor(i/cols),c=i%cols;
    const rowItems=r===rows-1?(n-r*cols):cols;
    const rowOff=(cols-rowItems)*(cw+gap)*0.5;
    newSlots.push({
     x:marginX+rowOff+c*(cw+gap),
     y:topY+r*(ch+gap),
     w:cw,h:ch,
     rot:0,ph:'#7d8590',img:im,zoom:1,ox:0,oy:0,fit:'cover',filter:'none'
    });
   });
  }
  cur.slots=newSlots;
  if(hasTitle)cur.titleBox={x:0.04,y:0.035,w:0.92,align:'center'};
  if(cur.swatchBar)cur.swatchBar={x:0.20,y:0.90,w:0.60,h:0.055,dir:'h'};
  selSlot=0;
 }

 function isDarkHex(hex){
  const m=(hex||'#f5f3ee').replace('#','');
  const n=parseInt(m.length===3?m.split('').map(c=>c+c).join(''):m,16)||0;
  return (0.299*((n>>16)&255)+0.587*((n>>8)&255)+0.114*(n&255))<128;
 }
 function shiftHex(hex,delta){
  const m=(hex||'#f5f3ee').replace('#','');
  const n=parseInt(m.length===3?m.split('').map(c=>c+c).join(''):m,16)||0;
  const ch=v=>Math.max(0,Math.min(255,v+delta)).toString(16).padStart(2,'0');
  return '#'+ch((n>>16)&255)+ch((n>>8)&255)+ch(n&255);
 }

 function drawBackground(g,W,H,b,customImg){
  if(b.bgStyle==='gradient'){
   const gr=g.createLinearGradient(0,0,W,H);
   gr.addColorStop(0,b.bg);gr.addColorStop(1,shiftHex(b.bg,-22));
   g.fillStyle=gr;g.fillRect(0,0,W,H);
  }else{
   g.fillStyle=b.bg;g.fillRect(0,0,W,H);
  }
  if(customImg){drawCover(g,customImg,0,0,W,H,1,0,0,'cover');return}
  const dark=isDarkHex(b.bg);
  if(b.bgStyle==='dotgrid'){
   g.fillStyle=dark?'rgba(255,255,255,0.12)':'rgba(0,0,0,0.12)';
   const step=Math.max(14,Math.round(W/42));
   for(let y=step/2;y<H;y+=step)for(let x=step/2;x<W;x+=step){
    g.beginPath();g.arc(x,y,Math.max(1,W/900),0,Math.PI*2);g.fill();
   }
  }else if(b.bgStyle==='graph'){
   g.strokeStyle=dark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.065)';
   g.lineWidth=Math.max(1,W/1200);
   const step=Math.max(18,Math.round(W/32));
   for(let x=0;x<W;x+=step){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}
   for(let y=0;y<H;y+=step){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
  }else if(b.bgStyle==='paper'||b.bgStyle==='linen'||b.bgStyle==='charcoal'){
   g.save();
   g.fillStyle=dark?'rgba(255,255,255,0.025)':'rgba(60,45,25,0.028)';
   const count=Math.min(1800,Math.round((W*H)/650));
   let seed=42;
   for(let i=0;i<count;i++){
    seed=(seed*1664525+1013904223)>>>0;const x=(seed/4294967296)*W;
    seed=(seed*1664525+1013904223)>>>0;const y=(seed/4294967296)*H;
    g.fillRect(x,y,b.bgStyle==='linen'?Math.max(2,W/240):Math.max(1.2,W/700),Math.max(1.2,W/700));
   }
   g.restore();
  }
 }

 function drawCover(g,img,x,y,w,h,zoom,ox,oy,fit){
  const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
  if(!iw||!ih)return;
  const sc=(fit==='contain'?Math.min(w/iw,h/ih):Math.max(w/iw,h/ih))*(zoom||1);
  const dw=iw*sc,dh=ih*sc;
  g.drawImage(img,x+(w-dw)/2+(ox||0)*w,y+(h-dh)/2+(oy||0)*h,dw,dh);
 }

 function lookCss(name){
  if(name==='bw')return 'grayscale(100%) contrast(1.1)';
  if(name==='warm')return 'sepia(24%) saturate(1.16) brightness(1.03)';
  if(name==='cool')return 'saturate(0.86) contrast(1.06) hue-rotate(-10deg)';
  if(name==='matte')return 'contrast(0.88) brightness(1.06) saturate(0.82)';
  if(name==='punch')return 'contrast(1.22) saturate(1.18)';
  if(name==='golden')return 'sepia(34%) saturate(1.28) brightness(1.05) contrast(1.04)';
  if(name==='teal')return 'hue-rotate(-16deg) saturate(1.14) contrast(1.12)';
  if(name==='kodak')return 'sepia(16%) contrast(1.1) saturate(1.22)';
  if(name==='moody')return 'brightness(0.88) contrast(1.18) saturate(0.85)';
  return '';
 }
 function buildPhotoFilter(b,s){
  const parts=[];
  if((b.globalBright??100)!==100)parts.push(`brightness(${b.globalBright}%)`);
  if((b.globalCon??100)!==100)parts.push(`contrast(${b.globalCon}%)`);
  if((b.globalSat??100)!==100)parts.push(`saturate(${b.globalSat}%)`);
  if((b.globalWarm??0)>0)parts.push(`sepia(${b.globalWarm}%)`);
  const gLook=lookCss(b.globalLook);if(gLook)parts.push(gLook);
  const fLook=lookCss(s.filter);if(fLook)parts.push(fLook);
  return parts.length?parts.join(' '):'none';
 }

 function rrPath(g,x,y,w,h,r){
  r=Math.max(0,Math.min(r,w/2,h/2));
  g.beginPath();
  g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
  g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();
 }

 function renderBoard(cv,b,opts){
  const {showSelection=false,selectedIdx=-1,thumbMode=false,customBg=null}=opts||{};
  const W=cv.width,H=cv.height,g=cv.getContext('2d'),scale=W/b.w;
  g.save();
  drawBackground(g,W,H,b,customBg);
  const dark=isDarkHex(b.bg),rad=(b.radius||0)*scale,bw=(b.borderW||0)*scale;

  b.slots.forEach((s,idx)=>{
   const sx=s.x*W,sy=s.y*H,sw=s.w*W,sh=s.h*H,cx=sx+sw/2,cy=sy+sh/2;
   const polBottom=s.polaroid?sh*0.16:0;
   g.save();
   g.translate(cx,cy);
   if(s.rot)g.rotate(s.rot*Math.PI/180);
   if(b.shadow>0){
    g.save();
    g.shadowColor=`rgba(0,0,0,${(b.shadow/100)*0.42})`;
    g.shadowBlur=Math.max(4,28*scale*(b.shadow/50));
    g.shadowOffsetY=Math.max(2,10*scale*(b.shadow/50));
    g.fillStyle=bw>0||s.polaroid?b.borderCol:'#000';
    rrPath(g,-sw/2-bw,-sh/2-bw,sw+bw*2,sh+bw*2+polBottom,rad);
    g.fill();
    g.restore();
   }
   if(bw>0||s.polaroid){
    g.fillStyle=b.borderCol||'#ffffff';
    rrPath(g,-sw/2-bw,-sh/2-bw,sw+bw*2,sh+bw*2+polBottom,rad);
    g.fill();
   }
   g.save();
   rrPath(g,-sw/2,-sh/2,sw,sh,Math.max(0,rad-bw*0.4));
   g.clip();
   if(s.img){
    g.fillStyle=dark?'#202227':'#e4e0d8';
    g.fillRect(-sw/2,-sh/2,sw,sh);
    g.filter=buildPhotoFilter(b,s);
    drawCover(g,s.img,-sw/2,-sh/2,sw,sh,s.zoom,s.ox,s.oy,s.fit);
    g.filter='none';
   }else{
    const pg=g.createLinearGradient(-sw/2,-sh/2,sw/2,sh/2);
    pg.addColorStop(0,s.ph||'#8c857b');pg.addColorStop(1,shiftHex(s.ph||'#8c857b',-24));
    g.fillStyle=pg;g.fillRect(-sw/2,-sh/2,sw,sh);
    if(!thumbMode){
     g.fillStyle='rgba(255,255,255,0.78)';
     g.font=`600 ${Math.max(10,Math.round(13*scale*1.5))}px system-ui,sans-serif`;
     g.textAlign='center';g.textBaseline='middle';
     g.fillText(`+ Photo ${idx+1}`,0,0);
    }
   }
   g.restore();
   if(b.tape){
    g.save();g.translate(0,-sh/2-bw);g.rotate(((idx%2===0?-1:1)*4)*Math.PI/180);
    g.fillStyle=dark?'rgba(235,226,205,0.42)':'rgba(218,205,180,0.62)';
    const tw=sw*0.36,th=Math.max(5,22*scale);
    g.fillRect(-tw/2,-th/2,tw,th);g.restore();
   }
   if(showSelection&&idx===selectedIdx){
    g.strokeStyle='#60a5fa';g.lineWidth=Math.max(2,3*scale);
    rrPath(g,-sw/2-bw-2,-sh/2-bw-2,sw+bw*2+4,sh+bw*2+polBottom+4,rad+2);g.stroke();
   }
   g.restore();
  });

  if(b.swatchBar&&b.palette?.length){
   const sb=b.swatchBar,x=sb.x*W,y=sb.y*H,w=sb.w*W,h=sb.h*H,n=b.palette.length,gap=Math.max(2,8*scale);
   for(let i=0;i<n;i++){
    g.fillStyle=b.palette[i];
    if(sb.dir==='v'){const sh=(h-gap*(n-1))/n;rrPath(g,x,y+i*(sh+gap),w,sh,Math.max(2,5*scale))}
    else{const sw=(w-gap*(n-1))/n;rrPath(g,x+i*(sw+gap),y,sw,h,Math.max(2,5*scale))}
    g.fill();
   }
  }
  if(b.titleBox&&(b.title||b.sub)){
   const tb=b.titleBox,x=tb.x*W,y=tb.y*H,w=tb.w*W;
   g.save();
   if(tb.badge){g.fillStyle=dark?'rgba(20,21,25,0.88)':'rgba(255,255,255,0.92)';rrPath(g,x,y-22*scale,w,108*scale,10*scale);g.fill()}
   const fam=b.font==='serif'?'Georgia, "Times New Roman", serif':b.font==='hand'?'"Brush Script MT", "Segoe Script", cursive':b.font==='mono'?'ui-monospace, Consolas, monospace':'system-ui, -apple-system, sans-serif';
   g.fillStyle=dark?'#f2f0ea':'#1c1d20';g.textAlign=tb.align||'left';g.textBaseline='top';
   const tx=tb.align==='center'?x+w/2:tb.align==='right'?x+w:x;
   const tSize=Math.max(8,Math.round(44*scale));
   g.font=`700 ${tSize}px ${fam}`;if(b.title)g.fillText(b.title,tx,y);
   if(b.sub){g.fillStyle=dark?'rgba(242,240,234,0.68)':'rgba(28,29,32,0.62)';g.font=`500 ${Math.max(6,Math.round(17*scale))}px system-ui, sans-serif`;g.fillText(b.sub,tx,y+tSize*1.16)}
   g.restore();
  }
  g.restore();
 }

 // Design -> Boards panel gallery
 let activeBoardCat='all';
 function renderBoardsPanel(filterText=''){
  const grid=$('boards-panel-grid');if(!grid)return;
  const q=(filterText||'').trim().toLowerCase();
  grid.innerHTML='';
  const list=BOARDS.filter(b=>{
   if(activeBoardCat!=='all'&&b.cat!==activeBoardCat)return false;
   if(q&&!(b.name.toLowerCase().includes(q)||b.title.toLowerCase().includes(q)||b.bgStyle.includes(q)))return false;
   return true;
  });
  if(!list.length){grid.innerHTML='<p class="note">No matching boards.</p>';return}
  list.forEach(tpl=>{
   const card=document.createElement('button');
   card.type='button';card.className='board-tpl-card';
   const cv=document.createElement('canvas');
   cv.width=240;cv.height=Math.round(cv.width*(tpl.h/tpl.w));
   renderBoard(cv,cloneBoard(tpl),{thumbMode:true});
   const cap=document.createElement('span');
   cap.className='home-mb-cap';
   cap.innerHTML=`<strong>${tpl.name}</strong><small>${tpl.slots.length} frames, ${tpl.w}x${tpl.h}</small>`;
   card.appendChild(cv);card.appendChild(cap);
   card.addEventListener('click',()=>openMoodBoard(tpl.id));
   grid.appendChild(card);
  });
 }

 const dlg=$('moodboard-dialog'),pv=$('mb-preview');

 function refreshPreview(){
  if(!cur||!pv)return;
  const sc=Math.min(680/cur.w,430/cur.h);
  pv.width=Math.max(240,Math.round(cur.w*sc));
  pv.height=Math.max(180,Math.round(cur.h*sc));
  renderBoard(pv,cur,{showSelection:true,selectedIdx:selSlot,customBg:bgImg});
  syncSlotControls();
 }

 function syncBoardControls(){
  if(!cur)return;
  if($('mb-bg-col'))$('mb-bg-col').value=cur.bg;
  if($('mb-bg-style'))$('mb-bg-style').value=cur.bgStyle;
  if($('mb-radius')){$('mb-radius').value=cur.radius;const o=$('mb-radius').nextElementSibling;if(o)o.textContent=cur.radius+' px'}
  if($('mb-borderw')){$('mb-borderw').value=cur.borderW;const o=$('mb-borderw').nextElementSibling;if(o)o.textContent=cur.borderW+' px'}
  if($('mb-bordercol'))$('mb-bordercol').value=cur.borderCol;
  if($('mb-shadow')){$('mb-shadow').value=cur.shadow;const o=$('mb-shadow').nextElementSibling;if(o)o.textContent=cur.shadow+'%'}
  if($('mb-tape'))$('mb-tape').checked=cur.tape;
  if($('mb-title'))$('mb-title').value=cur.title;
  if($('mb-sub'))$('mb-sub').value=cur.sub;
  if($('mb-font'))$('mb-font').value=cur.font;
  if($('mb-glook'))$('mb-glook').value=cur.globalLook||'none';
  if($('mb-gbright')){$('mb-gbright').value=cur.globalBright??100;const o=$('mb-gbright').nextElementSibling;if(o)o.textContent=(cur.globalBright??100)+'%'}
  if($('mb-gcon')){$('mb-gcon').value=cur.globalCon??100;const o=$('mb-gcon').nextElementSibling;if(o)o.textContent=(cur.globalCon??100)+'%'}
  if($('mb-gsat')){$('mb-gsat').value=cur.globalSat??100;const o=$('mb-gsat').nextElementSibling;if(o)o.textContent=(cur.globalSat??100)+'%'}
  if($('mb-gwarm')){$('mb-gwarm').value=cur.globalWarm??0;const o=$('mb-gwarm').nextElementSibling;if(o)o.textContent=(cur.globalWarm??0)+'%'}
  $('mb-tpl-strip')?.querySelectorAll('[data-mbt]').forEach(b=>b.classList.toggle('on',b.dataset.mbt===cur.id));
 }

 function syncSlotControls(){
  if(!cur||!cur.slots[selSlot])return;
  const s=cur.slots[selSlot];
  if($('mb-slot-lbl'))$('mb-slot-lbl').textContent=`Frame ${selSlot+1} of ${cur.slots.length}`+(s.img?' (Photo loaded)':' (Empty)');
  if($('mb-fw')){$('mb-fw').value=Math.round((s.w||0.3)*100);const o=$('mb-fw').nextElementSibling;if(o)o.textContent=Math.round((s.w||0.3)*100)+'%'}
  if($('mb-fh')){$('mb-fh').value=Math.round((s.h||0.4)*100);const o=$('mb-fh').nextElementSibling;if(o)o.textContent=Math.round((s.h||0.4)*100)+'%'}
  if($('mb-zoom')){$('mb-zoom').value=Math.round((s.zoom||1)*100);const o=$('mb-zoom').nextElementSibling;if(o)o.textContent=Math.round((s.zoom||1)*100)+'%'}
  if($('mb-rot')){$('mb-rot').value=Math.round(s.rot||0);const o=$('mb-rot').nextElementSibling;if(o)o.textContent=Math.round(s.rot||0)+'°'}
  if($('mb-fit'))$('mb-fit').value=s.fit||'cover';
  if($('mb-filter'))$('mb-filter').value=s.filter||'none';
 }

 function openMoodBoard(tplId){
  if(!dlg)return;
  const tpl=BOARDS.find(b=>b.id===tplId)||BOARDS[0];
  cur=cloneBoard(tpl);
  selSlot=0;bgImg=null;
  const strip=$('mb-tpl-strip');
  if(strip&&!strip.children.length){
   BOARDS.forEach(t=>{
    const b=document.createElement('button');
    b.type='button';b.dataset.mbt=t.id;b.textContent=t.name;
    b.addEventListener('click',()=>{
     const prevImgs=cur?cur.slots.map(s=>s.img).filter(Boolean):[];
     const prevGlobal=cur?{l:cur.globalLook,b:cur.globalBright,c:cur.globalCon,s:cur.globalSat,w:cur.globalWarm}:null;
     cur=cloneBoard(t);
     if(prevGlobal){cur.globalLook=prevGlobal.l;cur.globalBright=prevGlobal.b;cur.globalCon=prevGlobal.c;cur.globalSat=prevGlobal.s;cur.globalWarm=prevGlobal.w}
     if(prevImgs.length>cur.slots.length){
      autoArrangeSlots(prevImgs,$('mb-layout-mode')?.value||'grid');
     }else{
      prevImgs.forEach((im,i)=>{if(cur.slots[i])cur.slots[i].img=im});
     }
     selSlot=0;syncBoardControls();refreshPreview();
    });
    strip.appendChild(b);
   });
  }
  syncBoardControls();
  refreshPreview();
  if(!dlg.open)dlg.showModal();
 }
 window._totoneOpenMoodBoard=openMoodBoard;
 window._totoneOpenMoodBoardWithImages=(images,title)=>{
  if(!images||!images.length)return;
  openMoodBoard('editorial-wide');
  if(!cur)return;
  if(title){cur.title=title;cur.sub='VIDEO STILLS MOOD BOARD'}
  autoArrangeSlots(images,'grid');
  autoExtractPalette();
  syncBoardControls();
  refreshPreview();
  notify(`Created Mood Board from ${images.length} video frames`);
 };

 // Preview canvas hit-test, pan, and Shift+Drag swap
 if(pv){
  pv.addEventListener('pointerdown',e=>{
   if(!cur)return;
   const r=pv.getBoundingClientRect(),nx=(e.clientX-r.left)/r.width,ny=(e.clientY-r.top)/r.height;
   let hit=-1;
   for(let i=cur.slots.length-1;i>=0;i--){
    const s=cur.slots[i];
    if(nx>=s.x&&nx<=s.x+s.w&&ny>=s.y&&ny<=s.y+s.h){hit=i;break}
   }
   if(hit>=0){
    selSlot=hit;
    const s=cur.slots[hit];
    if(e.shiftKey){dragState={mode:'swap',from:hit};pv.setPointerCapture(e.pointerId);refreshPreview();return}
    if(!s.img){refreshPreview();$('mb-slot-file')?.click();return}
    dragState={mode:'pan',sx:e.clientX,sy:e.clientY,ox:s.ox||0,oy:s.oy||0,w:s.w*r.width,h:s.h*r.height};
    pv.setPointerCapture(e.pointerId);refreshPreview();
   }
  });
  pv.addEventListener('pointermove',e=>{
   if(!dragState||!cur||dragState.mode!=='pan')return;
   const s=cur.slots[selSlot];if(!s)return;
   s.ox=dragState.ox+(e.clientX-dragState.sx)/Math.max(20,dragState.w);
   s.oy=dragState.oy+(e.clientY-dragState.sy)/Math.max(20,dragState.h);
   refreshPreview();
  });
  pv.addEventListener('pointerup',e=>{
   if(dragState?.mode==='swap'&&cur){
    const r=pv.getBoundingClientRect(),nx=(e.clientX-r.left)/r.width,ny=(e.clientY-r.top)/r.height;
    let target=-1;
    for(let i=cur.slots.length-1;i>=0;i--){
     const s=cur.slots[i];
     if(nx>=s.x&&nx<=s.x+s.w&&ny>=s.y&&ny<=s.y+s.h){target=i;break}
    }
    if(target>=0&&target!==dragState.from){
     const a=cur.slots[dragState.from],b=cur.slots[target];
     [a.img,b.img]=[b.img,a.img];[a.zoom,b.zoom]=[b.zoom,a.zoom];[a.ox,b.ox]=[b.ox,a.ox];[a.oy,b.oy]=[b.oy,a.oy];
     selSlot=target;refreshPreview();notify(`Swapped Frame ${dragState.from+1} and Frame ${target+1}`);
    }
   }
   dragState=null;
  });
 }

 // Single slot upload
 $('mb-slot-upload')?.addEventListener('click',()=>$('mb-slot-file')?.click());
 $('mb-slot-file')?.addEventListener('change',e=>{
  const f=e.target.files?.[0];if(!f||!cur)return;
  const img=new Image();
  img.onload=()=>{
   const s=cur.slots[selSlot];if(s){s.img=img;s.zoom=1;s.ox=0;s.oy=0}
   refreshPreview();URL.revokeObjectURL(img.src);
  };
  img.src=URL.createObjectURL(f);e.target.value='';
 });

 // Unlimited photo upload with Smart Auto-Layout!
 $('mb-batch-btn')?.addEventListener('click',()=>$('mb-batch-file')?.click());
 $('mb-batch-file')?.addEventListener('change',e=>{
  const files=[...(e.target.files||[])];if(!files.length||!cur)return;
  const loadedImgs=new Array(files.length);
  let done=0;
  files.forEach((f,i)=>{
   const img=new Image();
   img.onload=()=>{
    loadedImgs[i]=img;done++;
    if(done===files.length){
     const valid=loadedImgs.filter(Boolean);
     const mode=$('mb-layout-mode')?.value||'auto';
     if(mode==='template'&&valid.length<=cur.slots.length){
      valid.forEach((im,idx)=>{cur.slots[idx].img=im;cur.slots[idx].zoom=1;cur.slots[idx].ox=0;cur.slots[idx].oy=0});
     }else{
      // Combine with any already-loaded photos if adding more, or replace cleanly
      autoArrangeSlots(valid,mode==='template'||mode==='auto'?'grid':mode);
     }
     autoExtractPalette();
     syncBoardControls();
     refreshPreview();
     notify(`Auto-arranged ${valid.length} photos onto your board`);
    }
    URL.revokeObjectURL(img.src);
   };
   img.onerror=()=>{done++};
   img.src=URL.createObjectURL(f);
  });
  e.target.value='';
 });

 // Auto-Layout switcher (re-arranges all loaded photos instantly!)
 $('mb-layout-mode')?.addEventListener('change',e=>{
  if(!cur)return;
  const imgs=cur.slots.map(s=>s.img).filter(Boolean);
  if(!imgs.length||e.target.value==='template')return;
  autoArrangeSlots(imgs,e.target.value==='auto'?'grid':e.target.value);
  syncBoardControls();refreshPreview();
 });

 // Global Look & Edits applied uniformly across EVERY photo on the board
 $('mb-glook')?.addEventListener('change',e=>{if(cur){cur.globalLook=e.target.value;refreshPreview()}});
 ['mb-gbright','mb-gcon','mb-gsat','mb-gwarm'].forEach(id=>{
  $(id)?.addEventListener('input',e=>{
   if(!cur)return;
   const v=+e.target.value;
   if(id==='mb-gbright')cur.globalBright=v;
   else if(id==='mb-gcon')cur.globalCon=v;
   else if(id==='mb-gsat')cur.globalSat=v;
   else if(id==='mb-gwarm')cur.globalWarm=v;
   const o=e.target.nextElementSibling;if(o)o.textContent=v+'%';
   refreshPreview();
  });
 });
 $('mb-gedit-reset')?.addEventListener('click',()=>{
  if(!cur)return;
  cur.globalLook='none';cur.globalBright=100;cur.globalCon=100;cur.globalSat=100;cur.globalWarm=0;
  cur.slots.forEach(s=>{s.filter='none'});
  syncBoardControls();refreshPreview();notify('Reset photo edits on all frames');
 });

 // Frame actions
 $('mb-slot-clear')?.addEventListener('click',()=>{
  if(!cur||!cur.slots[selSlot])return;
  cur.slots[selSlot].img=null;cur.slots[selSlot].ox=0;cur.slots[selSlot].oy=0;cur.slots[selSlot].zoom=1;
  refreshPreview();
 });
 $('mb-add-frame')?.addEventListener('click',()=>{
  if(!cur)return;
  const off=(cur.slots.length%5)*0.03;
  cur.slots.push({x:0.12+off,y:0.14+off,w:0.26,h:0.34,rot:0,ph:'#7d8590',img:null,zoom:1,ox:0,oy:0,fit:'cover',filter:'none'});
  selSlot=cur.slots.length-1;refreshPreview();notify('Added new frame');
 });
 $('mb-dup-frame')?.addEventListener('click',()=>{
  if(!cur||!cur.slots[selSlot])return;
  const s=cur.slots[selSlot];
  cur.slots.push({...s,x:Math.min(0.85,s.x+0.04),y:Math.min(0.85,s.y+0.04)});
  selSlot=cur.slots.length-1;refreshPreview();notify('Duplicated frame');
 });
 $('mb-swap-next')?.addEventListener('click',()=>{
  if(!cur||cur.slots.length<2)return;
  const nxt=(selSlot+1)%cur.slots.length;
  const a=cur.slots[selSlot],b=cur.slots[nxt];
  [a.img,b.img]=[b.img,a.img];[a.zoom,b.zoom]=[b.zoom,a.zoom];[a.ox,b.ox]=[b.ox,a.ox];[a.oy,b.oy]=[b.oy,a.oy];
  selSlot=nxt;refreshPreview();notify(`Swapped with Frame ${nxt+1}`);
 });
 $('mb-del-frame')?.addEventListener('click',()=>{
  if(!cur||cur.slots.length<=1){notify('Keep at least 1 frame on the board.');return}
  cur.slots.splice(selSlot,1);selSlot=Math.max(0,selSlot-1);refreshPreview();notify('Removed frame');
 });
 $('mb-fw')?.addEventListener('input',e=>{if(cur&&cur.slots[selSlot]){cur.slots[selSlot].w=Math.max(0.08,Math.min(0.92,(+e.target.value)/100));refreshPreview()}});
 $('mb-fh')?.addEventListener('input',e=>{if(cur&&cur.slots[selSlot]){cur.slots[selSlot].h=Math.max(0.08,Math.min(0.92,(+e.target.value)/100));refreshPreview()}});
 $('mb-zoom')?.addEventListener('input',e=>{if(cur&&cur.slots[selSlot]){cur.slots[selSlot].zoom=(+e.target.value)/100;refreshPreview()}});
 $('mb-rot')?.addEventListener('input',e=>{if(cur&&cur.slots[selSlot]){cur.slots[selSlot].rot=+e.target.value;refreshPreview()}});
 $('mb-fit')?.addEventListener('change',e=>{if(cur&&cur.slots[selSlot]){cur.slots[selSlot].fit=e.target.value;refreshPreview()}});
 $('mb-filter')?.addEventListener('change',e=>{if(cur&&cur.slots[selSlot]){cur.slots[selSlot].filter=e.target.value;refreshPreview()}});
 $('mb-center-photo')?.addEventListener('click',()=>{if(cur&&cur.slots[selSlot]){cur.slots[selSlot].ox=0;cur.slots[selSlot].oy=0;cur.slots[selSlot].zoom=1;refreshPreview()}});

 // Board background & global styling
 $('mb-bg-col')?.addEventListener('input',e=>{if(cur){cur.bg=e.target.value;bgImg=null;refreshPreview()}});
 $('mb-bg-style')?.addEventListener('change',e=>{if(cur){cur.bgStyle=e.target.value;bgImg=null;refreshPreview()}});
 document.querySelectorAll('#mb-bg-swatches [data-bgc]').forEach(btn=>{
  btn.addEventListener('click',()=>{if(!cur)return;cur.bg=btn.dataset.bgc;bgImg=null;if($('mb-bg-col'))$('mb-bg-col').value=cur.bg;refreshPreview()});
 });
 $('mb-bg-upload')?.addEventListener('click',()=>$('mb-bg-file')?.click());
 $('mb-bg-file')?.addEventListener('change',e=>{
  const f=e.target.files?.[0];if(!f)return;
  const img=new Image();img.onload=()=>{bgImg=img;refreshPreview();URL.revokeObjectURL(img.src)};
  img.src=URL.createObjectURL(f);e.target.value='';
 });
 $('mb-radius')?.addEventListener('input',e=>{if(cur){cur.radius=+e.target.value;syncBoardControls();refreshPreview()}});
 $('mb-borderw')?.addEventListener('input',e=>{if(cur){cur.borderW=+e.target.value;syncBoardControls();refreshPreview()}});
 $('mb-bordercol')?.addEventListener('input',e=>{if(cur){cur.borderCol=e.target.value;refreshPreview()}});
 $('mb-shadow')?.addEventListener('input',e=>{if(cur){cur.shadow=+e.target.value;syncBoardControls();refreshPreview()}});
 $('mb-tape')?.addEventListener('change',e=>{if(cur){cur.tape=e.target.checked;refreshPreview()}});
 $('mb-title')?.addEventListener('input',e=>{if(cur){cur.title=e.target.value;if(!cur.titleBox)cur.titleBox={x:0.05,y:0.04,w:0.9,align:'center'};refreshPreview()}});
 $('mb-sub')?.addEventListener('input',e=>{if(cur){cur.sub=e.target.value;refreshPreview()}});
 $('mb-font')?.addEventListener('change',e=>{if(cur){cur.font=e.target.value;refreshPreview()}});

 function autoExtractPalette(){
  if(!cur)return;
  const loaded=cur.slots.filter(s=>s.img);
  if(!loaded.length)return;
  const cols=[];
  loaded.slice(0,5).forEach(s=>{
   const t=document.createElement('canvas');t.width=12;t.height=12;
   const g=t.getContext('2d');g.drawImage(s.img,0,0,12,12);
   const d=g.getImageData(0,0,12,12).data;
   let r=0,gr=0,b=0,n=d.length/4;
   for(let i=0;i<d.length;i+=4){r+=d[i];gr+=d[i+1];b+=d[i+2]}
   cols.push('#'+[r/n,gr/n,b/n].map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''));
  });
  while(cols.length<5)cols.push(cur.palette[cols.length]||'#888888');
  cur.palette=cols;
  if(!cur.swatchBar)cur.swatchBar={x:0.20,y:0.90,w:0.60,h:0.055,dir:'h'};
 }
 $('mb-auto-pal')?.addEventListener('click',()=>{autoExtractPalette();refreshPreview();notify('Extracted palette from your board photos')});

 function renderSingleFrameLayer(b,s,idx){
  const W=b.w,H=b.h,pad=Math.round(Math.max(48,(b.borderW||0)*2+44));
  const sw=Math.round(s.w*W),sh=Math.round(s.h*H),polBottom=s.polaroid?Math.round(sh*0.16):0;
  const cv=document.createElement('canvas');cv.width=sw+pad*2;cv.height=sh+polBottom+pad*2;
  const g=cv.getContext('2d'),cx=cv.width/2,cy=pad+sh/2,rad=b.radius||0,bw=b.borderW||0,dark=isDarkHex(b.bg);
  g.save();g.translate(cx,cy);if(s.rot)g.rotate(s.rot*Math.PI/180);
  if(b.shadow>0){
   g.save();g.shadowColor=`rgba(0,0,0,${(b.shadow/100)*0.42})`;g.shadowBlur=Math.max(6,28*(b.shadow/50));g.shadowOffsetY=Math.max(3,10*(b.shadow/50));
   g.fillStyle=bw>0||s.polaroid?b.borderCol:'#000';rrPath(g,-sw/2-bw,-sh/2-bw,sw+bw*2,sh+bw*2+polBottom,rad);g.fill();g.restore();
  }
  if(bw>0||s.polaroid){g.fillStyle=b.borderCol||'#ffffff';rrPath(g,-sw/2-bw,-sh/2-bw,sw+bw*2,sh+bw*2+polBottom,rad);g.fill()}
  g.save();rrPath(g,-sw/2,-sh/2,sw,sh,Math.max(0,rad-bw*0.4));g.clip();
  if(s.img){
   g.fillStyle=dark?'#202227':'#e4e0d8';g.fillRect(-sw/2,-sh/2,sw,sh);
   g.filter=buildPhotoFilter(b,s);drawCover(g,s.img,-sw/2,-sh/2,sw,sh,s.zoom,s.ox,s.oy,s.fit);g.filter='none';
  }else{
   const pg=g.createLinearGradient(-sw/2,-sh/2,sw/2,sh/2);pg.addColorStop(0,s.ph||'#8c857b');pg.addColorStop(1,shiftHex(s.ph||'#8c857b',-24));
   g.fillStyle=pg;g.fillRect(-sw/2,-sh/2,sw,sh);
  }
  g.restore();
  if(b.tape){
   g.save();g.translate(0,-sh/2-bw);g.rotate(((idx%2===0?-1:1)*4)*Math.PI/180);
   g.fillStyle=dark?'rgba(235,226,205,0.42)':'rgba(218,205,180,0.62)';g.fillRect(-sw*0.18,-11,sw*0.36,22);g.restore();
  }
  g.restore();
  return {canvas:cv,cx:s.x*W+sw/2,cy:s.y*H+sh/2+(polBottom/2)};
 }

 // Open Mood Board in Totone Editor using core.js's real load() + layers[] API
 $('mb-open-editor')?.addEventListener('click',async()=>{
  if(!cur)return;
  const bSnap=cur,bgSnap=bgImg;
  const bgCv=document.createElement('canvas');bgCv.width=bSnap.w;bgCv.height=bSnap.h;
  renderBoard(bgCv,{...bSnap,slots:[],title:'',sub:''},{showSelection:false,customBg:bgSnap});
  const blob=await new Promise(res=>bgCv.toBlob(res,'image/png'));
  if(!blob)return;
  const f=new File([blob],bSnap.name.replace(/\s+/g,'-').toLowerCase()+'.png',{type:'image/png'});
  if(typeof load==='function'){
   await load(f);
   const scX=W/bSnap.w,scY=H/bSnap.h;
   bSnap.slots.forEach((s,idx)=>{
    const fr=renderSingleFrameLayer(bSnap,s,idx);
    const lcv=fr.canvas;
    const ld=lcv.getContext('2d').getImageData(0,0,lcv.width,lcv.height);
    const l={
     cv:lcv,d:ld,o:null,lk:false,sh:null,ol:null,
     x:Math.round(fr.cx*scX),y:Math.round(fr.cy*scY),
     s:scX,r:0,op:1,bm:'source-over',fl:false,vis:true,
     cl:0,ct:0,cr:0,cb:0,name:`Frame ${idx+1}`
    };
    layers.push(l);active=l;
   });
   if(bSnap.titleBox&&(bSnap.title||bSnap.sub)){
    const tCv=document.createElement('canvas');tCv.width=bSnap.w;tCv.height=bSnap.h;
    const tg=tCv.getContext('2d'),tb=bSnap.titleBox,dark=isDarkHex(bSnap.bg);
    const x=tb.x*bSnap.w,y=tb.y*bSnap.h,w=tb.w*bSnap.w;
    if(tb.badge){tg.fillStyle=dark?'rgba(20,21,25,0.88)':'rgba(255,255,255,0.92)';rrPath(tg,x,y-22,w,108,10);tg.fill()}
    const fam=bSnap.font==='serif'?'Georgia, "Times New Roman", serif':bSnap.font==='hand'?'"Brush Script MT", "Segoe Script", cursive':bSnap.font==='mono'?'ui-monospace, Consolas, monospace':'system-ui, sans-serif';
    tg.fillStyle=dark?'#f2f0ea':'#1c1d20';tg.textAlign=tb.align||'left';tg.textBaseline='top';
    const tx=tb.align==='center'?x+w/2:tb.align==='right'?x+w:x;
    tg.font=`700 44px ${fam}`;if(bSnap.title)tg.fillText(bSnap.title,tx,y);
    if(bSnap.sub){tg.fillStyle=dark?'rgba(242,240,234,0.68)':'rgba(28,29,32,0.62)';tg.font='500 17px system-ui, sans-serif';tg.fillText(bSnap.sub,tx,y+52)}
    const td=tg.getImageData(0,0,tCv.width,tCv.height);
    const tl={cv:tCv,d:td,o:null,lk:false,sh:null,ol:null,x:W/2,y:H/2,s:scX,r:0,op:1,bm:'source-over',fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,name:'Board Title'};
    layers.push(tl);active=tl;
   }
   if(typeof refreshLayers==='function')refreshLayers();
   if(typeof draw==='function')draw();
   if($('top-proj-name'))$('top-proj-name').value=bSnap.name;
   dlg.close();
   notify(`Opened "${bSnap.name}" with ${bSnap.slots.length} editable frame layers`);
  }
 });

 $('mb-download')?.addEventListener('click',()=>{
  if(!cur)return;
  const out=document.createElement('canvas');out.width=cur.w;out.height=cur.h;
  renderBoard(out,cur,{showSelection:false,customBg:bgImg});
  const a=document.createElement('a');a.download=`totone-${cur.id}.png`;a.href=out.toDataURL('image/png');a.click();
  notify('Downloaded high-res Mood Board PNG');
 });

 $('mb-close')?.addEventListener('click',()=>dlg?.close());
 dlg?.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});

 // Aspect Ratio switcher on the fly (keeps all loaded photos & edits!)
 $('mb-aspect')?.addEventListener('change',e=>{
  if(!cur||!e.target.value)return;
  const [nw,nh]=e.target.value.split('x').map(Number);
  if(nw&&nh){
   cur.w=nw;cur.h=nh;
   const imgs=cur.slots.map(s=>s.img).filter(Boolean);
   const mode=$('mb-layout-mode')?.value||'auto';
   if(imgs.length&&mode!=='template')autoArrangeSlots(imgs,mode==='auto'?'grid':mode);
   refreshPreview();
   notify(`Board resized to ${nw}x${nh}`);
  }
 });

 // Drag-and-drop image files directly onto Mood Board Studio to append photos & auto-layout!
 if(dlg){
  dlg.addEventListener('dragover',e=>{e.preventDefault()});
  dlg.addEventListener('drop',e=>{
   const files=[...(e.dataTransfer?.files||[])].filter(f=>f.type.startsWith('image/'));
   if(!files.length||!cur)return;
   e.preventDefault();e.stopPropagation();
   const existing=cur.slots.map(s=>s.img).filter(Boolean);
   const added=[];let done=0;
   files.forEach(f=>{
    const img=new Image();
    img.onload=()=>{
     added.push(img);done++;
     if(done===files.length){
      const all=[...existing,...added];
      const mode=$('mb-layout-mode')?.value||'auto';
      autoArrangeSlots(all,mode==='template'||mode==='auto'?'grid':mode);
      autoExtractPalette();syncBoardControls();refreshPreview();
      notify(`Added ${added.length} photos (${all.length} total on board)`);
     }
     URL.revokeObjectURL(img.src);
    };
    img.onerror=()=>{done++};
    img.src=URL.createObjectURL(f);
   });
  });
 }

 // Wire Design -> Boards panel (lazy-rendered) & Homepage controls
 let boardsRendered=false;
 function ensureBoardsRendered(){if(boardsRendered)return;boardsRendered=true;renderBoardsPanel($('boards-search')?.value||'')}
 function initHomepage(){
  document.querySelector('.tabs [data-t="boards"]')?.addEventListener('click',ensureBoardsRendered);
  document.querySelector('#cat-tabs [data-cat="design"]')?.addEventListener('click',()=>{
   if(window.requestIdleCallback)requestIdleCallback(ensureBoardsRendered,{timeout:800});
   else setTimeout(ensureBoardsRendered,120);
  });
  $('boards-open-full')?.addEventListener('click',()=>openMoodBoard('editorial-wide'));
  $('boards-search')?.addEventListener('input',e=>renderBoardsPanel(e.target.value));
  document.querySelectorAll('#boards-cats [data-bcat]').forEach(btn=>{
   btn.addEventListener('click',()=>{
    activeBoardCat=btn.dataset.bcat||'all';
    document.querySelectorAll('#boards-cats [data-bcat]').forEach(b=>b.classList.toggle('on',b===btn));
    renderBoardsPanel($('boards-search')?.value||'');
   });
  });

  const hs=$('home-search');
  if(hs){
   hs.addEventListener('input',()=>window._totoneFilterHomeSessions?.(hs.value));
   hs.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('cmd-open')?.click()}});
  }
  document.querySelectorAll('#home-mode-tabs [data-hm]').forEach(btn=>{
   btn.addEventListener('click',()=>{
    const mode=btn.dataset.hm;
    document.querySelectorAll('#home-mode-tabs [data-hm]').forEach(b=>b.classList.toggle('on',b===btn));
    const rec=$('home-recent-sec'),sizes=$('home-sizes-sec');
    if(rec)rec.hidden=(mode==='sizes');
    if(sizes)sizes.hidden=(mode==='recent');
   });
  });
  $('home-see-sessions')?.addEventListener('click',()=>$('empty-sessions')?.click());
  $('home-act-moodboard')?.addEventListener('click',()=>openMoodBoard('editorial-wide'));
  $('home-act-polaroid')?.addEventListener('click',()=>openMoodBoard('polaroid-pinboard'));
  $('home-act-custom')?.addEventListener('click',()=>{
   const box=$('empty-custom-dim');
   if(box){box.hidden=!box.hidden;if(!box.hidden)$('ec-w')?.focus()}
  });
  $('home-act-rmbg')?.addEventListener('click',()=>{$('empty-open')?.click();setTimeout(()=>document.querySelector('[data-cat="ai"]')?.click(),400)});
  document.querySelectorAll('[data-open-mb]').forEach(b=>b.addEventListener('click',()=>openMoodBoard(b.dataset.openMb||'editorial-wide')));
 }

 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initHomepage);
 else initHomepage();
})();
