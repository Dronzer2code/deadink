import QR from 'qrcode';import sharp from 'sharp';import jsqr from 'jsqr';import{randomBytes}from'node:crypto';import{readFileSync}from'node:fs';
import{readBarcodes,prepareZXingModule}from'zxing-wasm/reader';prepareZXingModule({overrides:{wasmBinary:readFileSync('node_modules/zxing-wasm/dist/reader/zxing_reader.wasm').buffer},fireImmediately:false});
const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';const b32=b=>{let o='',v=0,n=0;for(const x of b){v=(v<<8|x)&0xfffff;n+=8;while(n>=5){o+=A[v>>(n-5)&31];n-=5;}}if(n)o+=A[v<<(5-n)&31];return o;};
const ec=process.argv[2],t0=Date.now(),K=+process.argv[3]||25;const out=[];
for(const ppm of [+process.argv[4]]){let z=0,j=0,zt=0,ver;for(let k=0;k<K;k++){const s='https://deadink.example/receipt#'+'';const pay=b32(randomBytes(345));const seg=[{data:Buffer.from(s),mode:'byte'},{data:pay,mode:'alphanumeric'}];const q=QR.create(seg,{errorCorrectionLevel:ec});ver=q.version;
 const big=await QR.toBuffer(seg,{errorCorrectionLevel:ec,margin:4,scale:8});const mods=q.modules.size+8,w=Math.round(mods*ppm);const ang=(Math.random()*16-8),sh=(Math.random()*.16-.08);
 let im=await sharp(big).affine([1,sh,sh/2,1],{background:'#fff'}).rotate(ang,{background:'#e8e4dc'}).toBuffer();const meta=await sharp(im).metadata();const f=w/(mods*8);
 im=await sharp(im).resize(Math.round(meta.width*f)).extend({top:60,bottom:60,left:60,right:60,background:'#d8d4cc'}).blur(Math.max(.3,ppm*.28)).linear(.62,52).jpeg({quality:72}).toBuffer();
 const{data,info}=await sharp(im).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let i=0;i<data.length;i+=4){const n=(Math.random()-.5)*36;data[i]=Math.max(0,Math.min(255,data[i]+n));data[i+1]=Math.max(0,Math.min(255,data[i+1]+n));data[i+2]=Math.max(0,Math.min(255,data[i+2]+n));}
 const id={data:new Uint8ClampedArray(data),width:info.width,height:info.height};const a=performance.now();try{const r=await readBarcodes(id,{formats:['QRCode'],tryHarder:true,maxNumberOfSymbols:1});if(r[0]?.text===s+pay)z++;}catch(e){if(!k)console.error(String(e).slice(0,200));}zt+=performance.now()-a;}
 out.push(`V${ver}-${ec} ${ppm}px/module: zxing ${z}/${K} (${(zt/K).toFixed(0)}ms)`);}
console.log(out.join('\n'),((Date.now()-t0)/1000).toFixed(1)+'s');
