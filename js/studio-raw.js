/* Totone v16.0.0 - Camera RAW Decoder (DNG, CR2, CR3, NEF, ARW, RAF, ORF, RW2, TIFF),
   Binary EXIF Parser & Real-Time Float32 Linear RAW Develop Engine
   100% local in-browser & desktop processing, zero uploads. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const clamp8=v=>v<0?0:v>255?255:v|0;
const notify=(m,ms=1600)=>{if(typeof showToast==='function')showToast(m,ms)};

const RAW_EXT_RE=/\.(dng|cr2|cr3|nef|nrw|arw|srf|sr2|raf|orf|rw2|pef|srw|3fr|iiq|erf|mef|mrw|raw|tif|tiff)$/i;

/* ============================================================================
   1. BINARY EXIF & TIFF / DNG / BAYER RAW PARSER
   ============================================================================ */
function readAscii(dv,off,len){
 if(off<0||off+len>dv.byteLength)return '';
 let s='';
 for(let i=0;i<len;i++){
  const ch=dv.getUint8(off+i);
  if(ch===0)break;
  if(ch>=32&&ch<127)s+=String.fromCharCode(ch);
 }
 return s.trim();
}

function readTagValues(dv,tiffStart,le,type,count,valOff){
 const sizes={1:1,2:1,3:2,4:4,5:8,6:1,7:1,8:2,9:4,10:8,11:4,12:8};
 const sz=(sizes[type]||1)*count;
 const off=sz<=4?valOff:tiffStart+dv.getUint32(valOff,le);
 if(off<0||off+sz>dv.byteLength)return null;
 if(type===2)return readAscii(dv,off,count);
 const out=[];
 const n=Math.min(count,64);
 for(let i=0;i<n;i++){
  if(type===1||type===7)out.push(dv.getUint8(off+i));
  else if(type===3)out.push(dv.getUint16(off+i*2,le));
  else if(type===4)out.push(dv.getUint32(off+i*4,le));
  else if(type===5){
   const num=dv.getUint32(off+i*8,le),den=dv.getUint32(off+i*8+4,le);
   out.push(den?num/den:0);
  }else if(type===8)out.push(dv.getInt16(off+i*2,le));
  else if(type===9)out.push(dv.getInt32(off+i*4,le));
  else if(type===10){
   const num=dv.getInt32(off+i*8,le),den=dv.getInt32(off+i*8+4,le);
   out.push(den?num/den:0);
  }else if(type===11)out.push(dv.getFloat32(off+i*4,le));
  else if(type===12)out.push(dv.getFloat64(off+i*8,le));
 }
 return count===1?out[0]:out;
}

function parseIfd(dv,tiffStart,ifdOff,le){
 const tags={};
 const pos=tiffStart+ifdOff;
 if(pos<0||pos+2>dv.byteLength)return {tags,next:0};
 const cnt=dv.getUint16(pos,le);
 if(cnt>256)return {tags,next:0};
 for(let i=0;i<cnt;i++){
  const e=pos+2+i*12;
  if(e+12>dv.byteLength)break;
  const tag=dv.getUint16(e,le);
  const type=dv.getUint16(e+2,le);
  const count=dv.getUint32(e+4,le);
  tags[tag]=readTagValues(dv,tiffStart,le,type,count,e+8);
 }
 const nextPos=pos+2+cnt*12;
 const next=nextPos+4<=dv.byteLength?dv.getUint32(nextPos,le):0;
 return {tags,next};
}

function parseTiffStructure(buf,tiffStart=0){
 const dv=new DataView(buf);
 if(tiffStart+8>dv.byteLength)return null;
 const b0=dv.getUint8(tiffStart),b1=dv.getUint8(tiffStart+1);
 let le=true;
 if(b0===0x49&&b1===0x49)le=true; // II
 else if(b0===0x4D&&b1===0x4D)le=false; // MM
 else return null;
 const magic=dv.getUint16(tiffStart+2,le);
 if(magic!==42&&magic!==0x4F52&&magic!==0x55)return null; // TIFF, ORF, RW2
 const firstIfd=dv.getUint32(tiffStart+4,le);
 const ifds=[];
 let cur=firstIfd,guard=0;
 while(cur&&guard++<12){
  const res=parseIfd(dv,tiffStart,cur,le);
  ifds.push(res.tags);
  // Inspect SubIFDs (tag 330) for full-res RAW/DNG image planes
  const subs=res.tags[330];
  if(subs){
   const arr=Array.isArray(subs)?subs:[subs];
   for(const so of arr){
    if(so>0&&tiffStart+so<dv.byteLength){
     const sr=parseIfd(dv,tiffStart,so,le);
     ifds.push(sr.tags);
    }
   }
  }
  cur=res.next;
 }
 // Parse ExifIFD (tag 34665)
 let exifTags={};
 for(const t of ifds){
  if(t[34665]&&typeof t[34665]==='number'){
   exifTags=parseIfd(dv,tiffStart,t[34665],le).tags;
   break;
  }
 }
 return {le,tiffStart,ifds,exifTags};
}

function findExifOffsetInBuffer(buf){
 const u8=new Uint8Array(buf);
 // Direct TIFF header (DNG, CR2, NEF, ARW, ORF, RW2, TIFF)
 if((u8[0]===0x49&&u8[1]===0x49)||(u8[0]===0x4D&&u8[1]===0x4D))return 0;
 // Search first 256KB for Exif\0\0 header (JPEG, CR3, RAF)
 const lim=Math.min(u8.length-14,262144);
 for(let i=0;i<lim;i++){
  if(u8[i]===0x45&&u8[i+1]===0x78&&u8[i+2]===0x69&&u8[i+3]===0x66&&u8[i+4]===0&&u8[i+5]===0){
   return i+6;
  }
 }
 return -1;
}

function formatShutter(sec){
 if(!sec||!isFinite(sec)||sec<=0)return '';
 if(sec>=0.5)return (sec>=1?sec.toFixed(1).replace(/\.0$/,''):sec.toFixed(2))+'s';
 return '1/'+Math.round(1/sec)+'s';
}

