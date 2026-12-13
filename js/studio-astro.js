/* ============================================================================
   Totone Astro Studio (v16.5.0) — Astrophotography Stacking & Deep-Sky Lab
   100% Local Float32 Linear Pipeline:
   - Multi-frame Light / Dark / Flat / Bias Calibration
   - Automatic Sub-Pixel Star Detection & Geometric RANSAC Registration (dx, dy, rot)
   - Kappa-Sigma Clipping, Winsorized Sigma, Median, Mean & Star Trails Stacking
   - 2D Quadratic Polynomial Background Extraction (Light Pollution Removal)
   - SCNR Green Noise Removal, Color-Preserving Arcsinh Stretch, GHS Contrast
   - Morphological Star Reduction & 1-Click Starless + Stars Layer Separation
   - Built-in Synthetic Deep-Sky Stack Simulator (with drift, noise & satellite trail)
   ============================================================================ */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v;
const notify=(m,ms=1800)=>{if(typeof showToast==='function')showToast(m,ms)};

const astroState={
 lights:[],    // [{name,w,h,data:Float32Array,stars:[]}]
 darks:[],     // [{name,w,h,data:Float32Array}]
 flats:[],     // [{name,w,h,data:Float32Array}]
 biases:[],    // [{name,w,h,data:Float32Array}]
 master:null,  // Float32Array RGB (len = w*h*3, linear 0..1+)
 masterW:0,
 masterH:0,
 bgModel:null, // Cached 6-coeff polynomial per channel [cR, cG, cB]
 bgDirty:true,
 stacking:false,
 liveTimer:0,
 params:{
  bgRemove:0,     // 0..100
  bgNeutral:true,
  scnr:0,         // 0..100
  arcsinh:1,      // 1..150
  blackPt:0,      // 0..35 (%)
  ghsD:0,         // 0..100
  ghsSP:18,       // 2..65 (%)
  starReduce:0,   // 0..100
  haBoost:0,      // 0..100
  sat:0,          // -50..100
  chromaNr:0      // 0..100
 }
};

/* ---------- 1. Image / RAW Frame Loader to Float32 RGB ---------- */
async function decodeFrameToFloat32(file,targetW=0,targetH=0){
 let blob=file;
 // Support Camera RAW files (.CR2, .DNG, .NEF, .ARW, etc.) by extracting embedded preview if needed
 if(typeof window._totoneIsRawFile==='function'&&window._totoneIsRawFile(file)){
  try{
   const buf=await file.arrayBuffer();
   const u8=new Uint8Array(buf);
   // Quick SOI..EOI scan for high-res embedded JPEG inside RAW container
   let bestS=-1,bestE=-1,bestSz=0,i=0;
   while(i<u8.length-4){
    if(u8[i]===0xFF&&u8[i+1]===0xD8&&u8[i+2]===0xFF&&(u8[i+3]===0xE0||u8[i+3]===0xE1||u8[i+3]===0xDB)){
     let p=i+2,end=-1;
     while(p<u8.length-2){
      if(u8[p]!==0xFF){p++;continue}
      while(p<u8.length&&u8[p]===0xFF)p++;
      if(p>=u8.length)break;
      const m=u8[p++];
      if(m===0xD9){end=p;break}
      if(m===0x00||(m>=0xD0&&m<=0xD7)||m===0x01)continue;
      if(m===0xDA){
       while(p<u8.length-1){if(u8[p]===0xFF&&u8[p+1]===0xD9){end=p+2;break}p++}
       break;
      }
      if(p+2>u8.length)break;
      const seg=(u8[p]<<8)|u8[p+1];
      if(seg<2||p+seg>u8.length)break;
      p+=seg;
     }
     if(end>i&&(end-i)>bestSz&&(end-i)>20000){bestS=i;bestE=end;bestSz=end-i;i=end;continue}
    }
    i++;
   }
   if(bestS>=0)blob=new Blob([buf.slice(bestS,bestE)],{type:'image/jpeg'});
  }catch{}
 }

 const bmp=await createImageBitmap(blob);
 const maxDim=Math.min(1800,Math.max(800,Number($('mx')?.value||1400)));
 let w=targetW||bmp.width,h=targetH||bmp.height;
 if(!targetW&&Math.max(w,h)>maxDim){
  const sc=maxDim/Math.max(w,h);
  w=Math.max(64,Math.round(w*sc));
  h=Math.max(64,Math.round(h*sc));
 }
 const cv=document.createElement('canvas');
 cv.width=w;cv.height=h;
 const g=cv.getContext('2d',{willReadFrequently:true});
 g.drawImage(bmp,0,0,w,h);
 bmp.close();
 const d=g.getImageData(0,0,w,h).data;
 const f32=new Float32Array(w*h*3);
 for(let i=0,j=0;i<d.length;i+=4,j+=3){
  // Linearize sRGB -> approx gamma 2.2 so stacking & calibration math is physically linear!
  f32[j]=Math.pow(d[i]/255,2.2);
  f32[j+1]=Math.pow(d[i+1]/255,2.2);
  f32[j+2]=Math.pow(d[i+2]/255,2.2);
 }
 return {name:file.name||'Frame',w,h,data:f32};
}

/* ---------- 2. Sub-Pixel Star Detection & Geometric Registration ---------- */
function detectStars(f32,w,h,maxStars=55){
 const lum=new Float32Array(w*h);
 let sum=0,sum2=0,cnt=0;
 const step=4;
 for(let y=0;y<h;y++){
  for(let x=0;x<w;x++){
   const p=(y*w+x)*3;
   const L=0.2126*f32[p]+0.7152*f32[p+1]+0.0722*f32[p+2];
   lum[y*w+x]=L;
   if((x%step===0)&&(y%step===0)){sum+=L;sum2+=L*L;cnt++}
  }
 }
 const mean=sum/Math.max(1,cnt);
 const std=Math.sqrt(Math.max(1e-8,sum2/Math.max(1,cnt)-mean*mean));
 const thr=mean+Math.max(0.035,std*4.2);

 const cands=[];
 const border=10;
 for(let y=border;y<h-border;y+=2){
  for(let x=border;x<w-border;x+=2){
   const idx=y*w+x;
   const v=lum[idx];
   if(v<thr)continue;
   // Local 5x5 peak check
   let isMax=true;
   for(let dy=-2;dy<=2&&isMax;dy++){
    for(let dx=-2;dx<=2;dx++){
     if((dx||dy)&&lum[(y+dy)*w+(x+dx)]>v)isMax=false;
    }
   }
   if(!isMax)continue;
   // Sub-pixel weighted centroid in 5x5 window
   let sx=0,sy=0,sw=0;
   for(let dy=-2;dy<=2;dy++){
    for(let dx=-2;dx<=2;dx++){
     const wv=Math.max(0,lum[(y+dy)*w+(x+dx)]-mean);
     sx+=(x+dx)*wv;sy+=(y+dy)*wv;sw+=wv;
    }
   }
   if(sw>0)cands.push({x:sx/sw,y:sy/sw,flux:v});
  }
 }
 cands.sort((a,b)=>b.flux-a.flux);
 // Non-maximum suppression within 10px
 const stars=[];
 for(const st of cands){
  if(stars.length>=maxStars)break;
  if(stars.every(o=>(o.x-st.x)**2+(o.y-st.y)**2>100))stars.push(st);
 }
 return stars;
}

