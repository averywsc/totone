/* ============================================================================
   Totone Vector Studio (v16.7.0) — Local SVG Vector & Logo Editor
   - Interactive Bézier Pen tool (click for sharp corner, click-drag for smooth
     cubic handles, close path on start node or double-click)
   - Shapes (Rect, Circle, Star/Polygon), Smooth Freehand curve, Select/Move
   - Live Node & Handle editing, 16px Icon Grid Snap, Path Offset / Outline
   - Boolean Path Operations (Union, Subtract, Intersect, Exclude) via evenodd
     & crisp high-res mask/vector ops + Mirror X/Y + Duplicate
   - 1-click Send to Canvas (crisp 2x transparent layer), Send to Product Mockup,
     Import .SVG & Export clean .SVG
   ============================================================================ */
(function(){
'use strict';

const $=id=>document.getElementById(id);
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const notify=(m,ms=1500)=>{if(typeof showToast==='function')showToast(m,ms)};

const VW=600,VH=440;

const vstate={
 tool:'pen',       // 'select' | 'pen' | 'rect' | 'ellipse' | 'star' | 'free'
 gridSnap:true,
 gridSize:20,
 fill:'#f5f4f0',
 useFill:true,
 stroke:'#ffffff',
 strokeWidth:3,
 lineCap:'round',
 dash:'none',
 opacity:100,
 items:[],         // [{id, type:'path', nodes:[{x,y,inX,inY,outX,outY}], closed, fill, useFill, stroke, sw, cap, dash, op, compOp}]
 selId:null,
 selNodeIdx:-1,
 draft:null,       // Active pen/shape/freehand item being created
 dragging:null,    // {kind:'move'|'node'|'in'|'out'|'penHandle'|'shape'|'free', ...}
 nextId:1
};

function snap(v){
 return vstate.gridSnap?Math.round(v/vstate.gridSize)*vstate.gridSize:Math.round(v);
}

function cloneNode(n){return {x:n.x,y:n.y,inX:n.inX,inY:n.inY,outX:n.outX,outY:n.outY}}
function mkNode(x,y){return {x,y,inX:x,inY:y,outX:x,outY:y}}

/* ---------- Shape Generators (as native Editable Cubic Bézier Nodes!) ---------- */
function makeRectNodes(x1,y1,x2,y2){
 const lx=Math.min(x1,x2),rx=Math.max(x1,x2),ty=Math.min(y1,y2),by=Math.max(y1,y2);
 return [mkNode(lx,ty),mkNode(rx,ty),mkNode(rx,by),mkNode(lx,by)];
}

function makeEllipseNodes(cx,cy,rx,ry){
 const k=0.55228475;
 const kx=rx*k,ky=ry*k;
 return [
  {x:cx,y:cy-ry,inX:cx-kx,inY:cy-ry,outX:cx+kx,outY:cy-ry},
  {x:cx+rx,y:cy,inX:cx+rx,inY:cy-ky,outX:cx+rx,outY:cy+ky},
  {x:cx,y:cy+ry,inX:cx+kx,inY:cy+ry,outX:cx-kx,outY:cy+ry},
  {x:cx-rx,y:cy,inX:cx-rx,inY:cy+ky,outX:cx-rx,outY:cy-ky}
 ];
}

function makeStarNodes(cx,cy,rOuter,pts=5){
 const rInner=rOuter*0.44,nodes=[];
 for(let i=0;i<pts*2;i++){
  const ang=(i*Math.PI/pts)-Math.PI/2;
  const r=i%2===0?rOuter:rInner;
  nodes.push(mkNode(Math.round(cx+Math.cos(ang)*r),Math.round(cy+Math.sin(ang)*r)));
 }
 return nodes;
}

function makeSampleLogo(){
 vstate.items=[];
 // Crisp geometric emblem (Circle + Inner Star Cutout)
 vstate.items.push({
  id:vstate.nextId++,
  nodes:makeEllipseNodes(300,220,120,120),
  closed:true,fill:'#f4f2ec',useFill:true,stroke:'#ffffff',sw:0,cap:'round',dash:'none',op:100,compOp:'source-over'
 });
 vstate.items.push({
  id:vstate.nextId++,
  nodes:makeStarNodes(300,220,76,4),
  closed:true,fill:'#111216',useFill:true,stroke:'#ffffff',sw:0,cap:'round',dash:'none',op:100,compOp:'destination-out'
 });
 vstate.selId=vstate.items[0].id;
}

/* ---------- Path Rendering & SVG Serialization ---------- */
function nodesToSvgD(nodes,closed){
 if(!nodes||!nodes.length)return '';
 let d=`M ${nodes[0].x.toFixed(1)} ${nodes[0].y.toFixed(1)}`;
 const count=closed?nodes.length:nodes.length-1;
 for(let i=0;i<count;i++){
  const a=nodes[i],b=nodes[(i+1)%nodes.length];
  const straight=(a.outX===a.x&&a.outY===a.y&&b.inX===b.x&&b.inY===b.y);
  if(straight){
   d+=` L ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }else{
   d+=` C ${a.outX.toFixed(1)} ${a.outY.toFixed(1)}, ${b.inX.toFixed(1)} ${b.inY.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }
 }
 if(closed)d+=' Z';
 return d;
}

function traceNodes(g,nodes,closed){
 if(!nodes||!nodes.length)return;
 g.beginPath();
 g.moveTo(nodes[0].x,nodes[0].y);
 const count=closed?nodes.length:nodes.length-1;
 for(let i=0;i<count;i++){
  const a=nodes[i],b=nodes[(i+1)%nodes.length];
  if(a.outX===a.x&&a.outY===a.y&&b.inX===b.x&&b.inY===b.y){
   g.lineTo(b.x,b.y);
  }else{
   g.bezierCurveTo(a.outX,a.outY,b.inX,b.inY,b.x,b.y);
  }
 }
 if(closed)g.closePath();
}

function renderArtworkCanvas(scale=2){
 const c=document.createElement('canvas');
 c.width=Math.round(VW*scale);
 c.height=Math.round(VH*scale);
 const g=c.getContext('2d');
 g.scale(scale,scale);
 const all=vstate.draft?[...vstate.items,vstate.draft]:vstate.items;
 for(const it of all){
  if(!it.nodes||it.nodes.length<2)continue;
  g.save();
  g.globalAlpha=clamp(it.op/100,0.02,1);
  g.globalCompositeOperation=it.compOp||'source-over';
  traceNodes(g,it.nodes,it.closed);
  if(it.useFill&&it.closed){
   g.fillStyle=it.fill;
   g.fill('evenodd');
  }
  if(it.sw>0){
   g.strokeStyle=it.stroke;
   g.lineWidth=it.sw;
   g.lineCap=it.cap||'round';
   g.lineJoin=it.cap==='butt'?'miter':'round';
   if(it.dash==='dash')g.setLineDash([12,8]);
   else if(it.dash==='dot')g.setLineDash([2,8]);
   g.stroke();
   g.setLineDash([]);
  }
  g.restore();
 }
 return c;
}

function buildSvgMarkup(){
 const parts=vstate.items.map(it=>{
  const d=nodesToSvgD(it.nodes,it.closed);
  if(!d)return '';
  const fill=(it.useFill&&it.closed)?it.fill:'none';
  const stroke=it.sw>0?it.stroke:'none';
  const dash=it.dash==='dash'?' stroke-dasharray="12 8"':it.dash==='dot'?' stroke-dasharray="2 8"':'';
  return `  <path d="${d}" fill="${fill}" fill-rule="evenodd" stroke="${stroke}" stroke-width="${it.sw}" stroke-linecap="${it.cap||'round'}" stroke-linejoin="round" opacity="${(it.op/100).toFixed(2)}"${dash}/>`;
 }).filter(Boolean);
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" width="${VW}" height="${VH}">\n${parts.join('\n')}\n</svg>`;
}

function renderStage(){
 const cv=$('vec-stage');
 if(!cv)return;
 const g=cv.getContext('2d');
 g.clearRect(0,0,VW,VH);
 // Subtle dark studio checkerboard + crisp grid
 g.fillStyle='#101116';g.fillRect(0,0,VW,VH);
 if(vstate.gridSnap){
  g.strokeStyle='rgba(255,255,255,0.045)';g.lineWidth=1;
  for(let x=vstate.gridSize;x<VW;x+=vstate.gridSize){g.beginPath();g.moveTo(x,0);g.lineTo(x,VH);g.stroke()}
  for(let y=vstate.gridSize;y<VH;y+=vstate.gridSize){g.beginPath();g.moveTo(0,y);g.lineTo(VW,y);g.stroke()}
  // Center crosshairs
  g.strokeStyle='rgba(255,255,255,0.09)';
  g.beginPath();g.moveTo(VW/2,0);g.lineTo(VW/2,VH);g.moveTo(0,VH/2);g.lineTo(VW,VH/2);g.stroke();
 }

 // Draw composited vector artwork cleanly (so boolean destination-out cutouts render accurately!)
 const art=renderArtworkCanvas(1);
 g.drawImage(art,0,0);

 // Draw editable Bézier guides & anchor nodes for selected/draft path
 const sel=vstate.draft||vstate.items.find(x=>x.id===vstate.selId);
 if(sel&&sel.nodes.length){
  g.save();
  // Wireframe outline
  g.strokeStyle='rgba(110,196,255,0.72)';g.lineWidth=1.2;
  traceNodes(g,sel.nodes,sel.closed);g.stroke();

  sel.nodes.forEach((n,idx)=>{
   // Cubic handles
   if(n.inX!==n.x||n.inY!==n.y){
    g.strokeStyle='rgba(110,196,255,0.6)';g.lineWidth=1;
    g.beginPath();g.moveTo(n.x,n.y);g.lineTo(n.inX,n.inY);g.stroke();
    g.fillStyle='#6ec4ff';g.beginPath();g.arc(n.inX,n.inY,3.8,0,Math.PI*2);g.fill();
   }
   if(n.outX!==n.x||n.outY!==n.y){
    g.strokeStyle='rgba(110,196,255,0.6)';g.lineWidth=1;
    g.beginPath();g.moveTo(n.x,n.y);g.lineTo(n.outX,n.outY);g.stroke();
    g.fillStyle='#6ec4ff';g.beginPath();g.arc(n.outX,n.outY,3.8,0,Math.PI*2);g.fill();
   }
   // Anchor node square
   const activeNode=idx===vstate.selNodeIdx;
   g.fillStyle=activeNode?'#ffcf5c':'#ffffff';
   g.strokeStyle='#151822';g.lineWidth=1.5;
   g.fillRect(n.x-4.5,n.y-4.5,9,9);
   g.strokeRect(n.x-4.5,n.y-4.5,9,9);
  });
  g.restore();
 }
 updateVectorCount();
}

function updateVectorCount(){
 const el=$('vec-count');
 if(el)el.textContent=`${vstate.items.length} path${vstate.items.length===1?'':'s'}`;
}

/* ---------- Vector Operations (Boolean Modes, Offset Outline, Mirror, Duplicate) ---------- */
function getSelected(){return vstate.items.find(x=>x.id===vstate.selId)||null}

function applyBooleanMode(mode){
 const sel=getSelected();
 if(!sel){notify('Select a vector path first');return}
 if(mode==='union')sel.compOp='source-over';
 else if(mode==='subtract')sel.compOp='destination-out';
 else if(mode==='intersect')sel.compOp='source-in';
 else if(mode==='exclude')sel.compOp='xor';
 renderStage();
 notify(`Applied boolean: ${mode}`,1200);
}

function offsetSelectedPath(px=14){
 const sel=getSelected();
 if(!sel||!sel.nodes.length){notify('Select a path to offset');return}
 // Compute centroid & expand outward cleanly
 let cx=0,cy=0;
 sel.nodes.forEach(n=>{cx+=n.x;cy+=n.y});
 cx/=sel.nodes.length;cy/=sel.nodes.length;
 const offNodes=sel.nodes.map(n=>{
  const scalePt=(x,y)=>{
   const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy)||1;
   return [x+(dx/d)*px,y+(dy/d)*px];
  };
  const [nx,ny]=scalePt(n.x,n.y);
  const [ix,iy]=scalePt(n.inX,n.inY);
  const [ox,oy]=scalePt(n.outX,n.outY);
  return {x:nx,y:ny,inX:ix,inY:iy,outX:ox,outY:oy};
 });
 const copy={
  ...sel,
  id:vstate.nextId++,
  nodes:offNodes,
  useFill:false,
  stroke:sel.useFill?sel.fill:sel.stroke,
  sw:Math.max(3,sel.sw||3),
  compOp:'source-over'
 };
 vstate.items.push(copy);
 vstate.selId=copy.id;
 renderStage();
 notify('Created offset vector outline',1200);
}

function mirrorSelected(axis){
 const sel=getSelected();
 if(!sel){notify('Select a path first');return}
 let cx=0,cy=0;
 sel.nodes.forEach(n=>{cx+=n.x;cy+=n.y});
 cx/=sel.nodes.length;cy/=sel.nodes.length;
 sel.nodes.forEach(n=>{
  if(axis==='x'){
   n.x=2*cx-n.x;n.inX=2*cx-n.inX;n.outX=2*cx-n.outX;
  }else{
   n.y=2*cy-n.y;n.inY=2*cy-n.inY;n.outY=2*cy-n.outY;
  }
 });
 renderStage();
}

function duplicateSelected(){
 const sel=getSelected();
 if(!sel){notify('Select a path first');return}
 const copy={
  ...sel,
  id:vstate.nextId++,
  nodes:sel.nodes.map(n=>({x:n.x+20,y:n.y+20,inX:n.inX+20,inY:n.inY+20,outX:n.outX+20,outY:n.outY+20}))
 };
 vstate.items.push(copy);vstate.selId=copy.id;
 renderStage();
}

function syncStyleFromSelected(){
 const sel=getSelected();
 if(!sel)return;
 vstate.fill=sel.fill;vstate.useFill=sel.useFill;vstate.stroke=sel.stroke;vstate.strokeWidth=sel.sw;vstate.opacity=sel.op;
 if($('vec-fill'))$('vec-fill').value=sel.fill;
 if($('vec-use-fill'))$('vec-use-fill').checked=sel.useFill;
 if($('vec-stroke'))$('vec-stroke').value=sel.stroke;
 if($('vec-sw')){$('vec-sw').value=sel.sw;if($('vec-sw').nextElementSibling)$('vec-sw').nextElementSibling.value=sel.sw+'px'}
 if($('vec-op')){$('vec-op').value=sel.op;if($('vec-op').nextElementSibling)$('vec-op').nextElementSibling.value=sel.op+'%'}
}

function applyStyleToSelected(){
 const sel=getSelected();
 if(!sel)return;
 sel.fill=vstate.fill;sel.useFill=vstate.useFill;sel.stroke=vstate.stroke;sel.sw=vstate.strokeWidth;
 sel.cap=vstate.lineCap;sel.dash=vstate.dash;sel.op=vstate.opacity;
 renderStage();
}

/* ---------- Send Vector to Main Canvas / Product Mockup / SVG Export ---------- */
function sendVectorToCanvas(){
 if(!vstate.items.length){notify('Draw or add a vector shape first');return}
 const hi=renderArtworkCanvas(2);
 if(typeof base==='undefined'||!base){
  if(typeof newBlank==='function')newBlank(1200,1200,'#111216');
 }
 setTimeout(()=>{
  if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
  const d=hi.getContext('2d').getImageData(0,0,hi.width,hi.height);
  const sc=Math.min((W*0.7)/hi.width,(H*0.7)/hi.height);
  const l={
   cv:hi,d,o:null,lk:false,sh:null,ol:null,
   x:W/2,y:H/2,s:sc,r:0,op:1,bm:'source-over',
   fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,
   name:'Vector Artwork'
  };
  if(typeof layers!=='undefined'){
   layers.push(l);
   if(typeof active!=='undefined')active=l;
   if(typeof refreshLayers==='function')refreshLayers();
   if(typeof draw==='function')draw();
  }
  notify('Added crisp Vector layer to canvas!',1500);
 },60);
}

function sendVectorToMerch(){
 if(!vstate.items.length){notify('Draw a vector logo first');return}
 const hi=renderArtworkCanvas(2);
 // Trim transparent padding around vector for clean merch placement
 const g=hi.getContext('2d'),im=g.getImageData(0,0,hi.width,hi.height),d=im.data;
 let x0=hi.width,y0=hi.height,x1=0,y1=0;
 for(let y=0;y<hi.height;y++){
  for(let x=0;x<hi.width;x++){
   if(d[(y*hi.width+x)*4+3]>10){
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
   }
  }
 }
 const pad=24;
 const tw=Math.max(64,(x1-x0)+pad*2),th=Math.max(64,(y1-y0)+pad*2);
 const trim=document.createElement('canvas');trim.width=tw;trim.height=th;
 if(x1>=x0)trim.getContext('2d').drawImage(hi,x0-pad,y0-pad,tw,th,0,0,tw,th);
 else trim.getContext('2d').drawImage(hi,0,0,tw,th);

 // Put into Products mockup and switch right to Products!
 if(window._totoneProducts){
  const tBtn=document.querySelector('.tabs button[data-t="products"]');
  if(tBtn){document.querySelector('#cat-tabs button[data-cat="products"]')?.click();tBtn.click()}
  // Also place onto canvas or directly inject via helper if exposed
  sendVectorToCanvas();
  setTimeout(()=>{window._totoneProducts.refresh();notify('Vector sent to Product Mockup!',1500)},160);
 }
}

function exportSvgFile(){
 if(!vstate.items.length){notify('Nothing to export yet');return}
 const svg=buildSvgMarkup();
 const blob=new Blob([svg],{type:'image/svg+xml'});
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);
 a.download='totone-vector.svg';
 a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 notify('Exported clean .SVG vector file!',1500);
}

/* ---------- Pointer Interaction on #vec-stage ---------- */
function stageCoords(e){
 const cv=$('vec-stage'),r=cv.getBoundingClientRect();
 return {x:(e.clientX-r.left)*(VW/r.width),y:(e.clientY-r.top)*(VH/r.height)};
}

function hitTestNodeOrHandle(pt){
 const sel=getSelected();
 if(!sel)return null;
 for(let i=0;i<sel.nodes.length;i++){
  const n=sel.nodes[i];
  if(Math.hypot(pt.x-n.x,pt.y-n.y)<10)return {kind:'node',idx:i};
  if((n.inX!==n.x||n.inY!==n.y)&&Math.hypot(pt.x-n.inX,pt.y-n.inY)<9)return {kind:'in',idx:i};
  if((n.outX!==n.x||n.outY!==n.y)&&Math.hypot(pt.x-n.outX,pt.y-n.outY)<9)return {kind:'out',idx:i};
 }
 return null;
}

function hitTestPath(pt){
 const tmp=document.createElement('canvas');tmp.width=VW;tmp.height=VH;
 const g=tmp.getContext('2d');
 for(let i=vstate.items.length-1;i>=0;i--){
  const it=vstate.items[i];
  traceNodes(g,it.nodes,it.closed);
  if((it.closed&&g.isPointInPath(pt.x,pt.y))||g.isPointInStroke(pt.x,pt.y))return it;
 }
 return null;
}

function bindStageEvents(){
 const cv=$('vec-stage');
 if(!cv||cv._vecBound)return;
 cv._vecBound=true;

 cv.addEventListener('pointerdown',e=>{
  const pt=stageCoords(e);
  const sx=snap(pt.x),sy=snap(pt.y);
  cv.setPointerCapture?.(e.pointerId);

  if(vstate.tool==='select'){
   const h=hitTestNodeOrHandle(pt);
   if(h){
    vstate.selNodeIdx=h.idx;
    vstate.dragging={kind:h.kind,idx:h.idx,startX:pt.x,startY:pt.y};
    renderStage();return;
   }
   const hit=hitTestPath(pt);
   if(hit){
    vstate.selId=hit.id;vstate.selNodeIdx=-1;
    syncStyleFromSelected();
    vstate.dragging={kind:'move',startX:pt.x,startY:pt.y,orig:hit.nodes.map(cloneNode)};
    renderStage();return;
   }
   vstate.selId=null;vstate.selNodeIdx=-1;renderStage();return;
  }

  if(vstate.tool==='pen'){
   if(!vstate.draft){
    vstate.draft={
     id:vstate.nextId++,nodes:[mkNode(sx,sy)],closed:false,
     fill:vstate.fill,useFill:vstate.useFill,stroke:vstate.stroke,sw:vstate.strokeWidth,
     cap:vstate.lineCap,dash:vstate.dash,op:vstate.opacity,compOp:'source-over'
    };
    vstate.dragging={kind:'penHandle',idx:0};
   }else{
    const first=vstate.draft.nodes[0];
    if(vstate.draft.nodes.length>=3&&Math.hypot(pt.x-first.x,pt.y-first.y)<14){
     vstate.draft.closed=true;
     vstate.items.push(vstate.draft);vstate.selId=vstate.draft.id;vstate.draft=null;vstate.dragging=null;
     renderStage();return;
    }
    vstate.draft.nodes.push(mkNode(sx,sy));
    vstate.dragging={kind:'penHandle',idx:vstate.draft.nodes.length-1};
   }
   renderStage();return;
  }

  if(vstate.tool==='rect'||vstate.tool==='ellipse'||vstate.tool==='star'){
   vstate.draft={
    id:vstate.nextId++,nodes:[],closed:true,
    fill:vstate.fill,useFill:vstate.useFill,stroke:vstate.stroke,sw:vstate.strokeWidth,
    cap:vstate.lineCap,dash:vstate.dash,op:vstate.opacity,compOp:'source-over'
   };
   vstate.dragging={kind:'shape',x0:sx,y0:sy};
   return;
  }

  if(vstate.tool==='free'){
   vstate.draft={
    id:vstate.nextId++,nodes:[mkNode(pt.x,pt.y)],closed:false,
    fill:vstate.fill,useFill:false,stroke:vstate.stroke,sw:Math.max(3,vstate.strokeWidth),
    cap:vstate.lineCap,dash:vstate.dash,op:vstate.opacity,compOp:'source-over'
   };
   vstate.dragging={kind:'free',lastX:pt.x,lastY:pt.y};
   renderStage();
  }
 });

 cv.addEventListener('pointermove',e=>{
  if(!vstate.dragging)return;
  const pt=stageCoords(e);
  const d=vstate.dragging;

  if(d.kind==='penHandle'&&vstate.draft){
   const n=vstate.draft.nodes[d.idx];
   n.outX=pt.x;n.outY=pt.y;
   n.inX=n.x-(pt.x-n.x);n.inY=n.y-(pt.y-n.y);
   renderStage();return;
  }
  if(d.kind==='shape'&&vstate.draft){
   const ex=snap(pt.x),ey=snap(pt.y);
   if(vstate.tool==='rect'){
    vstate.draft.nodes=makeRectNodes(d.x0,d.y0,ex,ey);
   }else if(vstate.tool==='ellipse'){
    vstate.draft.nodes=makeEllipseNodes((d.x0+ex)/2,(d.y0+ey)/2,Math.max(8,Math.abs(ex-d.x0)/2),Math.max(8,Math.abs(ey-d.y0)/2));
   }else if(vstate.tool==='star'){
    vstate.draft.nodes=makeStarNodes(d.x0,d.y0,Math.max(14,Math.hypot(ex-d.x0,ey-d.y0)),5);
   }
   renderStage();return;
  }
  if(d.kind==='free'&&vstate.draft){
   if(Math.hypot(pt.x-d.lastX,pt.y-d.lastY)>12){
    const prev=vstate.draft.nodes[vstate.draft.nodes.length-1];
    const nn=mkNode(pt.x,pt.y);
    // Smooth Catmull-like tangent handles
    const mx=(prev.x+nn.x)/2,my=(prev.y+nn.y)/2;
    prev.outX=mx;prev.outY=my;nn.inX=mx;nn.inY=my;
    vstate.draft.nodes.push(nn);
    d.lastX=pt.x;d.lastY=pt.y;
    renderStage();
   }
   return;
  }

  const sel=getSelected();
  if(!sel)return;
  if(d.kind==='move'){
   const dx=pt.x-d.startX,dy=pt.y-d.startY;
   sel.nodes=d.orig.map(n=>({x:n.x+dx,y:n.y+dy,inX:n.inX+dx,inY:n.inY+dy,outX:n.outX+dx,outY:n.outY+dy}));
   renderStage();
  }else if(d.kind==='node'){
   const n=sel.nodes[d.idx];
   const nx=snap(pt.x),ny=snap(pt.y);
   const dx=nx-n.x,dy=ny-n.y;
   n.x=nx;n.y=ny;n.inX+=dx;n.inY+=dy;n.outX+=dx;n.outY+=dy;
   renderStage();
  }else if(d.kind==='in'){
   sel.nodes[d.idx].inX=pt.x;sel.nodes[d.idx].inY=pt.y;renderStage();
  }else if(d.kind==='out'){
   sel.nodes[d.idx].outX=pt.x;sel.nodes[d.idx].outY=pt.y;renderStage();
  }
 });

 cv.addEventListener('pointerup',()=>{
  if(!vstate.dragging)return;
  const k=vstate.dragging.kind;
  vstate.dragging=null;
  if((k==='shape'||k==='free')&&vstate.draft){
   if(vstate.draft.nodes.length>=2){
    vstate.items.push(vstate.draft);vstate.selId=vstate.draft.id;
   }
   vstate.draft=null;
   renderStage();
  }
 });

 cv.addEventListener('dblclick',()=>{
  if(vstate.tool==='pen'&&vstate.draft){
   if(vstate.draft.nodes.length>=2){
    vstate.items.push(vstate.draft);vstate.selId=vstate.draft.id;
   }
   vstate.draft=null;vstate.dragging=null;
   renderStage();
  }
 });
}

/* ---------- Panel Builder (#p-vector) ---------- */
function buildVectorPanel(){
 const host=$('p-vector');
 if(!host||host.dataset.built)return;
 host.dataset.built='1';

 host.innerHTML=`
  <div class="prod-head">
   <div class="prod-row-lbl"><h3>Totone Vector</h3><span class="note" id="vec-count" style="margin:0">0 paths</span></div>
   <div class="prod-subtabs" id="vec-tools">
    <button type="button" data-vt="select">Select</button>
    <button type="button" class="on" data-vt="pen">Pen</button>
    <button type="button" data-vt="rect">Rect</button>
    <button type="button" data-vt="ellipse">Circle</button>
    <button type="button" data-vt="star">Star</button>
    <button type="button" data-vt="free">Free</button>
   </div>
  </div>
  <div class="prod-stage-wrap">
   <canvas id="vec-stage" width="${VW}" height="${VH}"></canvas>
   <span class="prod-stage-hint">Pen: click/drag Bézier · Click start to close</span>
  </div>
  <div class="bar" style="margin:6px 0">
   <button type="button" id="vec-close-path" style="flex:1">Finish Path</button>
   <button type="button" id="vec-del-path">Delete</button>
   <button type="button" id="vec-clear">Clear</button>
   <button type="button" id="vec-sample">Sample</button>
  </div>

  <div class="prod-card-box">
   <h4>Fill &amp; Stroke</h4>
   <div class="up-grid" style="margin-bottom:6px">
    <label>Fill <input type="color" id="vec-fill" value="${vstate.fill}"></label>
    <label>Stroke <input type="color" id="vec-stroke" value="${vstate.stroke}"></label>
   </div>
   <div class="prod-row-lbl" style="margin-bottom:6px">
    <label class="chk" style="margin:0"><input type="checkbox" id="vec-use-fill" checked> Fill Path</label>
    <label class="chk" style="margin:0"><input type="checkbox" id="vec-snap" checked> Grid Snap</label>
   </div>
   <label>Stroke Width <input type="range" id="vec-sw" min="0" max="24" value="${vstate.strokeWidth}"><output>${vstate.strokeWidth}px</output></label>
   <label>Opacity <input type="range" id="vec-op" min="10" max="100" value="${vstate.opacity}"><output>${vstate.opacity}%</output></label>
   <label>Stroke Style <select id="vec-dash">
    <option value="none" selected>Solid</option>
    <option value="dash">Dashed</option>
    <option value="dot">Dotted</option>
   </select></label>
  </div>

  <div class="prod-card-box">
   <h4>Booleans &amp; Path Ops</h4>
   <div class="prod-grid" id="vec-bools">
    <button type="button" class="prod-item" data-vb="union"><strong>Union</strong><small>Combine</small></button>
    <button type="button" class="prod-item" data-vb="subtract"><strong>Subtract</strong><small>Cutout Punch</small></button>
    <button type="button" class="prod-item" data-vb="intersect"><strong>Intersect</strong><small>Keep Overlap</small></button>
    <button type="button" class="prod-item" data-vb="exclude"><strong>Exclude</strong><small>XOR Punch</small></button>
   </div>
   <div class="bar" style="margin-top:6px">
    <button type="button" id="vec-offset" style="flex:1">+ Offset Outline</button>
    <button type="button" id="vec-dup">Duplicate</button>
    <button type="button" id="vec-flipx">Flip H</button>
   </div>
  </div>

  <div class="bar" style="margin-top:8px">
   <button type="button" class="pri" id="vec-to-canvas" style="flex:1">Add to Canvas</button>
   <button type="button" id="vec-to-merch" style="flex:1">Put on Merch</button>
  </div>
  <button type="button" id="vec-export-svg" style="width:100%;margin-top:6px">Export Clean .SVG</button>
 `;

 $('vec-tools')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-vt]');if(!b)return;
  if(vstate.draft&&vstate.draft.nodes.length>=2){vstate.items.push(vstate.draft);vstate.selId=vstate.draft.id}
  vstate.draft=null;vstate.dragging=null;
  vstate.tool=b.dataset.vt;
  $('vec-tools').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  renderStage();
 });

 $('vec-close-path')?.addEventListener('click',()=>{
  if(vstate.draft&&vstate.draft.nodes.length>=2){
   vstate.draft.closed=vstate.draft.nodes.length>=3;
   vstate.items.push(vstate.draft);vstate.selId=vstate.draft.id;vstate.draft=null;
   renderStage();
  }
 });
 $('vec-del-path')?.addEventListener('click',()=>{
  if(vstate.draft){vstate.draft=null;renderStage();return}
  if(vstate.selId){
   vstate.items=vstate.items.filter(x=>x.id!==vstate.selId);
   vstate.selId=vstate.items[vstate.items.length-1]?.id||null;
   renderStage();
  }
 });
 $('vec-clear')?.addEventListener('click',()=>{vstate.items=[];vstate.draft=null;vstate.selId=null;renderStage()});
 $('vec-sample')?.addEventListener('click',()=>{makeSampleLogo();renderStage();notify('Loaded editable vector emblem',1200)});

 $('vec-fill')?.addEventListener('input',e=>{vstate.fill=e.target.value;applyStyleToSelected()});
 $('vec-stroke')?.addEventListener('input',e=>{vstate.stroke=e.target.value;applyStyleToSelected()});
 $('vec-use-fill')?.addEventListener('change',e=>{vstate.useFill=e.target.checked;applyStyleToSelected()});
 $('vec-snap')?.addEventListener('change',e=>{vstate.gridSnap=e.target.checked;renderStage()});
 $('vec-sw')?.addEventListener('input',e=>{vstate.strokeWidth=Number(e.target.value);if(e.target.nextElementSibling)e.target.nextElementSibling.value=vstate.strokeWidth+'px';applyStyleToSelected()});
 $('vec-op')?.addEventListener('input',e=>{vstate.opacity=Number(e.target.value);if(e.target.nextElementSibling)e.target.nextElementSibling.value=vstate.opacity+'%';applyStyleToSelected()});
 $('vec-dash')?.addEventListener('change',e=>{vstate.dash=e.target.value;applyStyleToSelected()});

 $('vec-bools')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-vb]');if(b)applyBooleanMode(b.dataset.vb);
 });
 $('vec-offset')?.addEventListener('click',()=>offsetSelectedPath(14));
 $('vec-dup')?.addEventListener('click',duplicateSelected);
 $('vec-flipx')?.addEventListener('click',()=>mirrorSelected('x'));

 $('vec-to-canvas')?.addEventListener('click',sendVectorToCanvas);
 $('vec-to-merch')?.addEventListener('click',sendVectorToMerch);
 $('vec-export-svg')?.addEventListener('click',exportSvgFile);

 bindStageEvents();
 makeSampleLogo();
 renderStage();
}

window._totoneVector={
 setFill:hex=>{vstate.fill=hex;if($('vec-fill'))$('vec-fill').value=hex;applyStyleToSelected()},
 setStroke:hex=>{vstate.stroke=hex;if($('vec-stroke'))$('vec-stroke').value=hex;applyStyleToSelected()},
 refresh:renderStage
};

function init(){
 buildVectorPanel();
 document.querySelectorAll('.tabs button[data-t="vector"]').forEach(btn=>{
  btn.addEventListener('click',()=>{buildVectorPanel();setTimeout(renderStage,30)});
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();