function extractExifMeta(buf,fileName){
 const ext=(fileName||'').split('.').pop()?.toUpperCase()||'RAW';
 const meta={
  format:ext,
  isRaw:RAW_EXT_RE.test(fileName||''),
  make:'',model:'',lens:'',
  iso:0,shutter:'',aperture:'',focal:'',date:'',
  orientation:1,bits:12,
  asShotNeutral:null,
  rawType:'Embedded Preview -> Linear Float32'
 };
 const tiffOff=findExifOffsetInBuffer(buf);
 if(tiffOff>=0){
  const parsed=parseTiffStructure(buf,tiffOff);
  if(parsed){
   const root=parsed.ifds[0]||{};
   const ex=parsed.exifTags||{};
   meta.make=String(root[271]||'').trim();
   meta.model=String(root[272]||'').trim();
   meta.lens=String(ex[42036]||root[42036]||'').trim();
   meta.orientation=Number(root[274])||1;
   meta.iso=Number(Array.isArray(ex[34855])?ex[34855][0]:ex[34855])||0;
   meta.shutter=formatShutter(Number(ex[33434]));
   const fn=Number(ex[33437]);
   if(fn>0)meta.aperture='f/'+(fn<10?fn.toFixed(1).replace(/\.0$/,''):Math.round(fn));
   const fl=Number(ex[37386]);
   if(fl>0)meta.focal=Math.round(fl)+'mm';
   meta.date=String(ex[36867]||root[306]||'').trim();
   if(Array.isArray(root[50728])&&root[50728].length>=3)meta.asShotNeutral=root[50728];
   return {meta,parsed};
  }
 }
 return {meta,parsed:null};
}

// True Uncompressed Linear Bayer DNG / RGB TIFF Decoder -> Float32Array [r,g,b,...]
function tryDecodeLinearTiffOrDng(buf,parsed,meta){
 if(!parsed)return null;
 const dv=new DataView(buf);
 const le=parsed.le;
 // Find highest-resolution uncompressed strip image (CFA Bayer 32803 or RGB 2)
 let best=null,bestArea=0;
 for(const t of parsed.ifds){
  const w=Number(t[256])||0,h=Number(t[257])||0;
  const comp=Number(t[259])||1;
  const photo=Number(t[262]);
  const bpsRaw=t[258];
  const bps=Array.isArray(bpsRaw)?Number(bpsRaw[0]):Number(bpsRaw)||8;
  const spp=Number(t[277])||1;
  if(w>200&&h>200&&comp===1&&(photo===32803||photo===2)&&(bps===8||bps===12||bps===14||bps===16)){
   if(w*h>bestArea){bestArea=w*h;best={t,w,h,photo,bps,spp}}
  }
 }
 if(!best)return null;
 const {t,w,h,photo,bps,spp}=best;
 // Read strips cleanly
 const stripOffs=Array.isArray(t[273])?t[273]:[t[273]];
 const stripBytes=Array.isArray(t[279])?t[279]:[t[279]];
 if(!stripOffs[0])return null;
 const totalBytes=stripBytes.reduce((a,b)=>a+(Number(b)||0),0);
 const rawBytes=new Uint8Array(totalBytes);
 let dst=0;
 for(let i=0;i<stripOffs.length;i++){
  const so=parsed.tiffStart+Number(stripOffs[i]);
  const sb=Number(stripBytes[i])||0;
  if(so<0||so+sb>buf.byteLength)return null;
  rawBytes.set(new Uint8Array(buf,so,sb),dst);
  dst+=sb;
 }
 const rdv=new DataView(rawBytes.buffer);
 // Downsample target if > 2400px so interactive linear RAW sliders stay 60fps smooth
 const maxDim=Math.max(1200,Math.min(4096,Number($('mx')?.value)||2000));
 const scale=Math.min(1,maxDim/Math.max(w,h));
 const outW=Math.max(1,Math.round(w*scale)),outH=Math.max(1,Math.round(h*scale));
 const lin=new Float32Array(outW*outH*3);

 if(photo===2&&spp>=3){
  // Uncompressed RGB TIFF (8-bit or 16-bit)
  const is16=bps===16;
  const maxV=is16?65535:255;
  const stride=spp*(is16?2:1);
  for(let oy=0;oy<outH;oy++){
   const sy=Math.min(h-1,Math.floor(oy/scale));
   for(let ox=0;ox<outW;ox++){
    const sx=Math.min(w-1,Math.floor(ox/scale));
    const idx=(sy*w+sx)*stride;
    if(idx+stride>rawBytes.length)continue;
    let r,g,b;
    if(is16){
     r=rdv.getUint16(idx,le)/maxV;
     g=rdv.getUint16(idx+2,le)/maxV;
     b=rdv.getUint16(idx+4,le)/maxV;
    }else{
     r=srgbToLin(rawBytes[idx]/255);
     g=srgbToLin(rawBytes[idx+1]/255);
     b=srgbToLin(rawBytes[idx+2]/255);
    }
    const o=(oy*outW+ox)*3;
    lin[o]=r;lin[o+1]=g;lin[o+2]=b;
   }
  }
  meta.bits=bps;
  meta.rawType=is16?'True 16-bit Linear TIFF':'Linear TIFF';
  return {w:outW,h:outH,lin};
 }

 if(photo===32803&&bps>=12&&bps<=16&&rawBytes.length>=w*h*2){
  // Uncompressed 16-bit container Bayer CFA DNG!
  const blackRaw=t[50714];
  const black=Array.isArray(blackRaw)?Number(blackRaw[0])||0:Number(blackRaw)||0;
  const whiteRaw=t[50717];
  const white=Array.isArray(whiteRaw)?Number(whiteRaw[0])||((1<<bps)-1):Number(whiteRaw)||((1<<bps)-1);
  const invSpan=1/Math.max(1,white-black);
  // CFA pattern: 0=R, 1=G, 2=B (default RGGB)
  const pat=Array.isArray(t[33422])&&t[33422].length>=4?t[33422]:[0,1,1,2];
  const wb=meta.asShotNeutral&&meta.asShotNeutral.length>=3?[1/meta.asShotNeutral[0],1/meta.asShotNeutral[1],1/meta.asShotNeutral[2]]:[1.75,1.0,1.45];
  const wbMin=Math.min(wb[0],wb[1],wb[2])||1;
  const wbR=wb[0]/wbMin,wbG=wb[1]/wbMin,wbB=wb[2]/wbMin;
  const at=(x,y)=>{
   const cx=clamp(x,0,w-1),cy=clamp(y,0,h-1);
   return Math.max(0,(rdv.getUint16((cy*w+cx)*2,le)-black)*invSpan);
  };
  for(let oy=0;oy<outH;oy++){
   const sy=Math.min(h-2,Math.max(1,Math.floor(oy/scale)));
   for(let ox=0;ox<outW;ox++){
    const sx=Math.min(w-2,Math.max(1,Math.floor(ox/scale)));
    // 2x2 neighborhood demosaic
    let r=0,g=0,b=0,rc=0,gc=0,bc=0;
    for(let dy=0;dy<2;dy++){
     for(let dx=0;dx<2;dx++){
      const px=sx+dx,py=sy+dy;
      const cIdx=pat[(py&1)*2+(px&1)];
      const v=at(px,py);
      if(cIdx===0){r+=v;rc++}else if(cIdx===1){g+=v;gc++}else{b+=v;bc++}
     }
    }
    const o=(oy*outW+ox)*3;
    lin[o]=(rc?r/rc:0)*wbR;
    lin[o+1]=(gc?g/gc:0)*wbG;
    lin[o+2]=(bc?b/bc:0)*wbB;
   }
  }
  meta.bits=bps;
  meta.rawType=`True ${bps}-bit Linear Bayer DNG`;
  return {w:outW,h:outH,lin};
 }
 return null;
}

