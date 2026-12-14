/* Totone v16.0.0 - Installable PWA App Controller, OS RAW File Handler & Electron Desktop Bridge */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const notify=(m,ms=1800)=>{if(typeof showToast==='function')showToast(m,ms)};

let deferredPrompt=null;
const isStandalone=()=>window.matchMedia('(display-mode: standalone)').matches||window.matchMedia('(display-mode: window-controls-overlay)').matches||navigator.standalone===true;
const isDesktop=()=>!!window.totoneDesktop?.isDesktop;

function syncAppBadges(){
 const inApp=isDesktop()||isStandalone();
 document.body.classList.toggle('is-pwa-standalone',isStandalone());
 document.body.classList.toggle('is-desktop-app',isDesktop());
 const installBtn=$('v2-home-install-btn');
 if(installBtn){
  installBtn.hidden=inApp;
  if(!inApp){
   const sp=installBtn.querySelector('span');
   if(sp)sp.textContent=deferredPrompt?'Install Totone App':'Get Desktop / App';
  }
 }
 const fmInstall=document.querySelector('#v2-file-menu [data-v2f="install"]');
 if(fmInstall)fmInstall.hidden=inApp;
}

async function triggerAppInstall(){
 if(deferredPrompt){
  deferredPrompt.prompt();
  try{
   const res=await deferredPrompt.userChoice;
   if(res?.outcome==='accepted')notify('Installing Totone Studio App…',2000);
  }catch{}
  deferredPrompt=null;
  syncAppBadges();
  return;
 }
 // Show clean native install guide dialog if browser didn't fire beforeinstallprompt (e.g. Safari or already installed)
 const dlg=$('app-install-dialog');
 if(dlg&&!dlg.open)dlg.showModal();
 else notify('Use your browser menu → "Install Totone Studio" or run desktop/Launch-Totone-App.bat',2800);
}

window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault();
 deferredPrompt=e;
 syncAppBadges();
});
window.addEventListener('appinstalled',()=>{
 deferredPrompt=null;
 syncAppBadges();
 notify('Totone Studio installed as an App!',2000);
});

// 1. OS File Association Launch Queue (PWA file_handlers: double-click .dng/.cr2/.psd/.cube/.jpg in OS!)
if('launchQueue' in window&&typeof window.launchQueue.setConsumer==='function'){
 window.launchQueue.setConsumer(async launchParams=>{
  if(!launchParams?.files?.length)return;
  try{
   const handle=launchParams.files[0];
   const file=await handle.getFile();
   if(!file)return;
   if(/\.cube$/i.test(file.name)&&window._totoneScopes?.importCubeText){
    const txt=await file.text();
    window._totoneScopes.importCubeText(txt,file.name.replace(/\.cube$/i,''));
    document.querySelector('.tabs button[data-t="scopes"]')?.click();
    return;
   }
   if(typeof load==='function')await load(file);
  }catch(err){console.error('LaunchQueue open error:',err)}
 });
}

