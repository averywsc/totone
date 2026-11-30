// Totone v8.8.0 Media & Batch Suite:
// 1. Video Frame-by-Frame Contact Sheet & Inspector (extract frames w/ timestamp bars, step frame-by-frame, edit/export sheet)
// 2. Bulk Remove Background Studio (drop unlimited photos / batch cutout / ZIP export or Drop All Into Project as layers)
// 3. Multi-Photo Batch Preset & Look Exporter (apply current Totone look to 5-50 photos / ZIP export)
// 4. Shareable .totone-preset.json Save & Import + Retouch Brush Done (Esc) bar
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const notify=(m,ms=1600)=>{if(typeof showToast==='function')showToast(m,ms)};

 async function ensureJSZip(){
  if(window.JSZip)return window.JSZip;
  if(typeof loadExtScript==='function'){
   try{await loadExtScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js')}catch{}
  }
  return window.JSZip||null;
 }

 // Helper: add a canvas directly onto the main Totone canvas as an editable layer
 async function addCanvasToProject(cv,name,offsetIdx=0){
  if(typeof base==='undefined'||!base){
   // Create a clean blank canvas first if none is open
   const bg=document.createElement('canvas');bg.width=1920;bg.height=1080;
   const g=bg.getContext('2d');g.fillStyle='#16171b';g.fillRect(0,0,1920,1080);
   const blob=await new Promise(res=>bg.toBlob(res,'image/png'));
   if(blob&&typeof load==='function')await load(new File([blob],'cutout-project.png',{type:'image/png'}));
  }
  if(typeof layers==='undefined'||typeof W==='undefined')return;
  const ld=cv.getContext('2d').getImageData(0,0,cv.width,cv.height);
  const fitSc=Math.min((W*0.42)/Math.max(1,cv.width),(H*0.42)/Math.max(1,cv.height),1);
  const cols=4,cIdx=offsetIdx%cols,rIdx=Math.floor(offsetIdx/cols);
  const cx=Math.round(W*0.20+(cIdx/(cols-1||1))*W*0.60);
  const cy=Math.round(H*0.30+Math.min(2,rIdx)*H*0.24);
  const l={
   cv,d:ld,o:null,lk:false,sh:null,ol:null,
   x:offsetIdx===0?Math.round(W/2):cx,y:offsetIdx===0?Math.round(H/2):cy,
   s:fitSc,r:0,op:1,bm:'source-over',fl:false,vis:true,
   cl:0,ct:0,cr:0,cb:0,name:(name||'Layer').slice(0,26)
  };
  layers.push(l);active=l;
  if(typeof refreshLayers==='function')refreshLayers();
  if(typeof draw==='function')draw(true);
 }

 // ============================================================
 // 1. VIDEO FRAME-BY-FRAME CONTACT SHEET & INSPECTOR
 // ============================================================
 const vfDlg=$('video-frames-dialog');
 let vfVideo=null,vfUrl='',vfFrames=[],vfSelected=-1,vfBusy=false;

 function openVideoFrames(){
  if(!vfDlg)return;
  if(!vfDlg.open)vfDlg.showModal();
 }
 window._totoneOpenVideoFrames=openVideoFrames;

 function fmtTime(sec){
  if(!isFinite(sec))return '0.00';
  return sec.toFixed(2);
 }

 function seekVideo(vid,t){
  return new Promise(res=>{
   const done=()=>{vid.removeEventListener('seeked',done);res()};
   vid.addEventListener('seeked',done);
   vid.currentTime=Math.max(0,Math.min(vid.duration||0,t));
  });
 }

 function captureVideoFrame(vid,maxW=480){
  const vw=vid.videoWidth||1280,vh=vid.videoHeight||720;
  const sc=Math.min(1,maxW/vw);
  const cv=document.createElement('canvas');
  cv.width=Math.max(1,Math.round(vw*sc));
  cv.height=Math.max(1,Math.round(vh*sc));
  cv.getContext('2d').drawImage(vid,0,0,cv.width,cv.height);
  return cv;
 }

 function renderVfGrid(){
  const html=vfFrames.length?vfFrames.map((fr,i)=>`
   <button type="button" class="vf-cell${i===vfSelected?' on':''}" data-vfi="${i}">
    <img src="${fr.thumb}" alt="Frame at ${fmtTime(fr.t)}s" loading="lazy">
    <span class="vf-ts">${fmtTime(fr.t)}</span>
   </button>
  `).join(''):'<div class="vf-empty">Upload any MP4, WebM, or MOV video to extract a frame-by-frame contact sheet.</div>';
  ['vf-grid','vp-grid'].forEach(gid=>{
   const grid=$(gid);if(!grid)return;
   grid.innerHTML=html;
   grid.querySelectorAll('[data-vfi]').forEach(btn=>{
    btn.addEventListener('click',()=>{
     vfSelected=+btn.dataset.vfi;
     document.querySelectorAll('#vf-grid [data-vfi], #vp-grid [data-vfi]').forEach(b=>b.classList.toggle('on',+b.dataset.vfi===vfSelected));
     const fr=vfFrames[vfSelected];
     const bar=$('vf-sel-bar');
     if(bar&&fr){
      bar.hidden=false;
      if($('vf-sel-lbl'))$('vf-sel-lbl').textContent=`Selected frame #${vfSelected+1} at ${fmtTime(fr.t)}s`;
     }
     const vp=$('vp-player');
     if(vp&&fr){vp.pause();vp.currentTime=fr.t}
    });
   });
  });
 }

 async function extractVideoFrames(customMode){
  if(!vfVideo||vfBusy)return;
  vfBusy=true;
  vfFrames=[];vfSelected=-1;
  if($('vf-sel-bar'))$('vf-sel-bar').hidden=true;
  const mode=customMode||$('vf-mode')?.value||$('vp-mode')?.value||'count-36';
  const dur=vfVideo.duration||0;
  if(!dur){vfBusy=false;return}
  const times=[];
  if(mode.startsWith('count-')){
   const n=Math.max(6,Math.min(90,+mode.split('-')[1]||36));
   for(let i=0;i<n;i++)times.push((i/(Math.max(1,n-1)))*Math.max(0.01,dur-0.05));
  }else{
   const step=parseFloat(mode.split('-')[1])||1;
   for(let t=0;t<dur&&times.length<90;t+=step)times.push(t);
  }
  const setSt=msg=>{if($('vf-status'))$('vf-status').textContent=msg;if($('vp-status'))$('vp-status').textContent=msg};
  for(let i=0;i<times.length;i++){
   setSt(`Extracting frame ${i+1} of ${times.length} (${fmtTime(times[i])}s)...`);
   await seekVideo(vfVideo,times[i]);
   const cv=captureVideoFrame(vfVideo,360);
   vfFrames.push({t:times[i],thumb:cv.toDataURL('image/jpeg',0.86),w:vfVideo.videoWidth,h:vfVideo.videoHeight});
   if(i%6===5||i===times.length-1)renderVfGrid();
  }
  setSt(`Extracted ${vfFrames.length} frames (${vfVideo.videoWidth}x${vfVideo.videoHeight}, ${dur.toFixed(1)}s)`);
  vfBusy=false;
 }

 function loadVideoFile(file){
  if(!file)return;
  if(vfUrl)URL.revokeObjectURL(vfUrl);
  vfUrl=URL.createObjectURL(file);
  vfVideo=document.createElement('video');
  vfVideo.muted=true;vfVideo.playsInline=true;vfVideo.crossOrigin='anonymous';
  vfVideo.preload='auto';
  const vp=$('vp-player');
  if(vp){vp.src=vfUrl;if($('vp-workspace'))$('vp-workspace').hidden=false}
  vfVideo.onloadedmetadata=()=>{
   if($('vf-step-wrap'))$('vf-step-wrap').hidden=false;
   if($('vf-scrub')){$('vf-scrub').max=vfVideo.duration.toFixed(2);$('vf-scrub').value=0}
   extractVideoFrames();
  };
  vfVideo.src=vfUrl;
 }

 // Inline Video Tab (#p-video) wiring
 $('vp-upload-btn')?.addEventListener('click',e=>{e.stopPropagation();$('vp-file')?.click()});
 $('vp-dropzone')?.addEventListener('click',()=>$('vp-file')?.click());
 $('vp-dropzone')?.addEventListener('dragover',e=>{e.preventDefault();$('vp-dropzone')?.classList.add('drag')});
 $('vp-dropzone')?.addEventListener('dragleave',()=>$('vp-dropzone')?.classList.remove('drag'));
 $('vp-dropzone')?.addEventListener('drop',e=>{
  e.preventDefault();$('vp-dropzone')?.classList.remove('drag');
  const f=[...(e.dataTransfer?.files||[])].find(x=>x.type.startsWith('video/'));
  if(f)loadVideoFile(f);
 });
 $('vp-file')?.addEventListener('change',e=>{if(e.target.files?.[0])loadVideoFile(e.target.files[0]);e.target.value=''});
 $('vp-prev-f')?.addEventListener('click',()=>{const vp=$('vp-player');if(vp){vp.pause();vp.currentTime=Math.max(0,(vp.currentTime||0)-1/24)}});
 $('vp-next-f')?.addEventListener('click',()=>{const vp=$('vp-player');if(vp){vp.pause();vp.currentTime=Math.min(vp.duration||0,(vp.currentTime||0)+1/24)}});
 function captureInlinePlayerFrame(){
  const vp=$('vp-player');if(!vp||!vp.videoWidth)return null;
  return captureVideoFrame(vp,vp.videoWidth||1920);
 }
 $('vp-open-cur')?.addEventListener('click',async()=>{
  const cv=captureInlinePlayerFrame();if(!cv)return;
  const blob=await new Promise(res=>cv.toBlob(res,'image/png'));
  if(blob&&typeof load==='function'){
   await load(new File([blob],`frame-${fmtTime($('vp-player')?.currentTime||0)}s.png`,{type:'image/png'}));
   notify('Opened video frame in Totone Editor');
  }
 });
 $('vp-layer-cur')?.addEventListener('click',async()=>{
  const cv=captureInlinePlayerFrame();if(!cv)return;
  await addCanvasToProject(cv,`Frame ${fmtTime($('vp-player')?.currentTime||0)}s`,0);
  notify('Added video frame as layer');
 });
 $('vp-dl-cur')?.addEventListener('click',()=>{
  const cv=captureInlinePlayerFrame();if(!cv)return;
  const a=document.createElement('a');a.download=`totone-frame-${fmtTime($('vp-player')?.currentTime||0)}s.png`;a.href=cv.toDataURL('image/png');a.click();
 });
 $('vp-full-sheet')?.addEventListener('click',openVideoFrames);
 $('vp-extract-btn')?.addEventListener('click',()=>{if($('vf-mode')&&$('vp-mode'))$('vf-mode').value=$('vp-mode').value;extractVideoFrames($('vp-mode')?.value)});
 $('vp-mode')?.addEventListener('change',()=>{if($('vf-mode'))$('vf-mode').value=$('vp-mode').value;if(vfVideo)extractVideoFrames($('vp-mode').value)});
 $('vp-export-sheet')?.addEventListener('click',()=>$('vf-export-sheet')?.click());
 $('vp-to-mb')?.addEventListener('click',()=>$('vf-to-mb')?.click());

 $('vf-upload-btn')?.addEventListener('click',()=>$('vf-file')?.click());
 $('vf-file')?.addEventListener('change',e=>{if(e.target.files?.[0])loadVideoFile(e.target.files[0]);e.target.value=''});
 $('vf-extract-btn')?.addEventListener('click',extractVideoFrames);
 $('vf-mode')?.addEventListener('change',()=>{if(vfVideo)extractVideoFrames()});

 // Frame-by-frame stepper (-1f / +1f / scrub)
 async function stepToTime(t){
  if(!vfVideo||vfBusy)return;
  const clamped=Math.max(0,Math.min(vfVideo.duration||0,t));
  await seekVideo(vfVideo,clamped);
  if($('vf-scrub'))$('vf-scrub').value=clamped.toFixed(2);
  if($('vf-step-ts'))$('vf-step-ts').textContent=fmtTime(clamped)+'s';
  const cv=captureVideoFrame(vfVideo,360);
  vfFrames.push({t:clamped,thumb:cv.toDataURL('image/jpeg',0.88),w:vfVideo.videoWidth,h:vfVideo.videoHeight});
  vfSelected=vfFrames.length-1;
  renderVfGrid();
  if($('vf-sel-bar'))$('vf-sel-bar').hidden=false;
  if($('vf-sel-lbl'))$('vf-sel-lbl').textContent=`Captured frame at ${fmtTime(clamped)}s`;
 }
 $('vf-prev-f')?.addEventListener('click',()=>{if(vfVideo)stepToTime((vfVideo.currentTime||0)-1/24)});
 $('vf-next-f')?.addEventListener('click',()=>{if(vfVideo)stepToTime((vfVideo.currentTime||0)+1/24)});
 $('vf-scrub-cap')?.addEventListener('click',()=>{if(vfVideo)stepToTime(parseFloat($('vf-scrub')?.value)||0)});

 // Selected frame actions: Open full-res in Totone, Add as Layer, or Download PNG
 async function getFullResSelectedCanvas(){
  if(!vfVideo||vfSelected<0||!vfFrames[vfSelected])return null;
  await seekVideo(vfVideo,vfFrames[vfSelected].t);
  return captureVideoFrame(vfVideo,vfVideo.videoWidth||1920);
 }
 $('vf-open-frame')?.addEventListener('click',async()=>{
  const cv=await getFullResSelectedCanvas();if(!cv)return;
  const blob=await new Promise(res=>cv.toBlob(res,'image/png'));
  if(blob&&typeof load==='function'){
   await load(new File([blob],`frame-${fmtTime(vfFrames[vfSelected].t)}s.png`,{type:'image/png'}));
   vfDlg.close();
   notify('Opened video frame in Totone Editor');
  }
 });
 $('vf-layer-frame')?.addEventListener('click',async()=>{
  const cv=await getFullResSelectedCanvas();if(!cv)return;
  await addCanvasToProject(cv,`Frame ${fmtTime(vfFrames[vfSelected].t)}s`,0);
  vfDlg.close();
  notify('Added video frame as layer');
 });
 $('vf-dl-frame')?.addEventListener('click',async()=>{
  const cv=await getFullResSelectedCanvas();if(!cv)return;
  const a=document.createElement('a');
  a.download=`totone-frame-${fmtTime(vfFrames[vfSelected].t)}s.png`;
  a.href=cv.toDataURL('image/png');a.click();
 });

 // Export Full Cinema Contact Sheet (6-column grid with dark timestamp bar under every frame!)
 async function buildContactSheetCanvas(){
  if(!vfFrames.length)return null;
  const cols=6,rows=Math.ceil(vfFrames.length/cols);
  const cellW=320,aspect=(vfFrames[0].h||720)/(vfFrames[0].w||1280);
  const imgH=Math.max(80,Math.round(cellW*aspect)),barH=22,cellH=imgH+barH;
  const sheet=document.createElement('canvas');
  sheet.width=cols*cellW;sheet.height=rows*cellH;
  const g=sheet.getContext('2d');
  g.fillStyle='#08080a';g.fillRect(0,0,sheet.width,sheet.height);
  for(let i=0;i<vfFrames.length;i++){
   const fr=vfFrames[i],c=i%cols,r=Math.floor(i/cols),x=c*cellW,y=r*cellH;
   const im=await new Promise(res=>{const el=new Image();el.onload=()=>res(el);el.src=fr.thumb});
   g.drawImage(im,x,y,cellW,imgH);
   g.fillStyle='#08080a';g.fillRect(x,y+imgH,cellW,barH);
   g.fillStyle='#d8dde6';g.font='500 12px ui-monospace, Consolas, monospace';
   g.textBaseline='middle';
   g.fillText(fmtTime(fr.t),x+6,y+imgH+barH/2);
  }
  return sheet;
 }
 $('vf-export-sheet')?.addEventListener('click',async()=>{
  const sheet=await buildContactSheetCanvas();if(!sheet)return;
  const a=document.createElement('a');a.download='totone-video-contact-sheet.png';a.href=sheet.toDataURL('image/png');a.click();
  notify('Downloaded full Video Contact Sheet PNG');
 });
 $('vf-edit-sheet')?.addEventListener('click',async()=>{
  const sheet=await buildContactSheetCanvas();if(!sheet)return;
  const blob=await new Promise(res=>sheet.toBlob(res,'image/png'));
  if(blob&&typeof load==='function'){
   await load(new File([blob],'video-contact-sheet.png',{type:'image/png'}));
   vfDlg.close();notify('Opened Contact Sheet in Totone Editor');
  }
 });
 // 1-Click Send Extracted Video Frames / Mood Board Studio!
 $('vf-to-mb')?.addEventListener('click',async()=>{
  if(!vfFrames.length){notify('Upload a video and extract frames first.');return}
  const maxPick=Math.min(12,vfFrames.length);
  const step=vfFrames.length/maxPick;
  const picks=[];
  for(let i=0;i<maxPick;i++){
   const fr=vfFrames[Math.min(vfFrames.length-1,Math.floor(i*step))];
   const im=await new Promise(res=>{const el=new Image();el.onload=()=>res(el);el.src=fr.thumb});
   picks.push(im);
  }
  vfDlg.close();
  window._totoneOpenMoodBoardWithImages?.(picks,'CINEMA FRAME BOARD');
 });
 $('vf-close')?.addEventListener('click',()=>vfDlg?.close());
 vfDlg?.addEventListener('click',e=>{if(e.target===vfDlg)vfDlg.close()});
 vfDlg?.addEventListener('dragover',e=>e.preventDefault());
 vfDlg?.addEventListener('drop',e=>{
  const f=[...(e.dataTransfer?.files||[])].find(x=>x.type.startsWith('video/'));
  if(f){e.preventDefault();loadVideoFile(f)}
 });

 // ============================================================
 // 2. BULK REMOVE BACKGROUND WORKSPACE
 // ============================================================
 const brDlg=$('bulk-rmbg-dialog');
 let brItems=[]; // {name, img, cutoutCv, done}

 function openBulkRmbg(){
  if(!brDlg)return;
  if(!brDlg.open)brDlg.showModal();
 }
 window._totoneOpenBulkRmbg=openBulkRmbg;

 // Fast border flood-fill + color-distance cutout (runs locally in milliseconds per image!)
 function removeBgFast(img,mode,sens){
  const maxDim=1400,iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
  const sc=Math.min(1,maxDim/Math.max(iw,ih));
  const w=Math.max(1,Math.round(iw*sc)),h=Math.max(1,Math.round(ih*sc));
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const g=cv.getContext('2d');g.drawImage(img,0,0,w,h);
  const id=g.getImageData(0,0,w,h),d=id.data;
  const tol=12+(sens/100)*95;
  // Estimate background color from 4 corners + border midpoint samples
  const samples=[[0,0],[w-1,0],[0,h-1],[w-1,h-1],[w>>1,0],[w>>1,h-1],[0,h>>1],[w-1,h>>1]];
  let br=0,bg=0,bb=0;
  if(mode==='white'){br=250;bg=250;bb=250}
  else{
   samples.forEach(([sx,sy])=>{const i=(sy*w+sx)*4;br+=d[i];bg+=d[i+1];bb+=d[i+2]});
   br/=samples.length;bg/=samples.length;bb/=samples.length;
  }
  const distAt=idx=>{const dr=d[idx]-br,dg=d[idx+1]-bg,db=d[idx+2]-bb;return Math.sqrt(dr*dr+dg*dg+db*db)};
  if(mode==='white'){
   for(let i=0;i<d.length;i+=4){
    const dist=distAt(i);
    if(dist<tol)d[i+3]=0;
    else if(dist<tol+24)d[i+3]=Math.round(((dist-tol)/24)*d[i+3]);
   }
  }else{
   // BFS flood fill from all 4 borders so interior subject colors are protected!
   const vis=new Uint8Array(w*h),q=new Int32Array(w*h);
   let head=0,tail=0;
   const push=(x,y)=>{const p=y*w+x;if(!vis[p]){vis[p]=1;q[tail++]=p}};
   for(let x=0;x<w;x++){push(x,0);push(x,h-1)}
   for(let y=0;y<h;y++){push(0,y);push(w-1,y)}
   const bgMask=new Uint8Array(w*h);
   while(head<tail){
    const p=q[head++],i=p*4;
    if(distAt(i)<=tol){
     bgMask[p]=1;
     const x=p%w,y=(p/w)|0;
     if(x>0)push(x-1,y);if(x<w-1)push(x+1,y);
     if(y>0)push(x,y-1);if(y<h-1)push(x,y+1);
    }
   }
   for(let p=0;p<w*h;p++){
    if(bgMask[p])d[p*4+3]=0;
    else{
     // Soft 1px edge anti-alias where adjacent to removed background
     const x=p%w,y=(p/w)|0;
     const edge=(x>0&&bgMask[p-1])||(x<w-1&&bgMask[p+1])||(y>0&&bgMask[p-w])||(y<h-1&&bgMask[p+w]);
     if(edge&&distAt(p*4)<tol+32)d[p*4+3]=Math.round(d[p*4+3]*0.45);
    }
   }
  }
  g.putImageData(id,0,0);
  return cv;
 }

 function renderBrGrid(){
  const grid=$('br-grid');if(!grid)return;
  if(!brItems.length){
   grid.innerHTML='<div class="vf-empty">Drop as many photos as you want here to batch remove their backgrounds locally.</div>';
   return;
  }
  grid.innerHTML=brItems.map((it,i)=>`
   <div class="br-card">
    <div class="br-thumb"><img src="${it.done&&it.cutoutUrl?it.cutoutUrl:it.origUrl}" alt=""></div>
    <div class="br-meta">
     <strong>${it.name}</strong>
     <small>${it.done?'Cutout ready':'Pending'}</small>
    </div>
    <div class="bar" style="margin:4px 0 0">
     <button type="button" data-bra="proj" data-bri="${i}" ${it.done?'':'disabled'}>To Canvas</button>
     <button type="button" data-bra="dl" data-bri="${i}" ${it.done?'':'disabled'}>PNG</button>
    </div>
   </div>
  `).join('');
  grid.querySelectorAll('[data-bra]').forEach(btn=>{
   btn.addEventListener('click',async()=>{
    const it=brItems[+btn.dataset.bri];if(!it?.cutoutCv)return;
    if(btn.dataset.bra==='dl'){
     const a=document.createElement('a');a.download=it.name.replace(/\.[^.]+$/,'')+'-cutout.png';a.href=it.cutoutUrl;a.click();
    }else if(btn.dataset.bra==='proj'){
     await addCanvasToProject(it.cutoutCv,it.name.replace(/\.[^.]+$/,''),0);
     brDlg.close();notify('Dropped cutout onto canvas');
    }
   });
  });
 }

 function addBrFiles(fileList){
  const files=[...(fileList||[])].filter(f=>f.type.startsWith('image/'));
  if(!files.length)return;
  let loaded=0;
  files.forEach(f=>{
   const url=URL.createObjectURL(f);
   const img=new Image();
   img.onload=()=>{
    brItems.push({name:f.name,img,origUrl:url,cutoutCv:null,cutoutUrl:'',done:false});
    loaded++;if(loaded===files.length)renderBrGrid();
   };
   img.src=url;
  });
 }

 $('br-upload-btn')?.addEventListener('click',()=>$('br-file')?.click());
 $('br-file')?.addEventListener('change',e=>{addBrFiles(e.target.files);e.target.value=''});
 $('br-clear')?.addEventListener('click',()=>{
  brItems.forEach(it=>{if(it.origUrl)try{URL.revokeObjectURL(it.origUrl)}catch{}});
  brItems=[];renderBrGrid();
 });
 $('br-sens')?.addEventListener('input',e=>{const o=e.target.nextElementSibling;if(o)o.textContent=e.target.value});
 $('br-run-all')?.addEventListener('click',async()=>{
  if(!brItems.length){notify('Drop some photos first.');return}
  const mode=$('br-mode')?.value||'border';
  const sens=+$('br-sens')?.value||46;
  const stEl=$('br-status');
  for(let i=0;i<brItems.length;i++){
   if(stEl)stEl.textContent=`Removing background ${i+1} of ${brItems.length}...`;
   await new Promise(r=>setTimeout(r,12));
   const cv=removeBgFast(brItems[i].img,mode,sens);
   brItems[i].cutoutCv=cv;
   brItems[i].cutoutUrl=cv.toDataURL('image/png');
   brItems[i].done=true;
   renderBrGrid();
  }
  if(stEl)stEl.textContent=`Done! Removed backgrounds on ${brItems.length} photo(s).`;
 });
 $('br-drop-all')?.addEventListener('click',async()=>{
  const ready=brItems.filter(x=>x.done&&x.cutoutCv);
  if(!ready.length){notify('Run Remove Background on All first.');return}
  for(let i=0;i<ready.length;i++){
   await addCanvasToProject(ready[i].cutoutCv,ready[i].name.replace(/\.[^.]+$/,''),i);
  }
  brDlg.close();
  notify(`Dropped ${ready.length} cutouts into your project as separate layers`);
 });
 $('br-export-zip')?.addEventListener('click',async()=>{
  const ready=brItems.filter(x=>x.done&&x.cutoutCv);
  if(!ready.length){notify('Run Remove Background on All first.');return}
  const JSZip=await ensureJSZip();
  if(JSZip){
   const zip=new JSZip();
   for(const it of ready){
    const blob=await new Promise(res=>it.cutoutCv.toBlob(res,'image/png'));
    zip.file(it.name.replace(/\.[^.]+$/,'')+'-cutout.png',blob);
   }
   const out=await zip.generateAsync({type:'blob'});
   const u=URL.createObjectURL(out);
   const a=document.createElement('a');a.download='totone-bulk-cutouts.zip';a.href=u;a.click();
   setTimeout(()=>URL.revokeObjectURL(u),6000);
   notify(`Exported ${ready.length} transparent cutouts (.ZIP)`);
  }else{
   ready.forEach(it=>{const a=document.createElement('a');a.download=it.name.replace(/\.[^.]+$/,'')+'-cutout.png';a.href=it.cutoutUrl;a.click()});
   notify(`Downloaded ${ready.length} PNG cutouts`);
  }
 });
 $('br-close')?.addEventListener('click',()=>brDlg?.close());
 brDlg?.addEventListener('click',e=>{if(e.target===brDlg)brDlg.close()});
 brDlg?.addEventListener('dragover',e=>e.preventDefault());
 brDlg?.addEventListener('drop',e=>{e.preventDefault();addBrFiles(e.dataTransfer?.files)});

 // ============================================================
 // 3. MULTI-PHOTO BATCH PRESET & LOOK EXPORTER
 // ============================================================
 const bgDlg=$('batch-grade-dialog');
 let bgFiles=[];

 function openBatchGrade(){if(bgDlg&&!bgDlg.open)bgDlg.showModal()}
 window._totoneOpenBatchGrade=openBatchGrade;

 function buildCurrentLookCss(preset){
  if(preset==='warm')return 'sepia(22%) saturate(1.16) brightness(1.03)';
  if(preset==='bw')return 'grayscale(100%) contrast(1.12)';
  if(preset==='cool')return 'hue-rotate(-10deg) saturate(0.88) contrast(1.08)';
  if(preset==='vivid')return 'saturate(1.32) contrast(1.12)';
  if(preset==='matte')return 'contrast(0.88) brightness(1.06) saturate(0.84)';
  // "current": mirror active Totone basic sliders
  const exp=parseFloat($('lr-exp')?.value)||0;
  const con=parseFloat($('lr-con')?.value)||0;
  const sat=parseFloat($('lr-sat')?.value)||0;
  const temp=parseFloat($('lr-temp')?.value)||0;
  const br=Math.max(40,Math.min(180,Math.round(100+exp*22)));
  const co=Math.max(40,Math.min(180,Math.round(100+con*0.6)));
  const sa=Math.max(0,Math.min(200,Math.round(100+sat*0.8)));
  const sep=temp>0?Math.min(45,Math.round(temp*0.35)):0;
  return `brightness(${br}%) contrast(${co}%) saturate(${sa}%)`+(sep?` sepia(${sep}%)`:'');
 }

 $('bg-upload-btn')?.addEventListener('click',()=>$('bg-file')?.click());
 $('bg-file')?.addEventListener('change',e=>{
  bgFiles=[...(e.target.files||[])].filter(f=>f.type.startsWith('image/'));
  if($('bg-status'))$('bg-status').textContent=bgFiles.length?`${bgFiles.length} photos queued for batch export.`:'No photos selected.';
  e.target.value='';
 });
 $('bg-run-zip')?.addEventListener('click',async()=>{
  if(!bgFiles.length){notify('Select photos to batch edit first.');return}
  const preset=$('bg-preset')?.value||'current';
  const maxW=+$('bg-maxw')?.value||2048;
  const fmt=$('bg-fmt')?.value||'image/jpeg';
  const ext=fmt==='image/png'?'png':fmt==='image/webp'?'webp':'jpg';
  const filt=buildCurrentLookCss(preset);
  const stEl=$('bg-status');
  const JSZip=await ensureJSZip();
  const zip=JSZip?new JSZip():null;

  for(let i=0;i<bgFiles.length;i++){
   const f=bgFiles[i];
   if(stEl)stEl.textContent=`Grading photo ${i+1} of ${bgFiles.length}: ${f.name}...`;
   const img=await new Promise((res,rej)=>{const u=URL.createObjectURL(f),el=new Image();el.onload=()=>{URL.revokeObjectURL(u);res(el)};el.onerror=rej;el.src=u});
   const sc=maxW>0?Math.min(1,maxW/Math.max(img.width,img.height)):1;
   const cv=document.createElement('canvas');cv.width=Math.round(img.width*sc);cv.height=Math.round(img.height*sc);
   const g=cv.getContext('2d');g.filter=filt;g.drawImage(img,0,0,cv.width,cv.height);g.filter='none';
   const blob=await new Promise(res=>cv.toBlob(res,fmt,0.92));
   const outName=f.name.replace(/\.[^.]+$/,'')+`-totone.${ext}`;
   if(zip)zip.file(outName,blob);
   else{const u=URL.createObjectURL(blob);const a=document.createElement('a');a.download=outName;a.href=u;a.click();setTimeout(()=>URL.revokeObjectURL(u),6000)}
  }
  if(zip){
   const zblob=await zip.generateAsync({type:'blob'});
   const u=URL.createObjectURL(zblob);
   const a=document.createElement('a');a.download='totone-batch-graded.zip';a.href=u;a.click();
   setTimeout(()=>URL.revokeObjectURL(u),6000);
  }
  if(stEl)stEl.textContent=`Exported ${bgFiles.length} graded photos!`;
  notify(`Batch exported ${bgFiles.length} photos`);
 });
 $('bg-close')?.addEventListener('click',()=>bgDlg?.close());
 bgDlg?.addEventListener('click',e=>{if(e.target===bgDlg)bgDlg.close()});

 // ============================================================
 // 4. SHAREABLE .totone-preset.json SAVE & IMPORT + RETOUCH ESC BAR
 // ============================================================
 const PRESET_IDS=['lr-temp','lr-tint','lr-exp','lr-con','lr-hi','lr-sh','lr-wh','lr-bl','lr-tex','lr-cla','lr-deh','lr-vib','lr-sat','ab','ac','as','at','ah','ag','av','gl','str','gm-mid','gm-source','gm-curve'];
 function exportTotonePreset(){
  const sliders={};
  PRESET_IDS.forEach(id=>{const el=$(id);if(el)sliders[id]=el.value});
  const data={
   totonePresetVersion:1,
   name:($('top-proj-name')?.value||'My Look')+' Preset',
   sliders,
   gradientEnabled:!!$('gradient-enabled')?.checked,
   stops:typeof stops!=='undefined'&&Array.isArray(stops)?[...stops]:null,
   stopPos:typeof stopPos!=='undefined'&&Array.isArray(stopPos)?[...stopPos]:null
  };
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.download=(data.name.replace(/[^a-z0-9_-]+/gi,'-').toLowerCase())+'.totone-preset.json';
  a.href=URL.createObjectURL(blob);a.click();
  notify('Exported shareable .totone-preset.json');
 }
 function importTotonePreset(file){
  if(!file)return;
  const rd=new FileReader();
  rd.onload=()=>{
   try{
    const data=JSON.parse(rd.result);
    if(data.sliders){
     Object.entries(data.sliders).forEach(([id,v])=>{
      const el=$(id);
      if(el){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}
     });
    }
    if(Array.isArray(data.stops)&&typeof setStops==='function'){
     if($('gradient-enabled'))$('gradient-enabled').checked=!!data.gradientEnabled;
     setStops(data.stops,data.stopPos||data.stops.map((_,i)=>Math.round((i/(data.stops.length-1))*100)),true);
    }
    if(typeof draw==='function')draw(true);
    notify(`Imported preset "${data.name||file.name}"`);
   }catch{notify('Invalid .totone-preset.json file')}
  };
  rd.readAsText(file);
 }
 window._totoneExportPreset=exportTotonePreset;
 $('preset-export-btn')?.addEventListener('click',exportTotonePreset);
 $('preset-import-btn')?.addEventListener('click',()=>$('preset-import-file')?.click());
 $('preset-import-file')?.addEventListener('change',e=>{if(e.target.files?.[0])importTotonePreset(e.target.files[0]);e.target.value=''});

 // Retouch Brush Done (Esc) Bar sync
 const repMode=$('repair-mode');
 if(repMode){
  const syncRetouchBar=()=>{
   const bar=$('brush-exit-bar'),lbl=$('brush-exit-lbl');
   if(!bar||!lbl)return;
   if(repMode.value){
    lbl.textContent=`Retouch: ${repMode.options[repMode.selectedIndex]?.text||repMode.value}`;
    bar.hidden=false;
   }else if(!($('mask-paint')?.value)){
    bar.hidden=true;
   }
  };
  repMode.addEventListener('change',syncRetouchBar);
  $('brush-exit-btn')?.addEventListener('click',()=>{
   if(repMode.value){repMode.value='';repMode.dispatchEvent(new Event('change',{bubbles:true}))}
  });
  window.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&repMode.value){repMode.value='';repMode.dispatchEvent(new Event('change',{bubbles:true}))}
  });
 }

 // Wire any trigger buttons
 document.querySelectorAll('[data-mbatch]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const t=btn.dataset.mbatch;
   if(t==='video')openVideoFrames();
   else if(t==='bulk-rmbg')openBulkRmbg();
   else if(t==='batch-grade')openBatchGrade();
  });
 });

 // Live Hoverable Layer Blend Mode Preview Strip (#bm-hover-strip)
 const bmStrip=$('bm-hover-strip');
 if(bmStrip){
  let savedBm=null;
  const syncActiveChip=()=>{
   const curBm=(typeof active!=='undefined'&&active)?active.bm:'source-over';
   bmStrip.querySelectorAll('[data-bmv]').forEach(b=>b.classList.toggle('on',b.dataset.bmv===curBm));
  };
  bmStrip.addEventListener('pointerover',e=>{
   const btn=e.target.closest('[data-bmv]');
   if(!btn||typeof active==='undefined'||!active||active.lk)return;
   if(savedBm===null)savedBm=active.bm;
   if(active.bm!==btn.dataset.bmv){active.bm=btn.dataset.bmv;if(typeof draw==='function')draw()}
  });
  bmStrip.addEventListener('pointerleave',()=>{
   if(savedBm!==null&&typeof active!=='undefined'&&active&&!active.lk){
    active.bm=savedBm;if(typeof draw==='function')draw();
   }
   savedBm=null;
  });
  bmStrip.addEventListener('click',e=>{
   const btn=e.target.closest('[data-bmv]');
   if(!btn||typeof active==='undefined'||!active||active.lk)return;
   if(savedBm!==null)active.bm=savedBm;
   savedBm=null;
   if(typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('p'));
   active.bm=btn.dataset.bmv;
   if($('bm'))$('bm').value=active.bm;
   if(typeof refreshLayers==='function')refreshLayers();
   if(typeof draw==='function')draw();
   syncActiveChip();
  });
  $('bm')?.addEventListener('change',syncActiveChip);
 }

 // URL ?tool= auto-launch for standalone SEO pages (/bulk-remove-bg/, /video-frame-extractor/)
 const urlTool=new URLSearchParams(location.search).get('tool');
 if(urlTool==='bulk-rmbg')setTimeout(openBulkRmbg,160);
 else if(urlTool==='video-frames')setTimeout(openVideoFrames,160);
 else if(urlTool==='moodboard')setTimeout(()=>window._totoneOpenMoodBoard?.('editorial-wide'),160);
})();