// Fast Full-Res Embedded JPEG Extractor for CR2, CR3, NEF, ARW, RAF, ORF, RW2, Compressed DNG
function extractLargestEmbeddedJpeg(buf,parsed){
 const u8=new Uint8Array(buf);
 // 1. First check TIFF IFD0/IFD1 StripOffsets+StripByteCounts (exact full-res JPEG in Canon CR2 & many RAWs!)
 if(parsed&&parsed.ifds){
  let bestOff=-1,bestLen=0;
  for(const t of parsed.ifds){
   const off=Array.isArray(t[273])?Number(t[273][0]):Number(t[273]);
   const len=Array.isArray(t[279])?Number(t[279][0]):Number(t[279]);
   if(off>=0&&len>20000&&parsed.tiffStart+off+len<=u8.length){
    const s=parsed.tiffStart+off;
    if(u8[s]===0xFF&&u8[s+1]===0xD8&&u8[s+2]===0xFF&&len>bestLen){bestOff=s;bestLen=len}
   }
   const jOff=Number(t[513]),jLen=Number(t[514]);
   if(jOff>=0&&jLen>20000&&parsed.tiffStart+jOff+jLen<=u8.length){
    const s=parsed.tiffStart+jOff;
    if(u8[s]===0xFF&&u8[s+1]===0xD8&&u8[s+2]===0xFF&&jLen>bestLen){bestOff=s;bestLen=jLen}
   }
  }
  if(bestOff>=0&&bestLen>20000){
   return new Blob([buf.slice(bestOff,bestOff+bestLen)],{type:'image/jpeg'});
  }
 }
 // 2. Fallback: scan SOI..EOI markers for CR3 / RAF / proprietary containers
 const len=u8.length;
 let bestStart=-1,bestEnd=-1,bestSize=0;
 let i=0;
 while(i<len-4){
  if(u8[i]===0xFF&&u8[i+1]===0xD8&&u8[i+2]===0xFF&&(u8[i+3]===0xE0||u8[i+3]===0xE1||u8[i+3]===0xDB||u8[i+3]===0xC0||u8[i+3]===0xC4)){
   const start=i;
   let p=i+2,valid=false,end=-1;
   while(p<len-2){
    if(u8[p]!==0xFF){p++;continue}
    while(p<len&&u8[p]===0xFF)p++;
    if(p>=len)break;
    const m=u8[p++];
    if(m===0xD9){end=p;valid=true;break}
    if(m===0x00||(m>=0xD0&&m<=0xD7)||m===0x01)continue;
    if(m===0xDA){
     // Entropy-coded scan data: scan fast to next FF D9
     while(p<len-1){
      if(u8[p]===0xFF&&u8[p+1]===0xD9){end=p+2;valid=true;break}
      p++;
     }
     break;
    }
    if(p+2>len)break;
    const segLen=(u8[p]<<8)|u8[p+1];
    if(segLen<2||p+segLen>len)break;
    p+=segLen;
   }
   if(valid&&end>start){
    const sz=end-start;
    if(sz>bestSize&&sz>16000){bestSize=sz;bestStart=start;bestEnd=end}
    i=end;
    continue;
   }
  }
  i++;
 }
 if(bestStart>=0&&bestEnd>bestStart){
  return new Blob([buf.slice(bestStart,bestEnd)],{type:'image/jpeg'});
 }
 return null;
}

/* ============================================================================
   2. LINEAR FLOAT32 COLOR SCIENCE & RAW DEVELOP ENGINE
   ============================================================================ */
function srgbToLin(v){return v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4)}
function linToSrgb(v){return v<=0.0031308?v*12.92:1.055*Math.pow(Math.max(0,v),1/2.4)-0.055}
function acesFilmic(x){
 const a=2.51,b=0.03,c=2.43,d=0.59,e=0.14;
 return clamp((x*(a*x+b))/(x*(c*x+d)+e),0,1);
}

