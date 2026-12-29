import * as E from './spec-engine.mjs';import crypto from 'node:crypto';import{writeFileSync}from'node:fs';
const bookId=Buffer.from('01020304','hex'),k0=Buffer.from([...Array(32).keys()]),seed=Buffer.from([...Array(32).keys()].map(x=>x+32));
const priv=crypto.createPrivateKey({key:Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),seed]),format:'der',type:'pkcs8'}),pub=crypto.createPublicKey(priv);
const o=E.newOffice();Object.assign(o,{bookId,k:k0,priv,seed:E.coefSeed(bookId),kit:{bookId,k0,pub}});
const ents=[];for(let i=1;i<=8;i++){const e={time:1798761600+i*60,member:1000+i,type:1,paise:i*50000,label:i==3?'सीता':'Test '+i};ents.push({n:i,...e});E.append(o,e);}
const p=E.receipt(o,8);
// second, independent computation: Web Crypto plus bitwise field multiplication
const s=crypto.webcrypto.subtle,te=new TextEncoder(),cat=(...a)=>new Uint8Array(Buffer.concat(a.map(x=>Buffer.from(x))));const sha=async(...a)=>new Uint8Array(await s.digest('SHA-256',cat(...a)));
const mul=(a,b)=>{let r=0;while(b){if(b&1)r^=a;a<<=1;if(a&256)a^=0x11d;b>>=1;}return r;};const ctr=async(k,iv,d)=>new Uint8Array(await s.encrypt({name:'AES-CTR',counter:iv,length:64},await s.importKey('raw',k,'AES-CTR',false,['encrypt']),d));
let k=new Uint8Array(k0),h=new Uint8Array(32);const L=[null];let own;
for(const e of ents){k=await sha(te.encode('r'),k);const b=new Uint8Array(32),v=new DataView(b.buffer);v.setUint32(0,e.n);v.setUint32(4,e.time);v.setUint32(8,e.member);b[12]=e.type;v.setUint16(13,Math.floor(e.paise/2**32));v.setUint32(15,e.paise>>>0);b.set(te.encode(e.label),19);
 const mk=await s.importKey('raw',await sha(te.encode('DEADINK-v1-mac'),k),{name:'HMAC',hash:'SHA-256'},false,['sign']);const tag=new Uint8Array(await s.sign('HMAC',mk,b)).slice(0,8);L.push(await ctr(await sha(te.encode('DEADINK-v1-enc'),k),new Uint8Array(16),cat(b,tag)));if(e.n<8)h=await sha(h,L[e.n]);own=b;}
const cs=await sha(te.encode('DEADINK-v1-coef'),bookId);const bl=new Uint8Array(240);let row0;for(let b=0;b<6;b++){const iv=new Uint8Array(16);iv[3]=8;iv[4]=b;const c=await ctr(cs,iv,new Uint8Array(7));if(!b)row0=c;for(let j=1;j<8;j++)for(let q=0;q<40;q++)bl[b*40+q]^=mul(c[j-1],L[j][q]);}
const body=cat([1],bookId,own,bl,h.slice(0,16));const sk=await s.importKey('pkcs8',Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),seed]),'Ed25519',false,['sign']);const full=cat(body,new Uint8Array(await s.sign('Ed25519',sk,body)));
const same=Buffer.compare(Buffer.from(full),p)===0;console.log('two independent computations agree byte for byte:',same,'length',p.length);const hex=x=>Buffer.from(x).toString('hex');
if(same)writeFileSync('test-vectors.json',JSON.stringify({note:'Test keys only. Never use them for real data.',bookId:hex(bookId),k0:hex(k0),ed25519Seed:hex(seed),ed25519PublicKey:pub.export({format:'jwk'}).x,entries:ents,expected:{entry3:hex(E.encode(ents[2])),locked1:hex(L[1]),locked3:hex(L[3]),coefficientsReceipt8Block0:hex(row0),receipt8Block0:hex(bl.slice(0,40)),receipt8Fingerprint:hex(h.slice(0,16)),receipt8Payload:hex(full)}},null,1));
