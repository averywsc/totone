// Totone v9.3.2 Extra Actions for the Single Built-In Canvas Right-Click Menu (#canvas-menu)
// (No duplicate menu — merges cleanly into #canvas-menu!)
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const menu=$('canvas-menu');
 if(!menu)return;

 menu.addEventListener('click',e=>{
  const btn=e.target.closest('[data-cm]');
  if(!btn)return;
  const act=btn.dataset.cm;
  if(act==='setbg'){
   e.stopImmediatePropagation();
   menu.hidden=true;
   window._totoneSetLayerAsBg?.();
  }else if(act==='phys'){
   e.stopImmediatePropagation();
   menu.hidden=true;
   window._totoneOpenPrintStudio?.();
  }
 },true);
})();