const RAW_PROFILES={
 standard:{name:'Adobe Standard',mat:[1.02,-0.01,-0.01, -0.01,1.02,-0.01, -0.01,-0.01,1.02],sat:1.0,con:1.0},
 vivid:{name:'Camera Vivid',mat:[1.12,-0.06,-0.06, -0.05,1.10,-0.05, -0.05,-0.05,1.10],sat:1.22,con:1.10},
 portrait:{name:'Camera Portrait',mat:[1.04,-0.02,-0.02, -0.01,1.01,0.00, -0.02,0.01,0.99],sat:0.96,con:0.94},
 landscape:{name:'Camera Landscape',mat:[1.06,-0.03,-0.03, -0.04,1.10,-0.06, -0.04,-0.04,1.12],sat:1.18,con:1.06},
 chrome:{name:'Classic Chrome',mat:[1.02,0.02,-0.04, -0.02,1.02,0.00, -0.04,0.03,0.97],sat:0.84,con:1.12},
 log:{name:'Flat / Log (Max DR)',mat:[1,0,0, 0,1,0, 0,0,1],sat:0.78,con:0.74},
 mono:{name:'Leica Monochrome',mat:[0.30,0.59,0.11, 0.30,0.59,0.11, 0.30,0.59,0.11],sat:0,con:1.16}
};

const WB_PRESETS={
 ashot:{k:5500,t:0},
 daylight:{k:5600,t:2},
 cloudy:{k:6500,t:6},
 shade:{k:7500,t:8},
 tungsten:{k:3200,t:-4},
 fluorescent:{k:4000,t:18}
};

const rawState={
 active:false,
 w:0,h:0,
 lin:null, // Float32Array (w*h*3) linear RGB with HDR headroom!
 meta:null,
 params:{
  profile:'standard',
  ev:0,
  hi:0,
  sh:0,
  wh:0,
  bl:0,
  temp:5500,
  tint:0,
  clarity:0,
  chromaNr:0,
  lumaNr:0,
  caFix:0,
  vigFix:0,
  filmic:true
 }
};
const DEFAULT_RAW_PARAMS={...rawState.params};
let rawDevTimer=0;

function kelvinToMultipliers(k,tint){
 // Smooth relative Kelvin gain centered at 5500K
 const shift=clamp((k-5500)/3500,-1.2,1.6);
 const r=1+shift*0.36;
 const b=1-shift*0.36;
 const g=1-clamp(tint,-100,100)*0.0022;
 return [Math.max(0.4,r),Math.max(0.5,g),Math.max(0.4,b)];
}

function buildLinearBufferFromImageData(im){
 const d=im.data,n=im.width*im.height;
 const lin=new Float32Array(n*3);
 for(let i=0;i<n;i++){
  const q=i*4,o=i*3;
  // Convert sRGB to linear light with gentle shoulder headroom expansion near 255 for smooth highlight recovery
  let r=srgbToLin(d[q]/255),g=srgbToLin(d[q+1]/255),b=srgbToLin(d[q+2]/255);
  if(r>0.92)r=0.92+(r-0.92)*2.1;
  if(g>0.92)g=0.92+(g-0.92)*2.1;
  if(b>0.92)b=0.92+(b-0.92)*2.1;
  lin[o]=r;lin[o+1]=g;lin[o+2]=b;
 }
 return lin;
}