function estimateStarTransform(refStars,curStars,w,h){
 // Estimate rigid transform (dx, dy, angle) mapping cur -> ref using bright-star pair voting (RANSAC)
 if(refStars.length<3||curStars.length<3)return {dx:0,dy:0,ang:0,inliers:0};
 const cx=w/2,cy=h/2;
 const nR=Math.min(18,refStars.length),nC=Math.min(18,curStars.length);

 // Build pair distances for fast geometric matching
 const refPairs=[];
 for(let i=0;i<nR;i++){
  for(let j=i+1;j<nR;j++){
   const dx=refStars[j].x-refStars[i].x,dy=refStars[j].y-refStars[i].y;
   const d=Math.hypot(dx,dy);
   if(d>24&&d<Math.hypot(w,h)*0.85)refPairs.push({i,j,d,ang:Math.atan2(dy,dx)});
  }
 }

 let best={dx:0,dy:0,ang:0,inliers:0};
 // Quick zero-shift baseline check
 const scoreTransform=(dx,dy,ang)=>{
  const ca=Math.cos(ang),sa=Math.sin(ang);
  let hits=0;
  for(let k=0;k<curStars.length;k++){
   const rx=(curStars[k].x-cx)*ca-(curStars[k].y-cy)*sa+cx+dx;
   const ry=(curStars[k].x-cx)*sa+(curStars[k].y-cy)*ca+cy+dy;
   for(let m=0;m<refStars.length;m++){
    const ex=rx-refStars[m].x,ey=ry-refStars[m].y;
    if(ex*ex+ey*ey<9.0){hits++;break}
   }
  }
  return hits;
 };
 best.inliers=scoreTransform(0,0,0);

 // Test candidate pair matches with similar inter-star distances
 const maxDistShift=Math.max(w,h)*0.18;
 for(let a=0;a<nC;a++){
  for(let b=a+1;b<nC;b++){
   const cdx=curStars[b].x-curStars[a].x,cdy=curStars[b].y-curStars[a].y;
   const cd=Math.hypot(cdx,cdy);
   if(cd<24)continue;
   const cAng=Math.atan2(cdy,cdx);
   for(let p=0;p<refPairs.length;p++){
    const rp=refPairs[p];
    if(Math.abs(rp.d-cd)>2.4)continue;
    let dAng=rp.ang-cAng;
    while(dAng>Math.PI)dAng-=Math.PI*2;
    while(dAng<-Math.PI)dAng+=Math.PI*2;
    if(Math.abs(dAng)>0.22)continue; // max ~12.5 deg rotation between frames
    const ca=Math.cos(dAng),sa=Math.sin(dAng);
    const rx=(curStars[a].x-cx)*ca-(curStars[a].y-cy)*sa+cx;
    const ry=(curStars[a].x-cx)*sa+(curStars[a].y-cy)*ca+cy;
    const dx=refStars[rp.i].x-rx,dy=refStars[rp.i].y-ry;
    if(Math.abs(dx)>maxDistShift||Math.abs(dy)>maxDistShift)continue;
    const sc=scoreTransform(dx,dy,dAng);
    if(sc>best.inliers){best={dx,dy,ang:dAng,inliers:sc}}
   }
  }
 }

 // Least-squares refinement on inlier pairs for sub-pixel accuracy!
 if(best.inliers>=3){
  const ca=Math.cos(best.ang),sa=Math.sin(best.ang);
  const pairs=[];
  for(let k=0;k<curStars.length;k++){
   const rx=(curStars[k].x-cx)*ca-(curStars[k].y-cy)*sa+cx+best.dx;
   const ry=(curStars[k].x-cx)*sa+(curStars[k].y-cy)*ca+cy+best.dy;
   let bestM=-1,bestD2=9.0;
   for(let m=0;m<refStars.length;m++){
    const d2=(rx-refStars[m].x)**2+(ry-refStars[m].y)**2;
    if(d2<bestD2){bestD2=d2;bestM=m}
   }
   if(bestM>=0)pairs.push([curStars[k],refStars[bestM]]);
  }
  if(pairs.length>=3){
   let cMeanX=0,cMeanY=0,rMeanX=0,rMeanY=0;
   pairs.forEach(([cs,rs])=>{cMeanX+=cs.x;cMeanY+=cs.y;rMeanX+=rs.x;rMeanY+=rs.y});
   cMeanX/=pairs.length;cMeanY/=pairs.length;rMeanX/=pairs.length;rMeanY/=pairs.length;
   let num=0,den=0;
   pairs.forEach(([cs,rs])=>{
    const x1=cs.x-cMeanX,y1=cs.y-cMeanY,x2=rs.x-rMeanX,y2=rs.y-rMeanY;
    num+=x1*y2-y1*x2;den+=x1*x2+y1*y2;
   });
   const ang=Math.atan2(num,den);
   const ca2=Math.cos(ang),sa2=Math.sin(ang);
   const rx=(cMeanX-cx)*ca2-(cMeanY-cy)*sa2+cx;
   const ry=(cMeanX-cx)*sa2+(cMeanY-cy)*ca2+cy;
   best={dx:rMeanX-rx,dy:rMeanY-ry,ang,inliers:pairs.length};
  }
 }
 return best;
}

