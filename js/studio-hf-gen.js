/* Totone v13.0.0 - Local In-Browser AI Image Generator (Hugging Face Transformers.js + WebGPU)
   Runs onnx-community/Janus-Pro-1B-ONNX 100% locally on your GPU via WebGPU in a dedicated Web Worker.
   Zero API keys, zero server uploads, weights cache locally in the browser after first download. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const notify=(m,ms=1500)=>{if(typeof showToast==='function')showToast(m,ms)};
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

const DEFAULT_MODEL='onnx-community/Janus-Pro-1B-ONNX';

const STYLE_MODS={
 none:'',
 photo:', natural lighting, 35mm photography, sharp focus, realistic textures',
 film:', shot on Kodak Portra 400, warm film grain, cinematic natural light, shallow depth of field',
 editorial:', high-fashion editorial studio photography, crisp softbox lighting, clean backdrop',
 anime:', detailed studio anime illustration, clean lineart, vibrant atmospheric lighting',
 oil:', textured oil painting on canvas, expressive brushwork, gallery lighting',
 y2k:', glossy Y2K liquid chrome aesthetic, futuristic reflective metallic surfaces, studio lighting',
 minimal:', clean minimalist composition, soft diffused light, balanced negative space',
 cyber:', rainy neon cyberpunk night scene, reflections on wet asphalt, cinematic teal and amber glow'
};

const STARTER_PROMPTS=[
 'A misty alpine lake at sunrise with pine trees reflected in still glass water',
 'A sleek vintage silver film camera resting on warm linen in morning window light',
 'A cozy neon-lit Tokyo ramen shop in the rain at midnight, cinematic 35mm',
 'A surreal floating glass orb reflecting a desert sunset sky',
 'Minimalist ceramic vase with dried botanicals on travertine stone, soft studio shadow',
 'A cute red fox sitting in golden autumn leaves, shallow depth of field'
];

// Dedicated Blob Web Worker running @huggingface/transformers v3.5+ with WebGPU
const WORKER_SRC=`
let hf=null,processor=null,model=null,loadedModelId='';
let aborted=false;

async function checkGpu(){
 if(!self.navigator||!self.navigator.gpu)return {webgpu:false,fp16:false};
 try{
  const adapter=await self.navigator.gpu.requestAdapter();
  if(!adapter)return {webgpu:false,fp16:false};
  return {webgpu:true,fp16:adapter.features.has('shader-f16')};
 }catch{return {webgpu:false,fp16:false}}
}

async function ensureModel(modelId,devicePref){
 if(model&&processor&&loadedModelId===modelId)return;
 self.postMessage({type:'status',phase:'import',text:'Loading Transformers.js runtime…'});
 if(!hf){
  hf=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/+esm');
  if(hf.env){
   hf.env.allowLocalModels=false;
   hf.env.useBrowserCache=true;
  }
 }
 const gpu=await checkGpu();
 const useWebGPU=devicePref!=='wasm'&&gpu.webgpu;
 const fp16=useWebGPU&&gpu.fp16;
 self.postMessage({type:'hw',webgpu:gpu.webgpu,fp16,using:useWebGPU?(fp16?'WebGPU (FP16)':'WebGPU (FP32)'):'WASM CPU'});

 const fileProgress={};
 const onProg=(info)=>{
  if(!info)return;
  if(info.status==='progress'&&info.file){
   fileProgress[info.file]={loaded:info.loaded||0,total:info.total||0,pct:info.progress||0};
   let loaded=0,total=0;
   for(const k in fileProgress){loaded+=fileProgress[k].loaded;total+=fileProgress[k].total}
   const overall=total>0?Math.min(99,Math.round((loaded/total)*100)):Math.round(info.progress||0);
   self.postMessage({
    type:'download',
    pct:overall,
    file:info.file.split('/').pop(),
    loadedMB:(loaded/1048576).toFixed(1),
    totalMB:total>0?(total/1048576).toFixed(0):''
   });
  }else if(info.status==='initiate'&&info.file){
   self.postMessage({type:'status',phase:'download',text:'Fetching '+info.file.split('/').pop()+'…'});
  }
 };

 self.postMessage({type:'status',phase:'load',text:'Downloading & initializing '+modelId+' (cached locally after first run)…'});
 processor=await hf.AutoProcessor.from_pretrained(modelId,{progress_callback:onProg});
 const dtype=useWebGPU?(fp16?{
  prepare_inputs_embeds:'q4',
  language_model:'q4f16',
  lm_head:'fp16',
  gen_head:'fp16',
  gen_img_embeds:'fp16',
  image_decode:'fp32'
 }:{
  prepare_inputs_embeds:'fp32',
  language_model:'q4',
  lm_head:'fp32',
  gen_head:'fp32',
  gen_img_embeds:'fp32',
  image_decode:'fp32'
 }):{
  prepare_inputs_embeds:'q4',
  language_model:'q4',
  lm_head:'q4',
  gen_head:'q4',
  gen_img_embeds:'q4',
  image_decode:'fp32'
 };
 const device=useWebGPU?{
  prepare_inputs_embeds:'wasm',
  language_model:'webgpu',
  lm_head:'webgpu',
  gen_head:'webgpu',
  gen_img_embeds:'webgpu',
  image_decode:'webgpu'
 }:'wasm';

 model=await hf.MultiModalityCausalLM.from_pretrained(modelId,{
  dtype,
  device,
  progress_callback:onProg
 });
 loadedModelId=modelId;
 self.postMessage({type:'ready',modelId});
}

self.onmessage=async(e)=>{
 const msg=e.data||{};
 if(msg.type==='probe'){
  const gpu=await checkGpu();
  self.postMessage({type:'hw',webgpu:gpu.webgpu,fp16:gpu.fp16,using:gpu.webgpu?(gpu.fp16?'WebGPU FP16':'WebGPU FP32'):'WASM CPU'});
  return;
 }
 if(msg.type==='abort'){aborted=true;return}
 if(msg.type==='generate'){
  aborted=false;
  try{
   await ensureModel(msg.modelId||'${DEFAULT_MODEL}',msg.devicePref||'webgpu');
   if(aborted){self.postMessage({type:'aborted'});return}
   self.postMessage({type:'status',phase:'generate',text:'Encoding prompt…'});
   const conversation=[{role:'<|User|>',content:msg.prompt}];
   const inputs=await processor(conversation,{chat_template:'text_to_image'});
   const numTokens=processor.num_image_tokens||576;
   let stepCount=0;
   const streamer=hf.BaseStreamer?class extends hf.BaseStreamer{
    put(){
     stepCount++;
     if(stepCount===1||stepCount%8===0||stepCount>=numTokens){
      self.postMessage({type:'genprog',step:Math.min(stepCount,numTokens),total:numTokens});
     }
    }
    end(){}
   }:null;

   self.postMessage({type:'status',phase:'generate',text:'Generating image locally on your GPU…'});
   const genOpts={
    ...inputs,
    min_new_tokens:numTokens,
    max_new_tokens:numTokens,
    do_sample:true,
    temperature:msg.temperature??1.0,
    guidance_scale:msg.guidance??5.0
   };
   if(streamer)genOpts.streamer=new streamer();

   const outputs=await model.generate_images(genOpts);
   if(aborted){self.postMessage({type:'aborted'});return}
   const raw=outputs?.[0];
   if(!raw)throw new Error('Model returned no image output.');
   const blob=await raw.toBlob('image/png');
   self.postMessage({type:'result',blob,width:raw.width||384,height:raw.height||384,prompt:msg.prompt});
  }catch(err){
   self.postMessage({type:'error',message:String(err?.message||err)});
  }
 }
};
`;

let worker=null,workerUrl=null,isGenerating=false,lastGenBlob=null,lastGenUrl=null;
const genHistory=[];

function getWorker(){
 if(worker)return worker;
 const blob=new Blob([WORKER_SRC],{type:'text/javascript'});
 workerUrl=URL.createObjectURL(blob);
 worker=new Worker(workerUrl,{type:'module'});
 worker.onmessage=handleWorkerMessage;
 worker.onerror=(e)=>{
  isGenerating=false;
  syncGenBusy(false);
  setGenStatus('Worker error: '+(e?.message||'Failed to start local AI worker'));
 };
 return worker;
}

function setGenStatus(text){
 const el=$('hfgen-status');if(el)el.textContent=text;
}
function setGenProg(pct,show=true){
 const wrap=$('hfgen-prog-wrap'),bar=$('hfgen-prog-bar');
 if(wrap)wrap.hidden=!show;
 if(bar)bar.style.width=Math.max(0,Math.min(100,pct))+'%';
}
function syncGenBusy(busy){
 isGenerating=busy;
 const run=$('hfgen-run'),stop=$('hfgen-stop');
 if(run)run.disabled=busy;
 if(stop)stop.hidden=!busy;
}

function handleWorkerMessage(e){
 const msg=e.data||{};
 if(msg.type==='hw'){
  const badge=$('hfgen-hw');
  if(badge){
   badge.textContent=msg.webgpu?(msg.fp16?'WebGPU FP16 Ready':'WebGPU FP32 Ready'):'No WebGPU (CPU fallback)';
   badge.classList.toggle('is-ok',!!msg.webgpu);
  }
 }else if(msg.type==='status'){
  setGenStatus(msg.text);
 }else if(msg.type==='download'){
  setGenProg(msg.pct,true);
  const mb=msg.totalMB?` (${msg.loadedMB} / ${msg.totalMB} MB)`:'';
  setGenStatus(`Downloading ${msg.file}: ${msg.pct}%${mb}`);
 }else if(msg.type==='genprog'){
  const pct=Math.round((msg.step/Math.max(1,msg.total))*100);
  setGenProg(pct,true);
  setGenStatus(`Generating locally: ${msg.step} / ${msg.total} tokens (${pct}%)`);
 }else if(msg.type==='ready'){
  setGenProg(100,false);
  setGenStatus(`Loaded ${msg.modelId} locally.`);
 }else if(msg.type==='aborted'){
  syncGenBusy(false);setGenProg(0,false);
  setGenStatus('Generation cancelled.');
 }else if(msg.type==='result'){
  syncGenBusy(false);setGenProg(100,false);
  lastGenBlob=msg.blob;
  if(lastGenUrl)URL.revokeObjectURL(lastGenUrl);
  lastGenUrl=URL.createObjectURL(msg.blob);
  const img=$('hfgen-img'),empty=$('hfgen-empty');
  if(img){img.src=lastGenUrl;img.hidden=false}
  if(empty)empty.hidden=true;
  ['hfgen-open','hfgen-layer','hfgen-dl'].forEach(id=>{const el=$(id);if(el)el.disabled=false});
  const histUrl=URL.createObjectURL(msg.blob);
  genHistory.unshift({url:histUrl,blob:msg.blob,prompt:msg.prompt});
  if(genHistory.length>12){const old=genHistory.pop();if(old?.url)URL.revokeObjectURL(old.url)}
  renderGenHistory();
  setGenStatus(`Generated ${msg.width} x ${msg.height} PNG 100% locally in your browser.`);
  notify('Generated image locally!',1400);
 }else if(msg.type==='error'){
  syncGenBusy(false);setGenProg(0,false);
  setGenStatus('Generation error: '+msg.message);
 }
}

function renderGenHistory(){
 const strip=$('hfgen-history');if(!strip)return;
 if(!genHistory.length){strip.hidden=true;return}
 strip.hidden=false;
 strip.innerHTML=genHistory.map((item,i)=>`<button type="button" class="hfgen-hcard" data-hi="${i}" title="${esc(item.prompt)}"><img src="${item.url}" alt="Generated ${i+1}"></button>`).join('');
 strip.querySelectorAll('[data-hi]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const item=genHistory[+btn.dataset.hi];if(!item)return;
   lastGenBlob=item.blob;
   const img=$('hfgen-img'),empty=$('hfgen-empty');
   if(img){img.src=item.url;img.hidden=false}
   if(empty)empty.hidden=true;
   ['hfgen-open','hfgen-layer','hfgen-dl'].forEach(id=>{const el=$(id);if(el)el.disabled=false});
  });
 });
}

function openHfGenDialog(){
 const dlg=$('hfgen-dialog');if(!dlg)return;
 if(!dlg.open)dlg.showModal();
 getWorker().postMessage({type:'probe'});
 $('hfgen-prompt')?.focus();
}
window.openTotoneLocalGen=openHfGenDialog;

function initHfGen(){
 const dlg=$('hfgen-dialog');if(!dlg)return;
 // Wire launcher buttons
 $('home-act-aigen')?.addEventListener('click',openHfGenDialog);
 $('ai-open-local-gen')?.addEventListener('click',openHfGenDialog);
 $('hfgen-close')?.addEventListener('click',()=>dlg.close());
 dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});

 // Render starter prompt chips
 const chips=$('hfgen-starters');
 if(chips){
  chips.innerHTML=STARTER_PROMPTS.map((p,i)=>`<button type="button" data-sp="${i}">${esc(p.slice(0,38))}…</button>`).join('');
  chips.addEventListener('click',e=>{
   const b=e.target.closest('[data-sp]');if(!b)return;
   const inp=$('hfgen-prompt');if(inp){inp.value=STARTER_PROMPTS[+b.dataset.sp]||'';inp.focus()}
  });
 }

 $('hfgen-run')?.addEventListener('click',()=>{
  if(isGenerating)return;
  const raw=($('hfgen-prompt')?.value||'').trim();
  if(!raw){notify('Enter a prompt to generate an image',1400);$('hfgen-prompt')?.focus();return}
  const styleKey=$('hfgen-style')?.value||'none';
  const fullPrompt=raw+(STYLE_MODS[styleKey]||'');
  const modelId=($('hfgen-model')?.value||DEFAULT_MODEL).trim()||DEFAULT_MODEL;
  const devicePref=$('hfgen-device')?.value||'webgpu';
  const guidance=parseFloat($('hfgen-cfg')?.value)||5.0;
  const temperature=parseFloat($('hfgen-temp')?.value)||1.0;
  syncGenBusy(true);
  setGenProg(2,true);
  setGenStatus('Starting local Hugging Face WebGPU pipeline…');
  getWorker().postMessage({type:'generate',prompt:fullPrompt,modelId,devicePref,guidance,temperature});
 });

 $('hfgen-stop')?.addEventListener('click',()=>{
  if(!worker||!isGenerating)return;
  worker.terminate();worker=null;
  if(workerUrl){URL.revokeObjectURL(workerUrl);workerUrl=null}
  syncGenBusy(false);setGenProg(0,false);
  setGenStatus('Stopped local generation.');
 });

 $('hfgen-prompt')?.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();$('hfgen-run')?.click()}
 });

 $('hfgen-open')?.addEventListener('click',async()=>{
  if(!lastGenBlob)return;
  const f=new File([lastGenBlob],'totone-ai-generated.png',{type:'image/png'});
  dlg.close();
  if(typeof load==='function'){await load(f);notify('Opened AI image in Totone Editor (tip: try 2x AI Upscaler)',1800)}
 });

 $('hfgen-layer')?.addEventListener('click',async()=>{
  if(!lastGenBlob)return;
  const f=new File([lastGenBlob],'totone-ai-layer.png',{type:'image/png'});
  dlg.close();
  if(!base&&typeof load==='function'){await load(f)}
  else if(typeof addLayer==='function'){await addLayer(f);notify('Added AI image as layer',1400)}
 });

 $('hfgen-dl')?.addEventListener('click',()=>{
  if(!lastGenBlob)return;
  const u=URL.createObjectURL(lastGenBlob);
  const a=document.createElement('a');a.href=u;a.download='totone-local-ai.png';a.click();
  setTimeout(()=>URL.revokeObjectURL(u),1500);
 });
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initHfGen);
else initHfGen();
})();