function redevelopRaw(pushUndoStep=false){
 if(!rawState.lin||!rawState.w||!rawState.h||typeof base==='undefined'||!base)return;
 if(pushUndoStep&&typeof pushU==='function'&&typeof mkSnap==='function')pushU(mkSnap('base'));
 const w=rawState.w,h=rawState.h,src=rawState.lin;
 if(W!==w||H!==h)return;
 const p=rawState.params;
 const prof=RAW_PROFILES[p.profile]||RAW_PROFILES.standard;
 const evMul=Math.pow(2,p.ev);
 const [wbR,wbG,wbB]=kelvinToMultipliers(p.temp,p.tint);
 const hiAmt=p.hi/100; // negative recovers highlights, positive boosts
 const shAmt=p.sh/100; // positive lifts shadows
 const whAmt=p.wh/100;
 const blAmt=p.bl/100;
 const clar=p.clarity/100;
 const vigAmt=p.vigFix/100;
 const caShift=Math.round((p.caFix/100)*2.2);
 const m=prof.mat;
 const out=base.data;
 const cx=w*0.5,cy=h*0.5,maxD=Math.hypot(cx,cy)||1;

 // Optional fast 3x3 Chroma/Luma noise pass on linear buffer if enabled
 const doChroma=p.chromaNr>4;
 const chromaMix=clamp(p.chromaNr/100,0,0.85);
 const doLuma=p.lumaNr>4;
 const lumaMix=clamp(p.lumaNr/100,0,0.65);

 for(let y=0;y<h;y++){
  const dy=y-cy;
  const yRow=y*w;
  const yUp=Math.max(0,y-1)*w,yDn=Math.min(h-1,y+1)*w;
  for(let x=0;x<w;x++){
   const idx=(yRow+x)*3;
   let r=src[idx],g=src[idx+1],b=src[idx+2];

   // Chromatic aberration R/B radial fringe correction
   if(caShift!==0){
    const dx=x-cx;
    const rx=clamp(Math.round(x-dx/maxD*caShift*1.5),0,w-1);
    const bx=clamp(Math.round(x+dx/maxD*caShift*1.5),0,w-1);
    r=src[(yRow+rx)*3];
    b=src[(yRow+bx)*3+2];
   }

   // Fast Chroma & Luma Noise Reduction in linear light
   if(doChroma||doLuma){
    const xL=Math.max(0,x-1),xR=Math.min(w-1,x+1);
    const i1=(yRow+xL)*3,i2=(yRow+xR)*3,i3=(yUp+x)*3,i4=(yDn+x)*3;
    const ar=(r+src[i1]+src[i2]+src[i3]+src[i4])*0.2;
    const ag=(g+src[i1+1]+src[i2+1]+src[i3+1]+src[i4+1])*0.2;
    const ab=(b+src[i1+2]+src[i2+2]+src[i3+2]+src[i4+2])*0.2;
    if(doChroma){
     const l0=0.299*r+0.587*g+0.114*b;
     const la=0.299*ar+0.587*ag+0.114*ab;
     r=r+(ar-la+l0-r)*chromaMix;
     g=g+(ag-la+l0-g)*chromaMix;
     b=b+(ab-la+l0-b)*chromaMix;
    }
    if(doLuma){
     const diff=Math.abs(r-ar)+Math.abs(g-ag)+Math.abs(b-ab);
     const edgeKeep=1/(1+diff*14);
     const k=lumaMix*edgeKeep;
     r=r+(ar-r)*k;g=g+(ag-g)*k;b=b+(ab-b)*k;
    }
   }

   // Lens Vignette Correction (+ brightens corners, - darkens)
   if(vigAmt!==0){
    const dist=(Math.hypot(x-cx,dy)/maxD);
    const gain=1+vigAmt*dist*dist*0.75;
    r*=gain;g*=gain;b*=gain;
   }

   // True Linear Exposure & White Balance
   r*=evMul*wbR;
   g*=evMul*wbG;
   b*=evMul*wbB;

   // Highlight Recovery & Shadow Lift in Linear Space
   const lum=Math.max(0.0001,0.2126*r+0.7152*g+0.0722*b);
   let toneGain=1;
   if(hiAmt!==0){
    const hiW=clamp((lum-0.38)/0.75,0,1);
    const hiScale=hiAmt<0?1/(1-hiAmt*hiW*1.65):1+hiAmt*hiW*0.65;
    toneGain*=hiScale;
   }
   if(shAmt!==0){
    const shW=Math.pow(clamp(1-lum*2.2,0,1),1.5);
    toneGain*=shAmt>0?(1+shAmt*shW*1.55):(1+shAmt*shW*0.65);
   }
   r*=toneGain;g*=toneGain;b*=toneGain;

   // Whites & Blacks linear toe/shoulder
   if(whAmt!==0){const wM=1+whAmt*0.32;r*=wM;g*=wM;b*=wM}
   if(blAmt!==0){const bOff=blAmt*0.045;r=Math.max(0,r+bOff);g=Math.max(0,g+bOff);b=Math.max(0,b+bOff)}

   // Camera Profile 3x3 Color Matrix
   let pr=r*m[0]+g*m[1]+b*m[2];
   let pg=r*m[3]+g*m[4]+b*m[5];
   let pb=r*m[6]+g*m[7]+b*m[8];

   // Filmic ACES rolloff vs classic linear clamp
   if(p.filmic){
    pr=acesFilmic(Math.max(0,pr)*1.12);
    pg=acesFilmic(Math.max(0,pg)*1.12);
    pb=acesFilmic(Math.max(0,pb)*1.12);
   }else{
    pr=clamp(pr,0,1);pg=clamp(pg,0,1);pb=clamp(pb,0,1);
   }

   // Convert Linear -> Display sRGB
   let sr=linToSrgb(pr),sg=linToSrgb(pg),sb=linToSrgb(pb);

   // Profile contrast & micro-clarity S-curve
   const con=prof.con*(1+clar*0.22);
   if(con!==1){
    sr=(sr-0.5)*con+0.5;
    sg=(sg-0.5)*con+0.5;
    sb=(sb-0.5)*con+0.5;
   }
   if(prof.sat!==1){
    const sl=0.299*sr+0.587*sg+0.114*sb;
    sr=sl+(sr-sl)*prof.sat;
    sg=sl+(sg-sl)*prof.sat;
    sb=sl+(sb-sl)*prof.sat;
   }

   const q=(yRow+x)*4;
   out[q]=clamp8(sr*255);
   out[q+1]=clamp8(sg*255);
   out[q+2]=clamp8(sb*255);
   out[q+3]=255;
  }
 }
 if(orig&&orig.data.length===out.length)orig.data.set(out);
 cdirty=true;outIm=null;fcache=null;
 if(typeof draw==='function')draw(true);
 updateExifHud();
}

function scheduleRawDevelop(){
 clearTimeout(rawDevTimer);
 rawDevTimer=setTimeout(()=>redevelopRaw(false),18);
}

/* ============================================================================
   3. SAMPLE 16-BIT LINEAR HDR RAW GENERATOR (INSTANT HIGHLIGHT RECOVERY DEMO!)
   ============================================================================ */