function warpFrameBilinear(src,w,h,tf){
 if(Math.abs(tf.dx)<0.05&&Math.abs(tf.dy)<0.05&&Math.abs(tf.ang)<0.0002)return src;
 const out=new Float32Array(w*h*3);
 const cx=w/2,cy=h/2;
 // Inverse transform: ref(x,y) -> cur(sx,sy)
 const ca=Math.cos(-tf.ang),sa=Math.sin(-tf.ang);
 for(let y=0;y<h;y++){
  const ry=y-tf.dy-cy;
  for(let x=0;x<w;x++){
   const rx=x-tf.dx-cx;
   const sx=rx*ca-ry*sa+cx;
   const sy=rx*sa+ry*ca+cy;
   const q=(y*w+x)*3;
   if(sx<0||sy<0||sx>=w-1||sy>=h-1){out[q]=out[q+1]=out[q+2]=-1;continue} // -1 sentinel = outside frame
   const x0=sx|0,y0=sy|0,fx=sx-x0,fy=sy-y0;
   const i00=(y0*w+x0)*3,i10=i00+3,i01=i00+w*3,i11=i01+3;
   const w00=(1-fx)*(1-fy),w10=fx*(1-fy),w01=(1-fx)*fy,w11=fx*fy;
   out[q]=src[i00]*w00+src[i10]*w10+src[i01]*w01+src[i11]*w11;
   out[q+1]=src[i00+1]*w00+src[i10+1]*w10+src[i01+1]*w01+src[i11+1]*w11;
   out[q+2]=src[i00+2]*w00+src[i10+2]*w10+src[i01+2]*w01+src[i11+2]*w11;
  }
 }
 return out;
}

/* ---------- 3. Calibration (Master Bias / Dark / Flat) & Stacking ---------- */
function averageCalibration(list,w,h){
 if(!list.length)return null;
 const out=new Float32Array(w*h*3);
 const n=list.length;
 for(let k=0;k<n;k++){
  const d=list[k].data;
  if(d.length!==out.length)continue;
  for(let i=0;i<out.length;i++)out[i]+=d[i];
 }
 for(let i=0;i<out.length;i++)out[i]/=n;
 return out;
}

function setProgress(pct,msg){
 const wrap=$('astro-prog-wrap'),bar=$('astro-prog-bar'),st=$('astro-status');
 if(wrap)wrap.hidden=pct<0;
 if(bar&&pct>=0)bar.style.width=clamp(pct,0,100).toFixed(1)+'%';
 if(st&&msg)st.textContent=msg;
}

const nextTick=()=>new Promise(r=>setTimeout(r,12));

async function runAstroStack(){
 if(astroState.stacking)return;
 if(!astroState.lights.length){
  notify('Add at least 2 Light frames (or click Try Sample Deep-Sky Stack)');
  return;
 }
 astroState.stacking=true;
 const stackBtn=$('astro-run-stack');
 if(stackBtn)stackBtn.disabled=true;

 try{
  const w=astroState.lights[0].w,h=astroState.lights[0].h;
  const N=astroState.lights.length;
  const method=$('astro-stack-method')?.value||'kappa';
  const kappa=Math.max(1.2,Math.min(4.5,Number($('astro-kappa')?.value||2.5)));
  const alignOn=$('astro-align')?.checked!==false&&method!=='trails'&&method!=='trails-fade';

  // 1. Build Master Calibration frames
  setProgress(6,'Building Master Calibration frames…');
  await nextTick();
  const masterBias=averageCalibration(astroState.biases,w,h);
  const masterDark=averageCalibration(astroState.darks,w,h);
  const masterFlat=averageCalibration(astroState.flats,w,h);
  let flatMeans=[1,1,1];
  if(masterFlat){
   let sr=0,sg=0,sb=0,px=w*h;
   for(let i=0;i<masterFlat.length;i+=3){
    const br=masterBias?masterBias[i]:0,bg=masterBias?masterBias[i+1]:0,bb=masterBias?masterBias[i+2]:0;
    masterFlat[i]=Math.max(0.05,masterFlat[i]-br);
    masterFlat[i+1]=Math.max(0.05,masterFlat[i+1]-bg);
    masterFlat[i+2]=Math.max(0.05,masterFlat[i+2]-bb);
    sr+=masterFlat[i];sg+=masterFlat[i+1];sb+=masterFlat[i+2];
   }
   flatMeans=[sr/px,sg/px,sb/px];
  }

  // 2. Calibrate & Star-Align Light frames
  const aligned=[];
  let refStars=[];
  let sumShift=0,sumRot=0,alignedOk=0;
  for(let k=0;k<N;k++){
   setProgress(10+(k/N)*42,`Calibrating & registering frame ${k+1} / ${N}…`);
   await nextTick();
   const raw=astroState.lights[k].data;
   const cal=new Float32Array(w*h*3);
   for(let i=0;i<cal.length;i+=3){
    let r=raw[i],g=raw[i+1],b=raw[i+2];
    if(masterDark){r-=masterDark[i];g-=masterDark[i+1];b-=masterDark[i+2]}
    else if(masterBias){r-=masterBias[i];g-=masterBias[i+1];b-=masterBias[i+2]}
    if(masterFlat){
     r=Math.max(0,r)*(flatMeans[0]/masterFlat[i]);
     g=Math.max(0,g)*(flatMeans[1]/masterFlat[i+1]);
     b=Math.max(0,b)*(flatMeans[2]/masterFlat[i+2]);
    }
    cal[i]=Math.max(0,r);cal[i+1]=Math.max(0,g);cal[i+2]=Math.max(0,b);
   }
   if(alignOn&&N>1){
    const stars=detectStars(cal,w,h,55);
    if(k===0){
     refStars=stars;
     aligned.push(cal);
     alignedOk++;
    }else{
     const tf=estimateStarTransform(refStars,stars,w,h);
     sumShift+=Math.hypot(tf.dx,tf.dy);
     sumRot+=Math.abs(tf.ang*180/Math.PI);
     if(tf.inliers>=3)alignedOk++;
     aligned.push(warpFrameBilinear(cal,w,h,tf));
    }
   }else{
    aligned.push(cal);
    alignedOk++;
   }
  }

  // 3. Pixel-wise Statistical Stacking / Rejection
  setProgress(56,`Stacking ${N} frames (${method})…`);
  await nextTick();
  const out=new Float32Array(w*h*3);
  const vals=new Float32Array(N);
  const totalPx=w*h;
  const chunkRows=Math.max(16,Math.floor(h/18));

  for(let y0=0;y0<h;y0+=chunkRows){
   const y1=Math.min(h,y0+chunkRows);
   for(let y=y0;y<y1;y++){
    for(let x=0;x<w;x++){
     const p=(y*w+x)*3;
     for(let ch=0;ch<3;ch++){
      let m=0;
      for(let k=0;k<N;k++){
       const v=aligned[k][p+ch];
       if(v>=0)vals[m++]=v;
      }
      if(m===0){out[p+ch]=0;continue}
      if(m===1){out[p+ch]=vals[0];continue}

      if(method==='trails'||method==='trails-fade'){
       let mx=0;
       for(let i=0;i<m;i++){
        const decay=method==='trails-fade'?(0.55+0.45*(i/(m-1))):1;
        const v=vals[i]*decay;
        if(v>mx)mx=v;
       }
       out[p+ch]=mx;
      }else if(method==='mean'){
       let s=0;for(let i=0;i<m;i++)s+=vals[i];
       out[p+ch]=s/m;
      }else if(method==='median'){
       const sl=vals.subarray(0,m);sl.sort();
       out[p+ch]=(m&1)?sl[m>>1]:0.5*(sl[(m>>1)-1]+sl[m>>1]);
      }else if(method==='winsor'||method==='kappa'){
       // Robust MAD-based Kappa-Sigma / Winsorized Clipping (works even on small stacks N=4..8 where a single satellite trail would otherwise inflate standard deviation!)
       const sl=vals.subarray(0,m);sl.sort();
       const med=(m&1)?sl[m>>1]:0.5*(sl[(m>>1)-1]+sl[m>>1]);
       // Compute Median Absolute Deviation (MAD) -> robust sigma = 1.4826 * MAD
       const devs=new Float32Array(m);
       for(let i=0;i<m;i++)devs[i]=Math.abs(sl[i]-med);
       devs.sort();
       const mad=(m&1)?devs[m>>1]:0.5*(devs[(m>>1)-1]+devs[m>>1]);
       const sigma=Math.max(0.012,1.4826*mad);
       const lo=med-kappa*sigma,hi=med+kappa*sigma;
       let acc=0,kept=0;
       if(method==='winsor'){
        for(let i=0;i<m;i++){acc+=clamp(sl[i],lo,hi);kept++}
       }else{
        for(let i=0;i<m;i++){if(sl[i]>=lo&&sl[i]<=hi){acc+=sl[i];kept++}}
       }
       out[p+ch]=kept>0?(acc/kept):med;
      }
     }
    }
   }
   setProgress(56+((y1/h)*40),`Stacking rows ${y1} / ${h}…`);
   await nextTick();
  }

  astroState.master=out;
  astroState.masterW=w;
  astroState.masterH=h;
  astroState.bgModel=null;
  astroState.bgDirty=true;

  // Load stacked linear master into Totone canvas and apply live Astro Develop controls!
  await commitMasterToCanvas('Astro Stack ('+N+' frames)');
  const snrGain=Math.sqrt(N).toFixed(2);
  const avgShift=N>1?(sumShift/(N-1)).toFixed(1):'0.0';
  const avgRot=N>1?(sumRot/(N-1)).toFixed(2):'0.00';
  setProgress(100,`Stacked ${N} frames (${alignedOk}/${N} aligned · +${snrGain}× SNR · avg shift ${avgShift}px, ${avgRot}°)`);
  notify(`Astro stack complete (+${snrGain}× SNR)! Use Post-Processing below to stretch & remove light pollution.`,2800);
 }catch(err){
  console.error('Astro stack error:',err);
  setProgress(-1,'Stack failed: '+(err?.message||err));
 }finally{
  astroState.stacking=false;
  if(stackBtn)stackBtn.disabled=false;
 }
}