// 2. Electron Desktop Native Bridge (receive OS double-clicked files + native menu actions)
function wireDesktopBridge(){
 const api=window.totoneDesktop;
 if(!api)return;
 syncAppBadges();
 if(typeof api.onOpenFile==='function'){
  api.onOpenFile(async payload=>{
   if(!payload||!payload.bytes)return;
   const u8=payload.bytes instanceof Uint8Array?payload.bytes:new Uint8Array(payload.bytes);
   const f=new File([u8],payload.name||'photo.dng',{type:payload.mime||'application/octet-stream'});
   if(/\.cube$/i.test(f.name)&&window._totoneScopes?.importCubeText){
    const txt=await f.text();
    window._totoneScopes.importCubeText(txt,f.name.replace(/\.cube$/i,''));
    document.querySelector('.tabs button[data-t="scopes"]')?.click();
    return;
   }
   if(typeof load==='function')await load(f);
  });
 }
 if(typeof api.onMenuAction==='function'){
  const openTab=(t)=>{
   document.body.classList.remove('v2-panel-closed');
   const btn=document.querySelector(`.tabs button[data-t="${t}"]`);
   if(btn){
    const cat=btn.dataset.cat;
    if(cat)document.querySelector(`#cat-tabs button[data-cat="${cat}"]`)?.click();
    btn.click();
   }
  };
  api.onMenuAction(action=>{
   if(!action)return;
   if(action==='new-project')window._totoneStartNewProject?.();
   else if(action==='home')window._totoneOpenHome?.();
   else if(action==='open')$('file')?.click();
   else if(action==='open-raw'){window._totoneSetStudioMode?.('photo');$('file')?.click()}
   else if(action==='sample-raw'){window._totoneSetStudioMode?.('photo');window._totoneLoadSampleRaw?.()}
   else if(action==='new-canvas')$('new-canvas-open')?.click();
   else if(action==='sessions')$('sessions-open')?.click();
   else if(action==='project')$('project-menu')?.click();
   else if(action==='export')$('export')?.click();
   else if(action==='undo')$('undo')?.click();
   else if(action==='redo')$('redo')?.click();
   else if(action==='reset-orig')window._totoneTrueReset?.();
   else if(action==='sel-all')$('sall')?.click();
   else if(action==='sel-inv')$('inv')?.click();
   else if(action==='sel-clr')$('clr')?.click();
   else if(action==='cmd')$('cmd-open')?.click();
   else if(action==='auto-tone'){openTab('grade');$('lr-auto')?.click()}
   else if(action==='toggle-bw'){openTab('grade');$('lr-bw')?.click()}
   else if(action==='toggle-hdr'){openTab('grade');$('lr-hdr')?.click()}
   else if(action==='popout-presets'){openTab('tone');$('popout-presets-btn')?.click()}
   else if(action==='cmp')$('hud-cmp')?.click();
   else if(action==='split-cmp')$('hud-split')?.click();
   else if(action==='polaroid')window.openPolaroidMode?.();
   else if(action.startsWith('pol-recipe:')){
    const rid=action.slice(11);
    window.openPolaroidMode?.();
    setTimeout(()=>document.querySelector(`#pol-recipes-grid [data-pr="${rid}"]`)?.click(),80);
   }else if(action==='fisheye'){
    openTab('filters');
    setTimeout(()=>{
     const det=$('psfx-fisheye-det')||document.querySelector('#p-filters details');
     if(det){det.open=true;det.scrollIntoView({behavior:'smooth',block:'start'})}
    },60);
   }else if(action==='ai-gen')window.openTotoneLocalGen?.();
   else if(action==='flatten')$('lflt')?.click();
   else if(action==='split-panels')$('split-panel-btn')?.click();
   else if(action==='zoom-in')$('hud-zin')?.click();
   else if(action==='zoom-out')$('hud-zout')?.click();
   else if(action==='zoom-fit')$('hud-zoom-val')?.click();
   else if(action==='zoom-1to1')$('hud-actual')?.click();
   else if(action==='zen')$('hud-zen')?.click();
   else if(action==='cmgrid')$('hud-cmgrid')?.click();
   else if(action==='hist'){
    const h=$('hist-hud');
    if(h){h.hidden=!h.hidden;if($('set-hist')){$('set-hist').checked=!h.hidden;$('set-hist').dispatchEvent(new Event('change',{bubbles:true}))}}
   }else if(action==='settings')window.openTotoneSettings?.('theme');
   else if(action.startsWith('mode:'))window._totoneSetStudioMode?.(action.slice(5));
   else if(action.startsWith('tab:'))openTab(action.slice(4));
  });
 }
}

// 3. URL Shortcut Parameters (?mode=photo, ?mode=film, ?mode=ascii, ?sample=raw)
function handleLaunchParams(){
 try{
  const sp=new URLSearchParams(location.search);
  const mode=sp.get('mode');
  if(mode==='photo'){
   setTimeout(()=>window._totoneSetStudioMode?.('photo'),80);
  }else if(mode==='film'){
   setTimeout(()=>{
    window._totoneSetStudioMode?.('photo');
    window.openPolaroidMode?.();
   },100);
  }else if(mode==='ascii'){
   setTimeout(()=>window._totoneSetStudioMode?.('ascii'),80);
  }
  if(sp.get('sample')==='raw'){
   setTimeout(()=>{
    window._totoneSetStudioMode?.('photo');
    window._totoneLoadSampleRaw?.();
   },180);
  }
 }catch{}
}

function initAppShell(){
 syncAppBadges();
 wireDesktopBridge();
 handleLaunchParams();
 $('app-install-close')?.addEventListener('click',()=>$('app-install-dialog')?.close());
 $('app-install-dialog')?.addEventListener('click',e=>{if(e.target===$('app-install-dialog'))$('app-install-dialog').close()});
 $('app-open-photo-mode')?.addEventListener('click',()=>{
  $('app-install-dialog')?.close();
  window._totoneSetStudioMode?.('photo');
 });
 $('app-open-sample-raw')?.addEventListener('click',()=>{
  $('app-install-dialog')?.close();
  window._totoneSetStudioMode?.('photo');
  window._totoneLoadSampleRaw?.();
 });
}

window._totoneTriggerInstall=triggerAppInstall;

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initAppShell);
else initAppShell();
})();