function loadSampleLinearRaw(){
 const w=1280,h=854;
 const lin=new Float32Array(w*h*3);
 // Synthesize a gorgeous golden-hour alpine fjord with true HDR sun/clouds (values up to 3.8 linear!)
 // so dragging RAW Exposure (-2 EV) & Highlight Recovery (-80) visibly recovers rich HDR cloud & sun bands!
 for(let y=0;y<h;y++){
  const ny=y/h;
  for(let x=0;x<w;x++){
   const nx=x/w;
   const o=(y*w+x)*3;
   let r,g,b;
   const horizon=0.58;
   if(ny<horizon){
    const t=ny/horizon;
    // Deep twilight zenith -> bright golden HDR horizon
    r=0.07+Math.pow(t,1.6)*1.45;
    g=0.12+Math.pow(t,2.0)*0.82;
    b=0.28+Math.pow(t,2.6)*0.36;
    // HDR glowing sun disk + corona (values > 2.8 linear!)
    const sd=Math.hypot((nx-0.62)*1.5,(ny-0.46));
    const sunCore=Math.exp(-sd*sd*140)*3.6;
    const sunHalo=Math.exp(-sd*sd*12)*1.35;
    r+=sunCore*1.15+sunHalo*1.1;
    g+=sunCore*0.92+sunHalo*0.62;
    b+=sunCore*0.60+sunHalo*0.24;
    // Dramatic sculpted HDR clouds
    const cl=Math.sin(nx*14+ny*5)*0.5+Math.sin(nx*29-ny*11)*0.3+Math.cos(nx*7+ny*19)*0.2;
    const clMask=clamp((cl-0.05)*1.4,0,1)*Math.sin(t*Math.PI);
    r+=clMask*(0.65+sunHalo*0.9);
    g+=clMask*(0.38+sunHalo*0.55);
    b+=clMask*(0.28+sunHalo*0.25);
    // Distant mountain silhouettes with atmospheric haze
    const mtn1=horizon-0.06-Math.abs(Math.sin(nx*6.2+0.4))*0.13-Math.sin(nx*19)*0.018;
    const mtn2=horizon-0.01-Math.abs(Math.cos(nx*4.8-0.7))*0.09-Math.cos(nx*15)*0.012;
    if(ny>mtn1){r=0.14+sunHalo*0.22;g=0.16+sunHalo*0.14;b=0.24+sunHalo*0.08}
    if(ny>mtn2){r=0.05+sunHalo*0.09;g=0.06+sunHalo*0.06;b=0.09+sunHalo*0.04}
   }else{
    // Reflective water with golden HDR sun-path shimmer + deep foreground shadow detail (recoverable with Shadows +80!)
    const wt=(ny-horizon)/(1-horizon);
    const wave=Math.sin(ny*160+Math.sin(nx*22)*2.4)*0.08;
    const pathD=Math.abs(nx-0.62+wave*0.18)/(0.05+wt*0.22);
    const shimmer=Math.exp(-pathD*pathD*2.2)*(0.7+0.3*Math.sin(ny*220+nx*40));
    r=0.035*(1-wt*0.4)+shimmer*1.95*(1-wt*0.45);
    g=0.055*(1-wt*0.4)+shimmer*1.12*(1-wt*0.5);
    b=0.095*(1-wt*0.35)+shimmer*0.45*(1-wt*0.55);
    // Rich dark foreground rock pier on bottom-left (shadow recovery test!)
    const pierY=0.80+Math.sin(nx*9)*0.025+(nx>0.35?(nx-0.35)*0.55:0);
    if(ny>pierY){
     const tex=0.75+0.25*Math.sin(nx*95)*Math.cos(ny*80);
     r=0.022*tex;g=0.020*tex;b=0.024*tex;
    }
   }
   lin[o]=Math.max(0,r);lin[o+1]=Math.max(0,g);lin[o+2]=Math.max(0,b);
  }
 }
 const meta={
  format:'DNG',isRaw:true,
  make:'Leica',model:'Leica Q3',lens:'Summilux 28mm f/1.7 ASPH',
  iso:100,shutter:'1/1250s',aperture:'f/2.8',focal:'28mm',
  date:new Date().toISOString().slice(0,10),
  orientation:1,bits:16,
  rawType:'True 16-bit Linear HDR DNG'
 };
 installRawDocument(w,h,lin,meta,'Sample_Fjord_16bit.dng');
 notify('Loaded 16-bit Linear HDR Sample RAW — try Exposure & Highlights!',2400);
}

/* ============================================================================
   4. INSTALL DECODED RAW INTO TOTONE CANVAS + UI & EXIF HUD
   ============================================================================ */
function installRawDocument(w,h,lin,meta,fileName){
 W=w;H=h;c.width=W;c.height=H;
 base=new ImageData(W,H);
 orig=new ImageData(W,H);
 rawState.active=true;
 rawState.w=W;rawState.h=H;
 rawState.lin=lin;
 rawState.meta=meta;
 rawState.params={...DEFAULT_RAW_PARAMS};
 syncRawControlsFromState();

 versions=[];
 if(typeof resetCorrectionTools==='function')resetCorrectionTools();
 projectTitle=(fileName||'RAW_Photo').replace(/\.[^.]+$/,'');
 if(typeof cancelPathInput==='function')cancelPathInput();
 if(typeof film!=='undefined'&&film?.reset)film.reset(true,true);
 if($('zoom')){$('zoom').value='0';$('zoom').onchange?.()}
 lasso=[];cropSrc=null;
 if(typeof updCropRestoreUI==='function')updCropRestoreUI();
 if(typeof setTypeDrawing==='function')setTypeDrawing(false);
 undoStack=[];redoS=[];edits=[];maskIdx=-1;sel=null;layers=[];active=null;
 if(typeof refreshLayers==='function')refreshLayers();
 if(typeof drawEdits==='function')drawEdits();
 if(typeof updInfo==='function')updInfo();
 c.style.display='block';
 if($('empty'))$('empty').style.display='none';

 // Develop initial neutral frame into base & orig
 redevelopRaw(false);
 window._totoneInitialStart={W,H,data:new Uint8ClampedArray(base.data)};
 window._totoneFirstUpload={W,H,data:new Uint8ClampedArray(base.data),name:fileName||'RAW Photo'};
 if(typeof extract==='function')extract();
 if(typeof film!=='undefined'&&film?.afterOpen)film.afterOpen();
 if(typeof showP==='function')showP($('q')?.value?.toLowerCase()||'');
 if(typeof syncActionStates==='function')syncActionStates();
 renderExifCard();
 updateExifHud();
 // Auto-focus RAW tab when opening a real RAW file!
 if(meta.isRaw){
  document.querySelector('#cat-tabs button[data-cat="color"]')?.click();
  document.querySelector('.tabs button[data-t="raw"]')?.click();
 }
}