/* ---------- 4. 2D Quadratic Polynomial Background Extraction (Light Pollution) ---------- */
function solveLinear6x6(A,b){
 // Gaussian elimination with partial pivoting for 6x6 normal equations
 const M=A.map((row,i)=>[...row,b[i]]);
 for(let col=0;col<6;col++){
  let piv=col;
  for(let r=col+1;r<6;r++)if(Math.abs(M[r][col])>Math.abs(M[piv][col]))piv=r;
  [M[col],M[piv]]=[M[piv],M[col]];
  const div=M[col][col];
  if(Math.abs(div)<1e-12)return [0,0,0,0,0,0];
  for(let j=col;j<=6;j++)M[col][j]/=div;
  for(let r=0;r<6;r++){
   if(r===col)continue;
   const f=M[r][col];
   for(let j=col;j<=6;j++)M[r][j]-=f*M[col][j];
  }
 }
 return M.map(r=>r[6]);
}

function computeBackgroundModel(f32,w,h){
 // Sample 8x6 sky tiles using 20th-percentile pixel value, then keep only the darkest 65% of sky tiles (rejects bright nebula/galaxy cores so the sky model NEVER creates dark rings!)
 const gx=8,gy=6;
 const allSamples=[];
 for(let ty=0;ty<gy;ty++){
  const y0=Math.floor((ty/gy)*h),y1=Math.floor(((ty+1)/gy)*h);
  for(let tx=0;tx<gx;tx++){
   const x0=Math.floor((tx/gx)*w),x1=Math.floor(((tx+1)/gx)*w);
   const rArr=[],gArr=[],bArr=[];
   const sx=Math.max(1,Math.floor((x1-x0)/10)),sy=Math.max(1,Math.floor((y1-y0)/10));
   for(let y=y0;y<y1;y+=sy){
    for(let x=x0;x<x1;x+=sx){
     const p=(y*w+x)*3;
     rArr.push(f32[p]);gArr.push(f32[p+1]);bArr.push(f32[p+2]);
    }
   }
   rArr.sort((a,b)=>a-b);gArr.sort((a,b)=>a-b);bArr.sort((a,b)=>a-b);
   const q=Math.floor(rArr.length*0.20);
   const r=rArr[q]||0,g=gArr[q]||0,b=bArr[q]||0;
   allSamples.push({
    nx:(tx+0.5)/gx*2-1,
    ny:(ty+0.5)/gy*2-1,
    r,g,b,lum:0.2126*r+0.7152*g+0.0722*b
   });
  }
 }
 // Reject brightest 35% of tiles (nebula/Milky Way core) before fitting smooth background gradient
 const byLum=[...allSamples].sort((a,b)=>a.lum-b.lum);
 const samples=byLum.slice(0,Math.max(12,Math.floor(byLum.length*0.65)));

 const fitChannel=(key)=>{
  // Regularized smooth 2D gradient fit (strong damping on quadratic terms prevents any edge overshoot)
  const A=Array.from({length:6},()=>new Array(6).fill(0));
  const rhs=new Array(6).fill(0);
  samples.forEach(s=>{
   const basis=[1,s.nx,s.ny,s.nx*s.nx,s.nx*s.ny,s.ny*s.ny];
   const y=s[key];
   for(let i=0;i<6;i++){
    rhs[i]+=basis[i]*y;
    for(let j=0;j<6;j++)A[i][j]+=basis[i]*basis[j];
   }
  });
  A[0][0]+=1e-6;A[1][1]+=0.05;A[2][2]+=0.05;
  A[3][3]+=2.5;A[4][4]+=2.5;A[5][5]+=2.5;
  return solveLinear6x6(A,rhs);
 };
 const cR=fitChannel('r'),cG=fitChannel('g'),cB=fitChannel('b');
 const targetFloor=0.004;
 return {cR,cG,cB,targetFloor};
}

