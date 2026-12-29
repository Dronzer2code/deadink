import crypto from 'node:crypto';
// GF(2^8) 0x11D
export const EXP=new Uint8Array(512),LOG=new Uint8Array(256);
{let x=1;for(let i=0;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=0x11d}for(let i=255;i<512;i++)EXP[i]=EXP[i-255]}
export const MUL=new Uint8Array(65536);
for(let a=1;a<256;a++)for(let b=1;b<256;b++)MUL[a<<8|b]=EXP[LOG[a]+LOG[b]];
export const inv=a=>EXP[255-LOG[a]];
export function axpy(d,doff,s,soff,c,len){if(!c)return;const o=c<<8;for(let i=0;i<len;i++)d[doff+i]^=MUL[o|s[soff+i]]}
export const sha=(...p)=>{const h=crypto.createHash('sha256');for(const x of p)h.update(x);return h.digest()};
const Z16=Buffer.alloc(16);
export function encode(e){const b=Buffer.alloc(32);b.writeUInt32BE(e.n,0);b.writeUInt32BE(e.time,4);b.writeUInt32BE(e.member,8);b[12]=e.type;b.writeUIntBE(e.paise,13,6);
 let l='';let n=0;for(const ch of e.label||''){const k=Buffer.byteLength(ch);if(n+k>13)break;l+=ch;n+=k}b.write(l,19,'utf8');return b}
export function decode(b){let z=b.subarray(19,32);let k=z.length;while(k&&z[k-1]===0)k--;return{n:b.readUInt32BE(0),time:b.readUInt32BE(4),member:b.readUInt32BE(8),type:b[12],paise:b.readUIntBE(13,6),label:z.subarray(0,k).toString()}}
export const ratchet=k=>sha('r',k);
export function keysFrom(k0,N){const ks=[null];let k=k0;for(let i=1;i<=N;i++){k=ratchet(k);ks.push(k)}return ks}
export function lock(k,ent){const tag=crypto.createHmac('sha256',sha('DEADINK-v1-mac',k)).update(ent).digest().subarray(0,8);
 const c=crypto.createCipheriv('aes-256-ctr',sha('DEADINK-v1-enc',k),Z16);return c.update(Buffer.concat([ent,tag]))}
export function unlock(k,lk){const c=crypto.createCipheriv('aes-256-ctr',sha('DEADINK-v1-enc',k),Z16);const p=c.update(lk);const ent=p.subarray(0,32);
 const tag=crypto.createHmac('sha256',sha('DEADINK-v1-mac',k)).update(ent).digest().subarray(0,8);return tag.equals(p.subarray(32,40))?ent:null}
export const coefSeed=bookId=>sha('DEADINK-v1-coef',bookId);
export function coefRow(seed,n,b){const iv=Buffer.alloc(16);iv.writeUInt32BE(n,0);iv[4]=b;return n<2?Buffer.alloc(0):crypto.createCipheriv('aes-256-ctr',seed,iv).update(Buffer.alloc(n-1))}
export function chain(locked){let h=Buffer.alloc(32);const H=[h];for(let j=1;j<locked.length;j++){h=sha(h,locked[j]);H.push(h)}return H}
export function newOffice(seedBuf){const bookId=crypto.randomBytes(4),k0=crypto.randomBytes(32);const {publicKey,privateKey}=crypto.generateKeyPairSync('ed25519');
 return{bookId,k:k0,locked:[null],h:Buffer.alloc(32),H:[Buffer.alloc(32)],priv:privateKey,seed:coefSeed(bookId),books:new Map(),kit:{bookId,k0,pub:publicKey},ents:[null]}}
export function blocksFor(o,n){const B=Buffer.alloc(240);for(let b=0;b<6;b++){const c=coefRow(o.seed,n,b);for(let j=1;j<n;j++)axpy(B,b*40,o.locked[j],0,c[j-1],40)}return B}
export function signPayload(o,ent,B,fp){const p=Buffer.concat([Buffer.from([1]),o.bookId,ent,B,fp]);return Buffer.concat([p,crypto.sign(null,p,o.priv)])}
// append only; receipt materialised lazily (same result, log is append-only)
export function append(o,e){const n=o.locked.length;const ent=encode({...e,n});o.k=ratchet(o.k);const L=lock(o.k,ent);o.locked.push(L);o.h=sha(o.h,L);o.H.push(o.h);o.ents.push(ent);o.books.set(n,ent);return n}
export function receipt(o,n){return signPayload(o,o.ents[n],blocksFor(o,n),o.H[n-1].subarray(0,16))}
export function parse(p,kit){if(p.length!==357||p[0]!==1)return{err:'NOT_A_RECEIPT'};if(!p.subarray(1,5).equals(kit.bookId))return{err:'WRONG_BOOK'};
 if(!crypto.verify(null,p.subarray(0,293),kit.pub,p.subarray(293)))return{err:'BAD_SIGNATURE'};
 const ent=p.subarray(5,37);return{n:ent.readUInt32BE(0),ent,B:p.subarray(37,277),fp:p.subarray(277,293)}}