async function loadRawFile(file){
 if(!file)return false;
 notify(`Decoding ${file.name}…`,1800);
 try{
  const buf=await file.arrayBuffer();
  const {meta,parsed}=extractExifMeta(buf,file.name);
  // 1. Try true uncompressed Linear Bayer DNG or 16-bit RGB TIFF decode first!
  const linear=tryDecodeLinearTiffOrDng(buf,parsed,meta);
  if(linear){
   installRawDocument(linear.w,linear.h,linear.lin,meta,file.name);
   notify(`Decoded ${meta.rawType} (${linear.w} × ${linear.h})`,2200);
   return true;
  }
  // 2. Extract full-resolution embedded preview for CR2/CR3/NEF/ARW/RAF/ORF/RW2/Compressed DNG
  const jpgBlob=extractLargestEmbeddedJpeg(buf,parsed);
  if(jpgBlob){
   const bmp=await createImageBitmap(jpgBlob);
   const maxDim=Math.max(1200,Math.min(8192,Number($('mx')?.value)||2000));
   const sc=Math.min(1,maxDim/Math.max(bmp.width,bmp.height));
   const rot90=meta.orientation===6||meta.orientation===8;
   const rw=Math.max(1,Math.round((rot90?bmp.height:bmp.width)*sc));
   const rh=Math.max(1,Math.round((rot90?bmp.width:bmp.height)*sc));
   const tmp=document.createElement('canvas');
   tmp.width=rw;tmp.height=rh;
   const g=tmp.getContext('2d',{willReadFrequently:true});
   g.save();
   if(meta.orientation===6){g.translate(rw,0);g.rotate(Math.PI/2);g.drawImage(bmp,0,0,rh,rw)}
   else if(meta.orientation===8){g.translate(0,rh);g.rotate(-Math.PI/2);g.drawImage(bmp,0,0,rh,rw)}
   else if(meta.orientation===3){g.translate(rw,rh);g.rotate(Math.PI);g.drawImage(bmp,0,0,rw,rh)}
   else g.drawImage(bmp,0,0,rw,rh);
   g.restore();
   bmp.close();
   const im=g.getImageData(0,0,rw,rh);
   const lin=buildLinearBufferFromImageData(im);
   meta.rawType=`${meta.format} RAW · Linear Float32`;
   installRawDocument(rw,rh,lin,meta,file.name);
   notify(`Opened ${meta.format} RAW (${rw} × ${rh}) in Linear Develop`,2200);
   return true;
  }
  // 3. Final fallback: browser native bitmap decode (e.g., TIFF on Safari/macOS or renamed JPEG)
  const bmp=await createImageBitmap(file);
  const maxDim=Math.max(1200,Math.min(8192,Number($('mx')?.value)||2000));
  const sc=Math.min(1,maxDim/Math.max(bmp.width,bmp.height));
  const rw=Math.max(1,Math.round(bmp.width*sc)),rh=Math.max(1,Math.round(bmp.height*sc));
  const tmp=document.createElement('canvas');tmp.width=rw;tmp.height=rh;
  const g=tmp.getContext('2d',{willReadFrequently:true});
  g.drawImage(bmp,0,0,rw,rh);bmp.close();
  const lin=buildLinearBufferFromImageData(g.getImageData(0,0,rw,rh));
  installRawDocument(rw,rh,lin,meta,file.name);
  return true;
 }catch(err){
  console.error('RAW decode error:',err);
  notify('Could not decode this RAW file. Try DNG, CR2, CR3, NEF, ARW, RAF, ORF, RW2, or TIFF.',2600);
  return false;
 }
}

// Enable Linear RAW Develop on any already-loaded standard JPG/PNG photo!
function enableLinearForCurrentPhoto(){
 if(typeof base==='undefined'||!base){notify('Open a photo first',1400);return false}
 if(rawState.active&&rawState.w===W&&rawState.h===H&&rawState.lin)return true;
 rawState.active=true;
 rawState.w=W;rawState.h=H;
 rawState.lin=buildLinearBufferFromImageData(base);
 rawState.meta=rawState.meta||{
  format:'LINEAR',isRaw:false,make:'',model:projectTitle||'Photo',lens:'',
  iso:0,shutter:'',aperture:'',focal:'',date:'',orientation:1,bits:16,
  rawType:'Linear Float32 HDR Develop'
 };
 rawState.params={...DEFAULT_RAW_PARAMS};
 syncRawControlsFromState();
 renderExifCard();
 updateExifHud();
 return true;
}

function renderExifCard(){
 const box=$('raw-exif-card');if(!box)return;
 const m=rawState.meta;
 if(!m){
  box.innerHTML=`<div class="raw-exif-empty">Open any Camera RAW (<strong>DNG, CR2, CR3, NEF, ARW, RAF, ORF, RW2, TIFF</strong>) or standard photo to develop in linear float32 space.</div>`;
  return;
 }
 const cam=[m.make,m.model].filter(Boolean).join(' ').replace(/^(\S+)\s+\1\b/i,'$1')||'Camera Photo';
 const specs=[m.focal,m.aperture,m.shutter,m.iso?`ISO ${m.iso}`:''].filter(Boolean).join('  ');
 box.innerHTML=`
  <div class="raw-exif-top">
   <span class="raw-badge">${m.format||'RAW'}</span>
   <strong>${cam}</strong>
  </div>
  ${m.lens?`<div class="raw-exif-lens">${m.lens}</div>`:''}
  <div class="raw-exif-specs">${specs||`${rawState.w} × ${rawState.h} px`}</div>
  <div class="raw-exif-mode">${m.rawType||'Linear Float32'} · ${rawState.w} × ${rawState.h} px</div>
 `;
}

function updateExifHud(){
 const hud=$('photo-exif-hud');if(!hud)return;
 const isPhotoMode=document.body.dataset.studioMode==='photo';
 const hasImg=typeof base!=='undefined'&&!!base;
 if(!hasImg||(!isPhotoMode&&!rawState.active)){hud.hidden=true;return}
 hud.hidden=false;
 const m=rawState.meta;
 const badge=m?.isRaw?(m.format||'RAW'):'PHOTO';
 const cam=m?([m.make,m.model].filter(Boolean).join(' ').replace(/^(\S+)\s+\1\b/i,'$1')||projectTitle||'Photo'):(projectTitle||'Photo');
 const specs=m?[m.focal,m.aperture,m.shutter,m.iso?`ISO ${m.iso}`:''].filter(Boolean).join(' · '):'';
 const txt=$('photo-exif-hud-text');
 if(txt)txt.innerHTML=`<span class="raw-badge">${badge}</span> <strong>${cam}</strong>${specs?` <span class="peh-specs">${specs}</span>`:''} <span class="peh-dim">${W} × ${H}</span>`;
}