/* ---------- 5. Float32 Astro Post-Processing Engine (Live Preview!) ---------- */
function ensureMasterFromCurrentCanvas(){
 if(astroState.master&&astroState.masterW===W&&astroState.masterH===H)return true;
 if(typeof base==='undefined'||!base)return false;
 const w=W,h=H,d=base.data;
 const f32=new Float32Array(w*h*3);
 for(let i=0,j=0;i<d.length;i+=4,j+=3){
  f32[j]=Math.pow(d[i]/255,2.2);
  f32[j+1]=Math.pow(d[i+1]/255,2.2);
  f32[j+2]=Math.pow(d[i+2]/255,2.2);
 }
 astroState.master=f32;
 astroState.masterW=w;
 astroState.masterH=h;
 astroState.bgModel=null;
 astroState.bgDirty=true;
 return true;
}

function renderAstroToImageData(){
 if(!astroState.master)return null;
 const w=astroState.masterW,h=astroState.masterH,src=astroState.master;
 const p=astroState.params;
 if(p.bgRemove>0&&(astroState.bgDirty||!astroState.bgModel)){
  astroState.bgModel=computeBackgroundModel(src,w,h);
  astroState.bgDirty=false;
 }

 const outF=new Float32Array(w*h*3);
 const bgAmt=p.bgRemove/100;
 const scnrAmt=p.scnr/100;
 const beta=Math.max(1,p.arcsinh);
 const asinhBeta=Math.asinh(beta);
 const bp=p.blackPt/100*0.35;
 const ghsD=p.ghsD/100*4.0;
 const ghsSP=clamp(p.ghsSP/100,0.02,0.75);
 const haAmt=p.haBoost/100;
 const satMul=1+(p.sat/100);
 const bm=astroState.bgModel;

 for(let y=0;y<h;y++){
  const ny=(y/(h-1||1))*2-1;
  for(let x=0;x<w;x++){
   const nx=(x/(w-1||1))*2-1;
   const idx=(y*w+x)*3;
   let r=src[idx],g=src[idx+1],b=src[idx+2];

   // 1. 2D Polynomial Background Extraction & Sky Neutralization
   if(bgAmt>0&&bm){
    const e=(c)=>c[0]+c[1]*nx+c[2]*ny+c[3]*nx*nx+c[4]*nx*ny+c[5]*ny*ny;
    const br=e(bm.cR),bg=e(bm.cG),bb=e(bm.cB);
    const fl=p.bgNeutral?bm.targetFloor:Math.min(br,bg,bb);
    r=Math.max(0,r-(br-fl)*bgAmt);
    g=Math.max(0,g-(bg-fl)*bgAmt);
    b=Math.max(0,b-(bb-fl)*bgAmt);
   }

   // 2. SCNR Green Noise Removal (Average-Neutral Protection)
   if(scnrAmt>0){
    const avgRB=0.5*(r+b);
    if(g>avgRB)g=g+(avgRB-g)*scnrAmt;
   }

   // 3. Black Point Clipping
   if(bp>0){
    const inv=1/Math.max(0.05,1-bp);
    r=Math.max(0,(r-bp)*inv);
    g=Math.max(0,(g-bp)*inv);
    b=Math.max(0,(b-bp)*inv);
   }

   // 4. Color-Preserving Arcsinh Stretch (Lupton / PixInsight exact coupling)
   if(beta>1.05){
    const L=Math.max(1e-7,0.2126*r+0.7152*g+0.0722*b);
    const m=Math.asinh(beta*L)/(asinhBeta*L);
    r*=m;g*=m;b*=m;
   }

   // Convert to display gamma space before GHS & Star Reduction
   r=Math.pow(clamp(r,0,1),1/2.2);
   g=Math.pow(clamp(g,0,1),1/2.2);
   b=Math.pow(clamp(b,0,1),1/2.2);

   // 5. Generalized Hyperbolic-inspired Midtone Stretch around Symmetry Point SP
   if(ghsD>0.01){
    const ghs=(v)=>{
     const d=v-ghsSP;
     const stretched=ghsSP+Math.asinh(ghsD*d)/Math.asinh(ghsD);
     const lo=ghsSP+Math.asinh(-ghsD*ghsSP)/Math.asinh(ghsD);
     const hi=ghsSP+Math.asinh(ghsD*(1-ghsSP))/Math.asinh(ghsD);
     return clamp((stretched-lo)/Math.max(1e-5,hi-lo),0,1);
    };
    const L=0.2126*r+0.7152*g+0.0722*b;
    const L2=ghs(L);
    const sc=L>1e-5?L2/L:1;
    // Blend 65% color-coupled + 35% per-channel for punchy nebula contrast
    r=clamp(0.65*r*sc+0.35*ghs(r),0,1);
    g=clamp(0.65*g*sc+0.35*ghs(g),0,1);
    b=clamp(0.65*b*sc+0.35*ghs(b),0,1);
   }

   // 6. H-alpha / Emission Nebula Red-Magenta Boost & Saturation
   if(haAmt>0){
    const redExcess=Math.max(0,r-Math.max(g,b)*0.85);
    r=clamp(r+redExcess*haAmt*0.55,0,1);
    b=clamp(b+redExcess*haAmt*0.18,0,1);
   }
   if(Math.abs(satMul-1)>0.01){
    const L=0.299*r+0.587*g+0.114*b;
    r=clamp(L+(r-L)*satMul,0,1);
    g=clamp(L+(g-L)*satMul,0,1);
    b=clamp(L+(b-L)*satMul,0,1);
   }

   outF[idx]=r;outF[idx+1]=g;outF[idx+2]=b;
  }
 }

 // 7. Morphological Star Reduction (3x3 local minimum blended only onto compact star footprints!)
 if(p.starReduce>0){
  const amt=p.starReduce/100;
  const copy=new Float32Array(outF);
  for(let y=1;y<h-1;y++){
   for(let x=1;x<w-1;x++){
    const idx=(y*w+x)*3;
    const lumC=0.299*copy[idx]+0.587*copy[idx+1]+0.114*copy[idx+2];
    if(lumC<0.18)continue;
    let minR=1,minG=1,minB=1,sumL=0;
    for(let dy=-1;dy<=1;dy++){
     for(let dx=-1;dx<=1;dx++){
      const q=((y+dy)*w+(x+dx))*3;
      if(copy[q]<minR)minR=copy[q];
      if(copy[q+1]<minG)minG=copy[q+1];
      if(copy[q+2]<minB)minB=copy[q+2];
      sumL+=0.299*copy[q]+0.587*copy[q+1]+0.114*copy[q+2];
     }
    }
    // Star mask weight: compact peak vs surrounding neighborhood
    const avgL=sumL/9;
    const peak=clamp((lumC-avgL)*5.5,0,1);
    const starW=clamp(peak+clamp((lumC-0.55)*1.6,0,0.85),0,1)*amt*0.88;
    outF[idx]=copy[idx]*(1-starW)+minR*starW;
    outF[idx+1]=copy[idx+1]*(1-starW)+minG*starW;
    outF[idx+2]=copy[idx+2]*(1-starW)+minB*starW;
   }
  }
 }

 // 8. Chroma Noise Smoothing (preserves luminance star sharpness while smoothing color blotches in dark space!)
 if(p.chromaNr>0){
  const amt=(p.chromaNr/100)*0.78;
  const copy=new Float32Array(outF);
  for(let y=1;y<h-1;y++){
   for(let x=1;x<w-1;x++){
    const idx=(y*w+x)*3;
    const L0=0.299*copy[idx]+0.587*copy[idx+1]+0.114*copy[idx+2];
    // Apply strongest in shadows/midtones of deep space
    const wDark=clamp(1-L0*1.4,0.15,1)*amt;
    let sr=0,sg=0,sb=0;
    for(let dy=-1;dy<=1;dy++){
     for(let dx=-1;dx<=1;dx++){
      const q=((y+dy)*w+(x+dx))*3;
      sr+=copy[q];sg+=copy[q+1];sb+=copy[q+2];
     }
    }
    const ar=sr/9,ag=sg/9,ab=sb/9;
    const La=0.299*ar+0.587*ag+0.114*ab;
    const tr=clamp(L0+(ar-La),0,1),tg=clamp(L0+(ag-La),0,1),tb=clamp(L0+(ab-La),0,1);
    outF[idx]=copy[idx]*(1-wDark)+tr*wDark;
    outF[idx+1]=copy[idx+1]*(1-wDark)+tg*wDark;
    outF[idx+2]=copy[idx+2]*(1-wDark)+tb*wDark;
   }
  }
 }

 const im=new ImageData(w,h);
 const d=im.data;
 for(let i=0,j=0;i<d.length;i+=4,j+=3){
  d[i]=clamp(Math.round(outF[j]*255),0,255);
  d[i+1]=clamp(Math.round(outF[j+1]*255),0,255);
  d[i+2]=clamp(Math.round(outF[j+2]*255),0,255);
  d[i+3]=255;
 }
 return im;
}

