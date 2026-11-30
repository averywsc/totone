// Totone Right-Click Canvas Layer Context Menu (v8.7.0)
// Right-click any active layer on the main canvas for instant layer actions.
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const cv=$('c');
 if(!cv)return;

 const menu=document.createElement('div');
 menu.id='canvas-ctx-menu';
 menu.hidden=true;
 menu.setAttribute('role','menu');
 menu.innerHTML=`
  <button type="button" data-ca="dup"><span>Duplicate Layer</span><small>Ctrl+J</small></button>
  <button type="button" data-ca="flip"><span>Flip Horizontal</span></button>
  <button type="button" data-ca="center"><span>Center on Canvas</span></button>
  <button type="button" data-ca="setbg"><span>Set as Document Background</span></button>
  <button type="button" data-ca="phys"><span>Exact Print Size (cm / in)</span></button>
  <button type="button" data-ca="front"><span>Bring to Front</span></button>
  <button type="button" data-ca="back"><span>Send to Back</span></button>
  <button type="button" data-ca="lock"><span id="ctx-lock-lbl">Lock Layer</span></button>
  <button type="button" data-ca="copy"><span>Copy Layer PNG</span></button>
  <button type="button" data-ca="del" class="danger"><span>Delete Layer</span><small>Del</small></button>
 `;
 document.body.appendChild(menu);

 function closeMenu(){menu.hidden=true}

 cv.addEventListener('contextmenu',e=>{
  if(typeof active==='undefined'||!active)return;
  e.preventDefault();
  if($('ctx-lock-lbl'))$('ctx-lock-lbl').textContent=active.lk?'Unlock Layer':'Lock Layer';
  menu.hidden=false;
  const mw=menu.offsetWidth||196,mh=menu.offsetHeight||250;
  const x=Math.min(window.innerWidth-mw-8,Math.max(8,e.clientX));
  const y=Math.min(window.innerHeight-mh-8,Math.max(8,e.clientY));
  menu.style.left=x+'px';menu.style.top=y+'px';
 });

 window.addEventListener('pointerdown',e=>{
  if(!menu.hidden&&!menu.contains(e.target))closeMenu();
 },true);
 window.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});

 menu.addEventListener('click',e=>{
  const btn=e.target.closest('[data-ca]');
  if(!btn||typeof active==='undefined'||!active){closeMenu();return}
  const act=btn.dataset.ca;
  closeMenu();
  if(act==='dup')document.querySelector('#layer-float-bar [data-fl="dup"]')?.click();
  else if(act==='flip')$('lflip')?.click();
  else if(act==='center')$('lcen')?.click();
  else if(act==='setbg')window._totoneSetLayerAsBg?.();
  else if(act==='phys')window._totoneOpenPrintStudio?.();
  else if(act==='lock')document.querySelector('#layer-float-bar [data-fl="lock"]')?.click();
  else if(act==='del')document.querySelector('#layer-float-bar [data-fl="del"]')?.click();
  else if(act==='front'&&Array.isArray(layers)){
   const idx=layers.indexOf(active);
   if(idx>=0&&idx<layers.length-1){
    if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
    layers.splice(idx,1);layers.push(active);
    if(typeof refreshLayers==='function')refreshLayers();
    if(typeof draw==='function')draw();
   }
  }else if(act==='back'&&Array.isArray(layers)){
   const idx=layers.indexOf(active);
   if(idx>0){
    if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
    layers.splice(idx,1);layers.unshift(active);
    if(typeof refreshLayers==='function')refreshLayers();
    if(typeof draw==='function')draw();
   }
  }else if(act==='copy'&&active.cv){
   active.cv.toBlob(async blob=>{
    if(!blob)return;
    try{
     await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
     if(typeof showToast==='function')showToast('Copied layer PNG to clipboard',1400);
    }catch{
     if(typeof showToast==='function')showToast('Clipboard PNG copy blocked by browser',1600);
    }
   },'image/png');
  }
 });
})();
