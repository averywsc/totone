/* Totone PWA Offline Service Worker (Network-First so updates apply immediately, offline cache fallback) */
const CACHE='totone-app-v17.7';
const CORE=[
 './','./index.html','./download/','./download/index.html','./download/download.css?v=11','./download/demo-reel.js?v=12','./download/icon.ico','./download/media/singapore-1.jpg?v=2','./download/media/singapore-2.jpg?v=2','./download/media/bali-1.jpg?v=2','./download/media/bali-2.jpg?v=2','./manifest.json','./icon.svg?v=3','./icon-512.png?v=3','./icon-192.png?v=3','./og-preview.png',
 './css/core.css?v=5','./css/studio.css?v=4','./css/studio-pro-ui.css?v=55','./css/studio-v2.css?v=29','./css/seo-landing.css',
 './js/seo-landing.js',
 './js/core.js?v=161','./js/studio-canva.js?v=98','./js/studio-ps.js?v=130','./js/studio-ux.js?v=122',
 './js/studio-lightroom.js','./js/studio-ai.js?v=933','./js/studio-pro.js',
 './js/studio-settings.js?v=156','./js/studio-magic.js?v=97','./js/studio-power.js',
 './js/studio-overlays.js?v=166','./js/studio-lab10.js','./js/studio-polish.js?v=124',
 './js/studio-cutout-pro.js?v=121','./js/studio-sessions.js?v=86','./js/studio-pages.js?v=88',
 './js/studio-ultimate.js?v=100','./js/studio-nextgen.js?v=941','./js/studio-wave6.js',
 './js/studio-wave7.js','./js/studio-crop-pro.js','./js/studio-polaroid.js?v=160','./js/studio-stickers.js','./js/studio-creative.js','./js/studio-fontmaker.js','./js/studio-masking.js?v=97','./js/studio-hf-open.js?v=932','./js/studio-toolkit.js?v=932','./js/studio-moodboard.js?v=91','./js/studio-rulers.js?v=98','./js/studio-gradmap-pro.js?v=94','./js/studio-contextmenu.js?v=932','./js/studio-media-batch.js?v=97','./js/studio-v9.js?v=97','./js/studio-printsize.js?v=121','./js/studio-mosaic.js?v=103','./js/studio-workspace.js?v=120','./js/studio-ascii.js?v=169','./js/studio-modes.js?v=171','./js/studio-hf-gen.js?v=130','./js/studio-atelier.js?v=161','./js/studio-raw.js?v=163','./js/studio-astro.js?v=3','./js/studio-products.js?v=7','./js/studio-relight.js?v=4','./js/studio-vector.js?v=2','./js/studio-typelab.js?v=2','./js/studio-brandkit.js?v=3','./js/studio-retouch.js?v=2','./js/studio-scopes.js?v=3','./js/studio-batch.js?v=2','./js/studio-app.js?v=164','./js/studio-v2.js?v=171','./js/studio-extend.js',
 './assets/mockups/tshirt.jpg','./assets/mockups/tshirt-mask.png','./assets/mockups/hoodie.jpg','./assets/mockups/hoodie-mask.png',
 './assets/mockups/mug.jpg','./assets/mockups/mug-mask.png','./assets/mockups/poster.jpg','./assets/mockups/tote.jpg','./assets/mockups/tote-mask.png',
 './assets/mockups/phone.jpg','./assets/mockups/phone-mask.png','./assets/mockups/cap.jpg','./assets/mockups/cap-mask.png','./assets/mockups/sticker-bg.jpg'
];

self.addEventListener('install',e=>{
 e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE).catch(()=>{})).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
 e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=new URL(e.request.url);
 if(url.origin!==self.location.origin)return;
 e.respondWith(
  fetch(e.request).then(res=>{
   if(res&&res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}
   return res;
  }).catch(()=>caches.match(e.request))
 );
});