async function commitMasterToCanvas(titleName){
 const im=renderAstroToImageData();
 if(!im)return;
 const cv=document.createElement('canvas');
 cv.width=im.width;cv.height=im.height;
 cv.getContext('2d').putImageData(im,0,0);
 const blob=await new Promise(res=>cv.toBlob(res,'image/png'));
 if(!blob)return;
 const f=new File([blob],(titleName||'astro-stack').replace(/[^a-z0-9-_]+/gi,'-')+'.png',{type:'image/png'});
 if(typeof load==='function'){
  await load(f);
  if($('top-proj-name'))$('top-proj-name').value=titleName||'Astro Stack';
 }
}

function liveUpdateCanvas(){
 if(!ensureMasterFromCurrentCanvas())return;
 const im=renderAstroToImageData();
 if(!im||typeof base==='undefined'||!base)return;
 base.data.set(im.data);
 if(typeof cdirty!=='undefined')cdirty=true;
 if(typeof draw==='function')draw(true);
}

function scheduleLiveUpdate(){
 clearTimeout(astroState.liveTimer);
 astroState.liveTimer=setTimeout(liveUpdateCanvas,45);
}

/* ---------- 6. 1-Click Starless + Stars Layer Separation ---------- */
function separateStarlessAndStars(){
 if(!ensureMasterFromCurrentCanvas()){notify('Open or stack an astrophotography image first');return}
 const im=renderAstroToImageData();
 if(!im)return;
 const w=im.width,h=im.height,src=im.data;
 const starless=new Uint8ClampedArray(src.length);
 const starsOnly=new Uint8ClampedArray(src.length);

 // Morphological opening approximation (radius 2 min-filter + box smooth) to isolate extended nebulosity from compact stars
 const tmp=new Float32Array(w*h*3);
 for(let y=0;y<h;y++){
  for(let x=0;x<w;x++){
   let mr=255,mg=255,mb=255;
   for(let dy=-2;dy<=2;dy++){
    const yy=clamp(y+dy,0,h-1);
    for(let dx=-2;dx<=2;dx++){
     const xx=clamp(x+dx,0,w-1);
     const q=(yy*w+xx)*4;
     if(src[q]<mr)mr=src[q];
     if(src[q+1]<mg)mg=src[q+1];
     if(src[q+2]<mb)mb=src[q+2];
    }
   }
   const p=(y*w+x)*3;
   tmp[p]=mr;tmp[p+1]=mg;tmp[p+2]=mb;
  }
 }
 // Smooth background slightly and subtract to isolate crisp star layer
 for(let y=0;y<h;y++){
  for(let x=0;x<w;x++){
   let sr=0,sg=0,sb=0,cnt=0;
   for(let dy=-1;dy<=1;dy++){
    const yy=clamp(y+dy,0,h-1);
    for(let dx=-1;dx<=1;dx++){
     const xx=clamp(x+dx,0,w-1);
     const p=(yy*w+xx)*3;
     sr+=tmp[p];sg+=tmp[p+1];sb+=tmp[p+2];cnt++;
    }
   }
   const q=(y*w+x)*4;
   const br=Math.min(src[q],Math.round(sr/cnt));
   const bg=Math.min(src[q+1],Math.round(sg/cnt));
   const bb=Math.min(src[q+2],Math.round(sb/cnt));
   starless[q]=br;starless[q+1]=bg;starless[q+2]=bb;starless[q+3]=255;
   const dr=Math.max(0,src[q]-br),dg=Math.max(0,src[q+1]-bg),db=Math.max(0,src[q+2]-bb);
   const a=Math.max(dr,dg,db);
   starsOnly[q]=dr;starsOnly[q+1]=dg;starsOnly[q+2]=db;starsOnly[q+3]=a>4?255:0;
  }
 }

 if(typeof pushU==='function'&&typeof window._totoneMakeCompleteUndo==='function'){
  pushU(window._totoneMakeCompleteUndo());
 }
 base.data.set(starless);
 const lcv=document.createElement('canvas');lcv.width=w;lcv.height=h;
 const ld=new ImageData(starsOnly,w,h);
 lcv.getContext('2d').putImageData(ld,0,0);
 if(typeof layers!=='undefined'){
  const l={cv:lcv,d:ld,o:null,lk:false,sh:null,ol:null,x:w/2,y:h/2,s:1,r:0,op:1,bm:'screen',fl:false,vis:true,cl:0,ct:0,cr:0,cb:0,name:'Stars (Screen)'};
  layers.push(l);
  if(typeof active!=='undefined')active=l;
  if(typeof refreshLayers==='function')refreshLayers();
 }
 if(typeof cdirty!=='undefined')cdirty=true;
 if(typeof draw==='function')draw(true);
 notify('Separated Starless Nebula (base) + Stars (Screen layer)!',2400);
}