// Gauss-Jordan on rows: Array of Uint8Array width w, pivots over first u columns
export function rref(rows,u,w){const piv=[];let r=0;for(let c=0;c<u&&r<rows.length;c++){let p=r;while(p<rows.length&&!rows[p][c])p++;if(p===rows.length)continue;[rows[r],rows[p]]=[rows[p],rows[r]];
 const R=rows[r],iv=inv(R[c]);if(iv!==1){const o=iv<<8;for(let k=c;k<w;k++)R[k]=MUL[o|R[k]]}
 for(let i=0;i<rows.length;i++)if(i!==r&&rows[i][c]){const o=rows[i][c]<<8,D=rows[i];for(let k=c;k<w;k++)D[k]^=MUL[o|R[k]]}piv.push(c);r++}return piv}
/* opt.fp: 'literal' = every Fingerprint must match, unresolved => mismatch; 'known' = only receipts whose earlier entries are all known
   opt.own4: true => step 4 with own-entry finding gives CHANGED rather than literal BALANCED
   opt.ownGuard: true => solved value of an entry conflicting with a presented own entry => CONTRADICTION */
export const LIT={fp:'literal',own4:false,ownGuard:false,partial:false}, FIX={fp:'known',own4:true,ownGuard:true,partial:true};
export function audit(books,payloads,kit,opt=FIX){
 const rejected=[],R=[];const seen=new Set();
 for(const p of payloads){const x=parse(p,kit);if(x.err){rejected.push(x.err);continue}const id=p.toString('latin1');if(seen.has(id)){rejected.push('DUPLICATE');continue}seen.add(id);R.push(x)}
 const out=(code,x={})=>({code,rejected,...x});
 if(!R.length)return out('NONE');
 R.sort((a,b)=>a.n-b.n);
 const N=Math.max(...R.map(r=>r.n)),empty=books.size===0;
 const T=Math.max(N,...books.keys(),0);
 const ks=keysFrom(kit.k0,T);
 const cur=new Array(T+1).fill(null);for(const[n,e]of books)cur[n]=e;
 const find=new Map();const own=new Map();
 for(const r of R){if(own.has(r.n)&&!own.get(r.n).equals(r.ent))return out('CONTRADICTION',{why:'two own entries'});own.set(r.n,r.ent);
  if(!cur[r.n]||!cur[r.n].equals(r.ent)){find.set(r.n,{n:r.n,kind:books.has(r.n)?'edited':'missing',orig:Buffer.from(r.ent),src:'own'});cur[r.n]=r.ent}}
 const L=new Array(T+1).fill(null);for(let i=1;i<=T;i++)if(cur[i])L[i]=lock(ks[i],cur[i]);
 const m=6*R.length,seed=coefSeed(kit.bookId);const C=[],S=[];
 for(const r of R)for(let b=0;b<6;b++){const c=coefRow(seed,r.n,b);const s=Buffer.from(r.B.subarray(b*40,b*40+40));for(let j=1;j<r.n;j++)if(L[j])axpy(s,0,L[j],0,c[j-1],40);C.push(c);S.push(s)}
 const covered=N-1;
 const fpCheck=(LL)=>{let bad=0,skip=0;const mx=N-1;let h=Buffer.alloc(32),i=0,ok=true;for(const r of R){while(i<r.n-1){i++;if(!LL[i]){ok=false}else if(ok)h=sha(h,LL[i])}
   if(!ok){skip++;continue}if(!h.subarray(0,16).equals(r.fp))bad++}return{bad,skip}};
 const wit=j=>R.filter(r=>r.n>j).length;
 const finish=(code,x={})=>{const f=[...find.values()].sort((a,b)=>a.n-b.n);f.forEach(z=>z.w=wit(z.n));return out(code,{findings:f,covered,...x})};
 const missing=[];for(let j=1;j<=N;j++)if(!L[j])missing.push(j);
 const zero=S.every(s=>s.every(v=>!v));
 const conclude=(LL,unres)=>{const f=fpCheck(LL);
   if(f.bad||(opt.fp==='literal'&&f.skip))return finish('CONTRADICTION',{why:'fp',f});
   if(empty)return finish('REBUILT',{recovered:find.size,total:N,still:unres});
   if(unres.length)return finish(opt.partial?'NEED_MORE_RECEIPTS':'CHANGED',{why:'unresolved missing',still:unres});
   return finish('CHANGED')};
 if(zero&&!missing.some(j=>j<N)){const f=fpCheck(L);if(f.bad)return finish('NEED_MORE_RECEIPTS',{why:'FINGERPRINT_MISMATCH'});
   if(find.size&&opt.own4)return empty?finish('REBUILT',{recovered:find.size,total:N,still:[]}):finish('CHANGED');return finish('BALANCED')}
 if(missing.length){const u=missing.length;const rows=C.map((c,i)=>{const x=new Uint8Array(u+40);for(let k=0;k<u;k++)x[k]=missing[k]-1<c.length?c[missing[k]-1]:0;x.set(S[i],u);return x});
  const piv=rref(rows,u,u+40);let ok=true;for(let i=piv.length;i<rows.length&&ok;i++)for(let k=u;k<u+40;k++)if(rows[i][k]){ok=false;break}
  if(ok){const LL=L.slice(),got=[];let tags=true;
   for(let i=0;i<piv.length;i++){let free=false;for(let k=piv[i]+1;k<u;k++)if(rows[i][k]){free=true;break}if(free)continue;const j=missing[piv[i]];const lk=Buffer.from(rows[i].subarray(u));const e=unlock(ks[j],lk);if(!e||e.readUInt32BE(0)!==j){tags=false;break}got.push([j,e,lk])}
   if(tags){for(const[j,e,lk]of got){LL[j]=lk;find.set(j,{n:j,kind:'missing',orig:Buffer.from(e),src:'solve'})}
     const g=new Set(got.map(x=>x[0]));return conclude(LL,missing.filter(j=>!g.has(j)))}}}
 // step 6
 // left null space of S via rref of [S | I]
 const rows=S.map((s,i)=>{const x=new Uint8Array(40+m);x.set(s);x[40+i]=1;return x});const piv=rref(rows,40,40+m);const r=piv.length;
 if(r>=m-1)return finish('NEED_MORE_RECEIPTS',{why:'rank',r,m});
 const nul=rows.slice(r).map(x=>x.subarray(40));const sus=[];
 for(let j=1;j<N;j++){let ok=true;for(const v of nul){let a=0;for(let i=0;i<m;i++){const c=C[i];if(j-1<c.length&&v[i])a^=MUL[v[i]<<8|c[j-1]]}if(a){ok=false;break}}if(ok)sus.push(j)}
 if(sus.length<r)return finish('CONTRADICTION',{why:'suspects<r',r,sus});
 if(sus.length>r)return finish('NEED_MORE_RECEIPTS',{why:'suspects>r',r,sus});
 {const u=r;const rw=C.map((c,i)=>{const x=new Uint8Array(u+40);for(let k=0;k<u;k++)x[k]=sus[k]-1<c.length?c[sus[k]-1]:0;x.set(S[i],u);return x});const pv=rref(rw,u,u+40);
  if(pv.length<u)return finish('NEED_MORE_RECEIPTS',{why:'singular'});for(let i=u;i<rw.length;i++)for(let k=u;k<u+40;k++)if(rw[i][k])return finish('CONTRADICTION',{why:'inconsistent'});
  const LL=L.slice();const add=[];for(let i=0;i<u;i++){const j=sus[i];const lk=Buffer.from(rw[i].subarray(u));if(L[j])for(let k=0;k<40;k++)lk[k]^=L[j][k];const e=unlock(ks[j],lk);if(!e||e.readUInt32BE(0)!==j)return finish('CONTRADICTION',{why:'tag',j});
   if(opt.ownGuard&&own.has(j)&&!own.get(j).equals(e))return finish('CONTRADICTION',{why:'own entry disagrees',j});
   LL[j]=lk;add.push([j,e])}
  for(const[j,e]of add)find.set(j,{n:j,kind:books.has(j)?'edited':'missing',orig:Buffer.from(e),src:'solve'});
  return conclude(LL,missing.filter(j=>!LL[j]))}}
// test helpers
export function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
export const names=['Asha','Ravi','Meena','Kamala','सीता','Imran'];
export const rndE=r=>({time:1767000000+Math.floor(r()*1e7),member:1+Math.floor(r()*5000),type:1,paise:(1+Math.floor(r()*10000))*100,label:names[Math.floor(r()*6)]});
export function book(N,r){const o=newOffice();for(let i=0;i<N;i++)append(o,rndE(r));return o}
export function editE(ent,r){const e=decode(ent);const old=e.paise;do{e.paise=(1+Math.floor(r()*10000))*100}while(e.paise===old);return encode(e)}
export function sample(r,lo,hi,k){const a=[];for(let i=lo;i<=hi;i++)a.push(i);for(let i=0;i<k;i++){const j=i+Math.floor(r()*(a.length-i));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,k)}
export const right=(o,v)=>(v.findings||[]).every(f=>f.orig.equals(o.ents[f.n]));