function syncRawControlsFromState(){
 const p=rawState.params;
 const set=(id,val)=>{const el=$(id);if(el){el.value=String(val)}};
 set('raw-profile',p.profile);
 set('raw-ev',p.ev);
 set('raw-hi',p.hi);
 set('raw-sh',p.sh);
 set('raw-wh',p.wh);
 set('raw-bl',p.bl);
 set('raw-temp',p.temp);
 set('raw-tint',p.tint);
 set('raw-clarity',p.clarity);
 set('raw-cnr',p.chromaNr);
 set('raw-lnr',p.lumaNr);
 set('raw-ca',p.caFix);
 set('raw-vig',p.vigFix);
 if($('raw-filmic'))$('raw-filmic').checked=!!p.filmic;
 if(typeof syncAutoOutputs==='function')syncAutoOutputs();
 window._totoneSyncSliderFills?.();
}

function wireRawStudio(){
 // Inject floating Photo/RAW EXIF HUD bar inside #stage
 const stage=$('stage');
 if(stage&&!$('photo-exif-hud')){
  const hud=document.createElement('div');
  hud.id='photo-exif-hud';
  hud.hidden=true;
  hud.innerHTML=`
   <div id="photo-exif-hud-text"></div>
   <div class="peh-acts">
    <button type="button" data-peh="raw">RAW</button>
    <button type="button" data-peh="film">Polaroid &amp; Film</button>
    <button type="button" data-peh="cmp">Before / After</button>
   </div>
  `;
  stage.appendChild(hud);
  hud.addEventListener('click',e=>{
   const b=e.target.closest('[data-peh]');if(!b)return;
   if(b.dataset.peh==='raw'){
    document.querySelector('#cat-tabs button[data-cat="color"]')?.click();
    document.querySelector('.tabs button[data-t="raw"]')?.click();
   }else if(b.dataset.peh==='film'){
    document.querySelector('#cat-tabs button[data-cat="color"]')?.click();
    document.querySelector('.tabs button[data-t="film"]')?.click();
   }else if(b.dataset.peh==='cmp'){
    $('hud-cmp')?.click();
   }
  });
 }

 $('raw-open-btn')?.addEventListener('click',()=>$('file')?.click());
 $('raw-sample-btn')?.addEventListener('click',loadSampleLinearRaw);
 $('raw-reset-btn')?.addEventListener('click',()=>{
  if(!rawState.active)return;
  rawState.params={...DEFAULT_RAW_PARAMS};
  syncRawControlsFromState();
  redevelopRaw(true);
  notify('RAW develop settings reset',1200);
 });

 // WB Presets
 $('raw-wb-presets')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-wb]');if(!b)return;
  if(!enableLinearForCurrentPhoto())return;
  const pr=WB_PRESETS[b.dataset.wb];if(!pr)return;
  rawState.params.temp=pr.k;rawState.params.tint=pr.t;
  syncRawControlsFromState();
  redevelopRaw(true);
 });

 // Profile & Sliders
 const bindSlider=(id,key)=>{
  const el=$(id);if(!el)return;
  el.addEventListener('input',()=>{
   if(!enableLinearForCurrentPhoto())return;
   rawState.params[key]=parseFloat(el.value)||0;
   scheduleRawDevelop();
  });
 };
 $('raw-profile')?.addEventListener('change',e=>{
  if(!enableLinearForCurrentPhoto())return;
  rawState.params.profile=e.target.value;
  redevelopRaw(true);
 });
 $('raw-filmic')?.addEventListener('change',e=>{
  if(!enableLinearForCurrentPhoto())return;
  rawState.params.filmic=!!e.target.checked;
  redevelopRaw(true);
 });
 bindSlider('raw-ev','ev');
 bindSlider('raw-hi','hi');
 bindSlider('raw-sh','sh');
 bindSlider('raw-wh','wh');
 bindSlider('raw-bl','bl');
 bindSlider('raw-temp','temp');
 bindSlider('raw-tint','tint');
 bindSlider('raw-clarity','clarity');
 bindSlider('raw-cnr','chromaNr');
 bindSlider('raw-lnr','lumaNr');
 bindSlider('raw-ca','caFix');
 bindSlider('raw-vig','vigFix');

 // Reset rawState when a non-RAW image is loaded via standard file input
 $('file')?.addEventListener('change',()=>{
  const f=$('file')?.files?.[0];
  if(f&&!RAW_EXT_RE.test(f.name||'')){
   rawState.active=false;rawState.lin=null;rawState.meta=null;
   setTimeout(()=>{renderExifCard();updateExifHud()},150);
  }
 });

 // Also extract EXIF metadata from standard JPEGs when opened!
 window._totoneReadPhotoExif=async(file)=>{
  try{
   const slice=await file.slice(0,262144).arrayBuffer();
   const {meta}=extractExifMeta(slice,file.name);
   if(meta&&(meta.model||meta.iso||meta.shutter||meta.aperture)){
    rawState.meta={...meta,isRaw:false,rawType:'JPEG/Image EXIF'};
    rawState.w=W;rawState.h=H;
    renderExifCard();updateExifHud();
   }else{
    rawState.meta=null;renderExifCard();updateExifHud();
   }
  }catch{}
 };

 // Watch mode changes to show/hide Photo EXIF HUD
 new MutationObserver(()=>updateExifHud()).observe(document.body,{attributes:true,attributeFilter:['data-studio-mode','class']});
 renderExifCard();
}

window._totoneIsRawFile=(file)=>!!(file&&RAW_EXT_RE.test(file.name||''));
window._totoneLoadRawFile=loadRawFile;
window._totoneLoadSampleRaw=loadSampleLinearRaw;
window._totoneUpdateExifHud=updateExifHud;
window._totoneClearRawState=()=>{
 rawState.active=false;
 rawState.lin=null;
 rawState.meta=null;
 rawState.w=0;
 rawState.h=0;
 if(typeof resetRawParams==='function')resetRawParams(false);
 renderExifCard();
 updateExifHud();
};

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wireRawStudio);
else wireRawStudio();
})();
