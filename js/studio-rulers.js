// Totone Interactive Canvas Rulers & Drag-Out Snap Guides (v8.4.0)
// Toggle with Shift+R, Grid & Rulers menu, or Ctrl+K.
// Drag from top ruler / horizontal guide; drag from left ruler / vertical guide.
// Drag any guide to move it; double-click or drag off canvas to remove.
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const stage=$('stage');
 if(!stage)return;

 let enabled=false;
 let rulerUnit='cm'; // 'cm' | 'in' | 'px'
 const guides=[]; // {id, axis:'h'|'v', pos: number (in canvas px)}
 let nextId=1;

 // Create ruler overlay DOM once (hidden until enabled)
 const wrap=document.createElement('div');
 wrap.id='ruler-overlay';
 wrap.hidden=true;
 wrap.innerHTML=`
  <button type="button" id="ruler-corner" title="Click to switch ruler units (cm / in / px), right-click to clear guides">cm</button>
  <canvas id="ruler-top" height="20" title="Drag down to pull out a horizontal guide"></canvas>
  <canvas id="ruler-left" width="20" title="Drag right to pull out a vertical guide"></canvas>
  <div id="guide-layer"></div>
 `;
 stage.appendChild(wrap);

 const topCv=$('ruler-top'),leftCv=$('ruler-left'),guideLayer=$('guide-layer'),cornerBtn=$('ruler-corner');
 cornerBtn?.addEventListener('click',e=>{
  e.stopImmediatePropagation();
  rulerUnit=rulerUnit==='cm'?'in':rulerUnit==='in'?'px':'cm';
  cornerBtn.textContent=rulerUnit;
  drawRulers();
 });
 cornerBtn?.addEventListener('contextmenu',e=>{e.preventDefault();guides.length=0;drawRulers()});

 function getCanvasRect(){
  const cv=$('c');
  if(!cv||!cv.width||!cv.height)return null;
  const sr=stage.getBoundingClientRect();
  const cr=cv.getBoundingClientRect();
  return {
   left:cr.left-sr.left,top:cr.top-sr.top,width:cr.width,height:cr.height,
   cw:cv.width,ch:cv.height,sr
  };
 }

 function drawRulers(){
  if(!enabled)return;
  const r=getCanvasRect();
  const sw=stage.clientWidth,sh=stage.clientHeight;
  if(topCv.width!==sw)topCv.width=sw;
  if(leftCv.height!==sh)leftCv.height=sh;

  const tg=topCv.getContext('2d');
  tg.fillStyle='#16181d';tg.fillRect(0,0,sw,20);
  tg.strokeStyle='rgba(255,255,255,.26)';tg.fillStyle='#cbd5e1';tg.font='9px ui-monospace,monospace';
  const dm=typeof window._totoneGetDocMeta==='function'?window._totoneGetDocMeta():null;
  if(r){
   if(rulerUnit==='cm'||rulerUnit==='in'){
    const totalW=dm?(rulerUnit==='in'?dm.wCm/2.54:dm.wCm):21;
    const pxPerUnit=r.width/Math.max(0.1,totalW);
    const step=pxPerUnit<18?2:1;
    for(let u=0;u<=Math.ceil(totalW);u+=step){
     const x=Math.round(r.left+u*pxPerUnit)+0.5;
     if(x<20||x>sw)continue;
     tg.beginPath();tg.moveTo(x,9);tg.lineTo(x,20);tg.stroke();
     tg.fillText(String(u),x+3,9);
     const hx=Math.round(r.left+(u+step*0.5)*pxPerUnit)+0.5;
     if(hx>=20&&hx<=sw&&pxPerUnit>=18){tg.beginPath();tg.moveTo(hx,14);tg.lineTo(hx,20);tg.stroke()}
    }
   }else{
    const pxPerCv=r.width/r.cw;
    const step=pxPerCv<0.25?200:pxPerCv<0.6?100:pxPerCv<1.5?50:20;
    for(let v=0;v<=r.cw;v+=step){
     const x=Math.round(r.left+v*pxPerCv)+0.5;
     if(x<20||x>sw)continue;
     tg.beginPath();tg.moveTo(x,10);tg.lineTo(x,20);tg.stroke();
     tg.fillText(String(v),x+3,9);
    }
   }
  }

  const lg=leftCv.getContext('2d');
  lg.fillStyle='#16181d';lg.fillRect(0,0,20,sh);
  lg.strokeStyle='rgba(255,255,255,.26)';lg.fillStyle='#cbd5e1';lg.font='9px ui-monospace,monospace';
  if(r){
   if(rulerUnit==='cm'||rulerUnit==='in'){
    const totalH=dm?(rulerUnit==='in'?dm.hCm/2.54:dm.hCm):29.7;
    const pxPerUnit=r.height/Math.max(0.1,totalH);
    const step=pxPerUnit<18?2:1;
    for(let u=0;u<=Math.ceil(totalH);u+=step){
     const y=Math.round(r.top+u*pxPerUnit)+0.5;
     if(y<20||y>sh)continue;
     lg.beginPath();lg.moveTo(9,y);lg.lineTo(20,y);lg.stroke();
     lg.save();lg.translate(9,y+3);lg.rotate(-Math.PI/2);lg.fillText(String(u),0,0);lg.restore();
     const hy=Math.round(r.top+(u+step*0.5)*pxPerUnit)+0.5;
     if(hy>=20&&hy<=sh&&pxPerUnit>=18){lg.beginPath();lg.moveTo(14,hy);lg.lineTo(20,hy);lg.stroke()}
    }
   }else{
    const pxPerCv=r.height/r.ch;
    const step=pxPerCv<0.25?200:pxPerCv<0.6?100:pxPerCv<1.5?50:20;
    for(let v=0;v<=r.ch;v+=step){
     const y=Math.round(r.top+v*pxPerCv)+0.5;
     if(y<20||y>sh)continue;
     lg.beginPath();lg.moveTo(10,y);lg.lineTo(20,y);lg.stroke();
     lg.save();lg.translate(9,y+3);lg.rotate(-Math.PI/2);lg.fillText(String(v),0,0);lg.restore();
    }
   }
  }
  renderGuides(r);
 }

 function renderGuides(r){
  if(!guideLayer)return;
  guideLayer.innerHTML='';
  if(!r)return;
  guides.forEach(gd=>{
   const el=document.createElement('div');
   el.className='canvas-guide is-'+gd.axis;
   el.dataset.gid=String(gd.id);
   if(gd.axis==='h'){
    const y=r.top+(gd.pos/r.ch)*r.height;
    el.style.top=y+'px';
    el.title=`Horizontal guide: ${Math.round(gd.pos)} px (drag to move, double-click to remove)`;
   }else{
    const x=r.left+(gd.pos/r.cw)*r.width;
    el.style.left=x+'px';
    el.title=`Vertical guide: ${Math.round(gd.pos)} px (drag to move, double-click to remove)`;
   }
   el.addEventListener('dblclick',()=>{
    const idx=guides.findIndex(x=>x.id===gd.id);
    if(idx>=0){guides.splice(idx,1);drawRulers()}
   });
   el.addEventListener('pointerdown',e=>startDragGuide(e,gd));
   guideLayer.appendChild(el);
  });
 }

 function startDragGuide(e,gd){
  e.preventDefault();e.stopPropagation();
  const move=ev=>{
   const r=getCanvasRect();if(!r)return;
   if(gd.axis==='h'){
    const sy=ev.clientY-r.sr.top;
    gd.pos=((sy-r.top)/r.height)*r.ch;
   }else{
    const sx=ev.clientX-r.sr.left;
    gd.pos=((sx-r.left)/r.width)*r.cw;
   }
   drawRulers();
  };
  const up=ev=>{
   window.removeEventListener('pointermove',move);
   window.removeEventListener('pointerup',up);
   const r=getCanvasRect();
   if(r){
    const sy=ev.clientY-r.sr.top,sx=ev.clientX-r.sr.left;
    if((gd.axis==='h'&&sy<22)||(gd.axis==='v'&&sx<22)){
     const idx=guides.findIndex(x=>x.id===gd.id);
     if(idx>=0)guides.splice(idx,1);
    }
   }
   drawRulers();
  };
  window.addEventListener('pointermove',move);
  window.addEventListener('pointerup',up);
 }

 topCv.addEventListener('pointerdown',e=>{
  const r=getCanvasRect();if(!r)return;
  const gd={id:nextId++,axis:'h',pos:0};
  guides.push(gd);
  startDragGuide(e,gd);
 });
 leftCv.addEventListener('pointerdown',e=>{
  const r=getCanvasRect();if(!r)return;
  const gd={id:nextId++,axis:'v',pos:0};
  guides.push(gd);
  startDragGuide(e,gd);
 });
 $('ruler-corner')?.addEventListener('click',()=>{
  guides.length=0;drawRulers();
  if(typeof showToast==='function')showToast('Cleared all guides',1200);
 });

 function setRulers(on){
  enabled=!!on;
  wrap.hidden=!enabled;
  if(enabled){
   drawRulers();
   if(typeof showToast==='function')showToast('Rulers ON - drag from top or left ruler to pull out guides',1800);
  }
 }
 window._totoneToggleRulers=()=>setRulers(!enabled);
 window._totoneGuides=guides;

 // Gently snap active layer edges & center to any user drag-out guides on pointerup
 $('c')?.addEventListener('pointerup',e=>{
  if(!enabled||!guides.length||e.altKey)return;
  if(typeof active==='undefined'||!active||active.locked)return;
  const tol=6;
  let snapped=false;
  const lw=active.w||0,lh=active.h||0;
  for(const gd of guides){
   if(gd.axis==='v'){
    if(Math.abs(active.x-gd.pos)<=tol){active.x=Math.round(gd.pos);snapped=true}
    else if(Math.abs((active.x+lw)-gd.pos)<=tol){active.x=Math.round(gd.pos-lw);snapped=true}
    else if(Math.abs((active.x+lw/2)-gd.pos)<=tol){active.x=Math.round(gd.pos-lw/2);snapped=true}
   }else{
    if(Math.abs(active.y-gd.pos)<=tol){active.y=Math.round(gd.pos);snapped=true}
    else if(Math.abs((active.y+lh)-gd.pos)<=tol){active.y=Math.round(gd.pos-lh);snapped=true}
    else if(Math.abs((active.y+lh/2)-gd.pos)<=tol){active.y=Math.round(gd.pos-lh/2);snapped=true}
   }
  }
  if(snapped&&typeof draw==='function')draw();
 });

 // Sync with existing Grid & Rulers button + Shift+R shortcut
 $('grid-toggle')?.addEventListener('click',()=>{
  setTimeout(()=>{
   const pressed=$('grid-toggle')?.getAttribute('aria-pressed')==='true';
   setRulers(pressed);
  },20);
 });
 window.addEventListener('keydown',e=>{
  if(e.shiftKey&&!e.ctrlKey&&!e.metaKey&&e.key.toLowerCase()==='r'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')){
   if(typeof base!=='undefined'&&base){e.preventDefault();setRulers(!enabled)}
  }
 });

 // Throttled redraw on window resize or zoom changes
 let rafId=0;
 const scheduleDraw=()=>{
  if(!enabled||rafId)return;
  rafId=requestAnimationFrame(()=>{rafId=0;drawRulers()});
 };
 window.addEventListener('resize',scheduleDraw);
 $('zoom')?.addEventListener('change',scheduleDraw);
 $('hud-zin')?.addEventListener('click',()=>setTimeout(scheduleDraw,30));
 $('hud-zout')?.addEventListener('click',()=>setTimeout(scheduleDraw,30));
 $('hud-zoom-val')?.addEventListener('click',()=>setTimeout(scheduleDraw,30));
})();