/* ---------- 7. Built-In Synthetic Deep-Sky Stack Simulator (Instant Demo!) ---------- */
async function loadSampleDeepSkyStack(){
 const w=960,h=640,N=6;
 setProgress(8,'Generating 6 realistic drifted deep-sky sub-frames + satellite trail…');
 await nextTick();

 // Deterministic star catalog + glowing emission nebula + dust lanes
 let seed=1337;
 const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const starCat=[];
 const starCols=[[0.72,0.86,1.0],[0.95,0.97,1.0],[1.0,0.92,0.75],[1.0,0.76,0.52],[0.80,0.90,1.0]];
 for(let i=0;i<360;i++){
  const col=starCols[Math.floor(rand()*starCols.length)];
  starCat.push({
   x:rand()*w,y:rand()*h,
   r:0.9+Math.pow(rand(),3)*3.1,
   br:0.18+Math.pow(rand(),2.4)*1.3,
   col
  });
 }

 // Precompute true clean linear cosmic sky (nebula + stars)
 const truth=new Float32Array(w*h*3);
 for(let y=0;y<h;y++){
  const ny=y/h;
  for(let x=0;x<w;x++){
   const nx=x/w;
   // Diagonal Orion/Lagoon-inspired emission nebula cloud + core + dark dust lane
   const dx=(nx-0.50)*1.35,dy=(ny-0.46)*1.15;
   const d2=dx*dx+dy*dy;
   const wave=Math.sin(nx*11+ny*6)*0.12+Math.cos(nx*19-ny*14)*0.07;
   const neb=Math.exp(-d2*7.5)*(0.26+wave);
   const core=Math.exp(-((nx-0.48)**2*55+(ny-0.44)**2*70))*0.42;
   const dust=Math.exp(-Math.pow((nx-0.49)*2.4+(ny-0.48)*1.7-0.06,2)*28)*Math.exp(-d2*6);
   const mask=clamp(1-dust*0.72,0.18,1);
   const p=(y*w+x)*3;
   truth[p]=Math.max(0,(0.008+neb*0.78+core*0.82)*mask);
   truth[p+1]=Math.max(0,(0.009+neb*0.26+core*0.74)*mask);
   truth[p+2]=Math.max(0,(0.014+neb*0.58+core*1.00)*mask);
  }
 }
 // Render realistic Moffat-profile colored stars into truth
 for(const st of starCat){
  const rad=Math.ceil(st.r*4);
  const x0=Math.max(0,Math.floor(st.x-rad)),x1=Math.min(w-1,Math.ceil(st.x+rad));
  const y0=Math.max(0,Math.floor(st.y-rad)),y1=Math.min(h-1,Math.ceil(st.y+rad));
  for(let y=y0;y<=y1;y++){
   for(let x=x0;x<=x1;x++){
    const d2=(x-st.x)**2+(y-st.y)**2;
    const v=st.br/Math.pow(1+d2/(st.r*st.r),2.2);
    const p=(y*w+x)*3;
    truth[p]+=v*st.col[0];truth[p+1]+=v*st.col[1];truth[p+2]+=v*st.col[2];
   }
  }
 }

 astroState.lights=[];astroState.darks=[];astroState.flats=[];astroState.biases=[];
 // Create 6 realistic sub-frames with mounting drift, subtle rotation, city light-pollution gradient, Bayer green cast, sensor shot noise, hot pixels & a satellite trail on Frame 3!
 const drifts=[[0,0,0],[5.2,-3.4,0.006],[-4.8,4.1,-0.005],[8.5,2.6,0.009],[-3.2,-6.0,-0.007],[6.4,-4.5,0.004]];
 for(let k=0;k<N;k++){
  const [dx,dy,ang]=drifts[k];
  const warped=warpFrameBilinear(truth,w,h,{dx:-dx,dy:-dy,ang:-ang});
  for(let y=0;y<h;y++){
   const ny=y/h;
   for(let x=0;x<w;x++){
    const nx=x/w;
    const p=(y*w+x)*3;
    // Orange/green city light pollution dome rising from bottom-right + Bayer green bias + read noise
    const lp=(ny*ny*0.095+nx*ny*0.045);
    const n1=(rand()-0.5)*0.045,n2=(rand()-0.5)*0.045,n3=(rand()-0.5)*0.045;
    let r=Math.max(0,warped[p])+lp*1.15+n1;
    let g=Math.max(0,warped[p+1])+lp*1.08+0.012+n2;
    let b=Math.max(0,warped[p+2])+lp*0.62+n3;
    // Random hot pixel cosmic ray hits
    if(rand()<0.00035){r=0.95;g=0.2;b=0.2}
    // Bright diagonal Starlink satellite trail across Frame 3 (Kappa-Sigma will erase it!)
    if(k===2){
     const distToLine=Math.abs((y-h*0.18)-(x-w*0.1)*0.62);
     if(distToLine<2.2){
      const tr=(1-distToLine/2.2)*0.95;
      r+=tr;g+=tr;b+=tr;
     }
    }
    warped[p]=clamp(r,0,1);warped[p+1]=clamp(g,0,1);warped[p+2]=clamp(b,0,1);
   }
  }
  astroState.lights.push({name:`Orion_Sub_${String(k+1).padStart(2,'0')}.CR2`,w,h,data:warped});
 }

 renderFrameLists();
 // Set recommended initial deep-sky post-processing so the result pops immediately!
 astroState.params.bgRemove=85;
 astroState.params.scnr=80;
 astroState.params.arcsinh=18;
 astroState.params.blackPt=4;
 astroState.params.ghsD=28;
 astroState.params.haBoost=30;
 astroState.params.sat=22;
 syncAstroSliders();
 await runAstroStack();
}

