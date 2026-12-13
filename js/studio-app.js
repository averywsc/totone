/* Totone v16.0.0 - Installable PWA App Controller, OS RAW File Handler & Electron Desktop Bridge */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const notify=(m,ms=1800)=>{if(typeof showToast==='function')showToast(m,ms)};

let deferredPrompt=null;
const isStandalone=()=>window.matchMedia('(display-mode: standalone)').matches||window.matchMedia('(display-mode: window-controls-overlay)').matches||navigator.standalone===true;
const isDesktop=()=>!!window.totoneDesktop?.isDesktop;

function syncAppBadges(){
 document.body.classList.toggle('is-pwa-standalone',isStandalone());
 document.body.classList.toggle('is-desktop-app',isDesktop());
 const installBtn=$('v2-home-install-btn');
 if(installBtn){
  if(isDesktop()){
   installBtn.hidden=true;
  }else if(isStandalone()){
   installBtn.hidden=true;
  }else{
   installBtn.hidden=false;
   installBtn.querySelector('span').textContent=deferredPrompt?'Install Totone App':'Get Desktop / App';
  }
 }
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

// 1. OS File Association Launch Queue (PWA file_handlers: double-click .dng/.cr2/.arw/.nef/.jpg in OS!)
if('launchQueue' in window&&typeof window.launchQueue.setConsumer==='function'){
 window.launchQueue.setConsumer(async launchParams=>{
  if(!launchParams?.files?.length)return;
  try{
   const handle=launchParams.files[0];
   const file=await handle.getFile();
   if(file&&typeof load==='function'){
    await load(file);
   }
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
   if(typeof load==='function')await load(f);
  });
 }
 if(typeof api.onMenuAction==='function'){
  api.onMenuAction(action=>{
   if(action==='open')$('file')?.click();
   else if(action==='open-raw'){
    window._totoneSetStudioMode?.('photo');
    $('file')?.click();
   }else if(action==='sample-raw'){
    window._totoneSetStudioMode?.('photo');
    window._totoneLoadSampleRaw?.();
   }else if(action==='mode-photo')window._totoneSetStudioMode?.('photo');
   else if(action==='mode-all')window._totoneSetStudioMode?.('all');
   else if(action==='polaroid')window.openPolaroidMode?.();
   else if(action==='export')$('export')?.click();
   else if(action==='settings')window.openTotoneSettings?.('theme');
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