/* ---------- 8. UI Wiring & Rendering ---------- */
function renderFrameLists(){
 const setCount=(id,n)=>{const el=$(id);if(el)el.textContent=String(n)};
 setCount('astro-cnt-lights',astroState.lights.length);
 setCount('astro-cnt-darks',astroState.darks.length);
 setCount('astro-cnt-flats',astroState.flats.length);
 setCount('astro-cnt-biases',astroState.biases.length);
 const list=$('astro-lights-list');
 if(list){
  if(!astroState.lights.length){
   list.innerHTML='<p class="note" style="margin:4px 0">Upload 2+ night sky exposures (RAW, JPG, PNG, TIFF) or click <strong>Try Sample Deep-Sky Stack</strong>.</p>';
  }else{
   list.innerHTML=astroState.lights.map((f,i)=>`
    <div class="astro-f-row">
     <span title="${f.name}">${i+1}. ${f.name}</span>
     <small>${f.w}×${f.h}</small>
     <button type="button" data-adel="${i}" aria-label="Remove frame">×</button>
    </div>
   `).join('');
   list.querySelectorAll('[data-adel]').forEach(b=>{
    b.addEventListener('click',()=>{
     astroState.lights.splice(Number(b.dataset.adel),1);
     renderFrameLists();
    });
   });
  }
 }
}

function syncAstroSliders(){
 const map=[
  ['astro-bg-rem','bgRemove','%'],
  ['astro-scnr','scnr','%'],
  ['astro-arcsinh','arcsinh','×'],
  ['astro-bp','blackPt','%'],
  ['astro-ghs-d','ghsD','%'],
  ['astro-ghs-sp','ghsSP','%'],
  ['astro-star-red','starReduce','%'],
  ['astro-ha','haBoost','%'],
  ['astro-sat','sat',''],
  ['astro-cnr','chromaNr','%']
 ];
 map.forEach(([id,key,unit])=>{
  const el=$(id);if(!el)return;
  el.value=String(astroState.params[key]);
  const out=el.nextElementSibling;
  if(out)out.textContent=astroState.params[key]+unit;
 });
 if($('astro-bg-neut'))$('astro-bg-neut').checked=!!astroState.params.bgNeutral;
 window._totoneSyncSliderFills?.();
}

async function handleCalibrationUpload(files,bucket){
 const arr=[...(files||[])];if(!arr.length)return;
 const refW=astroState.lights[0]?.w||0,refH=astroState.lights[0]?.h||0;
 setProgress(5,`Loading ${arr.length} ${bucket} frame${arr.length===1?'':'s'}…`);
 for(let i=0;i<arr.length;i++){
  setProgress(10+((i+1)/arr.length)*85,`Decoding ${arr[i].name} (${i+1}/${arr.length})…`);
  await nextTick();
  try{
   const fr=await decodeFrameToFloat32(arr[i],bucket==='lights'?(astroState.lights[0]?.w||0):refW,bucket==='lights'?(astroState.lights[0]?.h||0):refH);
   astroState[bucket].push(fr);
  }catch(err){console.warn('Frame decode skipped:',arr[i].name,err)}
 }
 setProgress(-1,`Loaded ${astroState.lights.length} Light, ${astroState.darks.length} Dark, ${astroState.flats.length} Flat, ${astroState.biases.length} Bias frames.`);
 renderFrameLists();
}

function wireAstroStudio(){
 $('astro-add-lights')?.addEventListener('click',()=>$('astro-lights-file')?.click());
 $('astro-lights-file')?.addEventListener('change',e=>{handleCalibrationUpload(e.target.files,'lights');e.target.value=''});
 $('astro-add-darks')?.addEventListener('click',()=>$('astro-darks-file')?.click());
 $('astro-darks-file')?.addEventListener('change',e=>{handleCalibrationUpload(e.target.files,'darks');e.target.value=''});
 $('astro-add-flats')?.addEventListener('click',()=>$('astro-flats-file')?.click());
 $('astro-flats-file')?.addEventListener('change',e=>{handleCalibrationUpload(e.target.files,'flats');e.target.value=''});
 $('astro-add-biases')?.addEventListener('click',()=>$('astro-biases-file')?.click());
 $('astro-biases-file')?.addEventListener('change',e=>{handleCalibrationUpload(e.target.files,'biases');e.target.value=''});

 $('astro-clear-frames')?.addEventListener('click',()=>{
  astroState.lights=[];astroState.darks=[];astroState.flats=[];astroState.biases=[];
  renderFrameLists();
  setProgress(-1,'Cleared all queued frames.');
 });
 $('astro-run-stack')?.addEventListener('click',runAstroStack);
 $('astro-sample-btn')?.addEventListener('click',loadSampleDeepSkyStack);
 $('astro-starless-btn')?.addEventListener('click',separateStarlessAndStars);
 $('astro-kappa')?.addEventListener('input',e=>{
  const o=e.target.nextElementSibling;if(o)o.textContent=Number(e.target.value).toFixed(1)+'σ';
 });

 const bind=(id,key,unit)=>{
  $(id)?.addEventListener('input',e=>{
   astroState.params[key]=Number(e.target.value);
   const o=e.target.nextElementSibling;if(o)o.textContent=e.target.value+unit;
   scheduleLiveUpdate();
  });
 };
 bind('astro-bg-rem','bgRemove','%');
 bind('astro-scnr','scnr','%');
 bind('astro-arcsinh','arcsinh','×');
 bind('astro-bp','blackPt','%');
 bind('astro-ghs-d','ghsD','%');
 bind('astro-ghs-sp','ghsSP','%');
 bind('astro-star-red','starReduce','%');
 bind('astro-ha','haBoost','%');
 bind('astro-sat','sat','');
 bind('astro-cnr','chromaNr','%');
 $('astro-bg-neut')?.addEventListener('change',e=>{
  astroState.params.bgNeutral=e.target.checked;
  scheduleLiveUpdate();
 });

 $('astro-auto-stretch')?.addEventListener('click',()=>{
  if(!ensureMasterFromCurrentCanvas()){notify('Open a night photo or run a stack first');return}
  astroState.params.bgRemove=78;
  astroState.params.bgNeutral=true;
  astroState.params.scnr=75;
  astroState.params.arcsinh=16;
  astroState.params.blackPt=4;
  astroState.params.ghsD=25;
  astroState.params.haBoost=25;
  astroState.params.sat=20;
  syncAstroSliders();
  liveUpdateCanvas();
  notify('Applied Auto Astro Stretch + Light Pollution Removal');
 });

 $('astro-reset-post')?.addEventListener('click',()=>{
  astroState.params={bgRemove:0,bgNeutral:true,scnr:0,arcsinh:1,blackPt:0,ghsD:0,ghsSP:18,starReduce:0,haBoost:0,sat:0,chromaNr:0};
  syncAstroSliders();
  liveUpdateCanvas();
  notify('Reset Astro post-processing');
 });

 renderFrameLists();
 syncAstroSliders();
}

window._totoneAstro={
 runStack:runAstroStack,
 loadSampleStack:loadSampleDeepSkyStack,
 separateStars:separateStarlessAndStars,
 resetMaster:()=>{astroState.master=null;astroState.bgModel=null;astroState.bgDirty=true}
};

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wireAstroStudio);
else wireAstroStudio();
})();
