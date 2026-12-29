import { createCipheriv, createHash, createHmac, randomBytes } from 'node:crypto';
export const B=6, P=32, T=8, L=P+T;
const EXP=new Uint8Array(512), LOG=new Uint8Array(256); let x=1;
for(let i=0;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=0x11d;} for(let i=255;i<512;i++)EXP[i]=EXP[i-255];
export const MUL=new Uint8Array(65536); for(let a=1;a<256;a++)for(let b=1;b<256;b++)MUL[a<<8|b]=EXP[LOG[a]+LOG[b]];
export const inv=a=>EXP[255-LOG[a]];
const Z=Buffer.alloc(1<<14);
const ks=(key,iv,n)=>createCipheriv('aes-256-ctr',key,iv).update(Z.subarray(0,n));
export const axpy=(dst,d0,src,s0,n,c)=>{if(!c)return;const h=c<<8;for(let i=0;i<n;i++)dst[d0+i]^=MUL[h|src[s0+i]];};
export function book(){const seed=randomBytes(32),k0=randomBytes(32);return{seed,k0,keys:[k0]};}
export function key(bk,i){while(bk.keys.length<=i)bk.keys.push(createHash('sha256').update('r').update(bk.keys.at(-1)).digest());return bk.keys[i];}
export function rec(i,amt,member=1000+i*7%9000){const p=Buffer.alloc(P);p.writeUInt32BE(i,0);p.writeUInt32BE(1798000000+i*977,4);p.writeUInt32BE(member,8);p[12]=1;p.writeUIntBE(amt,13,6);p.write('Member '+member,19,13);return p;}
export function lock(bk,i,p){const k=key(bk,i);const t=createHmac('sha256',k).update('t').update(p).digest().subarray(0,T);const c=Buffer.concat([p,t]);const s=ks(k,Buffer.alloc(16),L);for(let j=0;j<L;j++)c[j]^=s[j];return c;}
export function unlock(bk,i,c){const k=key(bk,i);const s=ks(k,Buffer.alloc(16),L);const m=Buffer.from(c);for(let j=0;j<L;j++)m[j]^=s[j];const p=m.subarray(0,P);const t=createHmac('sha256',k).update('t').update(p).digest().subarray(0,T);return t.equals(m.subarray(P))?p:null;}
export function coef(bk,n,b){const iv=Buffer.alloc(16);iv.writeUInt32BE(n,0);iv[4]=b;return ks(bk.seed,iv,n-1);} // entries 1..n-1
export function issue(bk,led,n){const bl=[];for(let b=0;b<B;b++){const c=coef(bk,n,b),o=new Uint8Array(L);for(let i=1;i<n;i++)if(led[i])axpy(o,0,led[i],0,L,c[i-1]);bl.push(o);}return{n,bl,own:led[n]};}
// syndromes: rows m x L, plus coefficient accessor
export function synd(bk,led,rs){const C=[],S=[];for(const r of rs)for(let b=0;b<B;b++){const c=coef(bk,r.n,b),s=Uint8Array.from(r.bl[b]);for(let i=1;i<r.n;i++)if(led[i])axpy(s,0,led[i],0,L,c[i-1]);C.push(c);S.push(s);}return{C,S};}
// Metzner-Kapturowski style: left-null-space of S tests membership of h_j in colspace(S)
export function locate(C,S,N){const m=S.length;const A=S.map((s,i)=>{const r=new Uint8Array(L+m);r.set(s);r[L+i]=1;return r;});let rk=0;
 for(let c=0;c<L&&rk<m;c++){let p=rk;while(p<m&&!A[p][c])p++;if(p==m)continue;[A[p],A[rk]]=[A[rk],A[p]];const iv=inv(A[rk][c]);for(let k=0;k<L+m;k++)A[rk][k]=MUL[iv<<8|A[rk][k]];for(let r=0;r<m;r++)if(r!=rk&&A[r][c])axpy(A[r],0,A[rk],0,L+m,A[r][c]);rk++;}
 const cand=[];if(rk&&rk<m)for(let j=1;j<=N;j++){let any=false,ok=true;for(let i=0;i<m;i++)if(C[i][j-1])any=true;if(!any)continue;for(let r=rk;r<m&&ok;r++){let v=0;for(let i=0;i<m;i++)v^=MUL[A[r][L+i]<<8|(C[i][j-1]||0)];if(v)ok=false;}if(ok)cand.push(j);}
 return{rk,cand};}
// solve for unknown entry set U. returns {val: Map, consistent}
export function solve(C,S,U){const m=S.length,u=U.length,W=u+L;const A=S.map((s,i)=>{const r=new Uint8Array(W);for(let k=0;k<u;k++)r[k]=C[i][U[k]-1]||0;r.set(s,u);return r;});
 let rk=0;const piv=[];for(let c=0;c<u&&rk<m;c++){let p=rk;while(p<m&&!A[p][c])p++;if(p==m)continue;[A[p],A[rk]]=[A[rk],A[p]];const iv=inv(A[rk][c]);if(iv!=1)for(let k=c;k<W;k++)A[rk][k]=MUL[iv<<8|A[rk][k]];for(let r=0;r<m;r++)if(r!=rk&&A[r][c])axpy(A[r],c,A[rk],c,W-c,A[r][c]);piv.push(c);rk++;}
 let consistent=true;for(let r=rk;r<m;r++)for(let k=u;k<W;k++)if(A[r][k]){consistent=false;break;}
 const ps=new Set(piv),free=[];for(let c=0;c<u;c++)if(!ps.has(c))free.push(c);const val=new Map();
 for(let r=0;r<rk;r++)if(free.every(f=>!A[r][f]))val.set(U[piv[r]],A[r].slice(u));return{val,consistent,rk};}
export function audit(bk,led,rs){const N=Math.max(...rs.map(r=>r.n))-1;const gaps=[];for(let i=1;i<=N;i++)if(!led[i])gaps.push(i);
 const{C,S}=synd(bk,led,rs);const m=S.length;
 if(gaps.length){const s=solve(C,S,gaps);if(!s.consistent)return{v:'CONTRADICTION_OR_EDIT'};const out=[...s.val].map(([i,c])=>[i,unlock(bk,i,c)]);if(out.some(([,p])=>!p))return{v:'BADTAG'};return{v:s.val.size==gaps.length?'RESTORED':'NEED_MORE',out};}
 const{rk,cand}=locate(C,S,N);if(!rk)return{v:'BALANCED'};if(rk>=m-1)return{v:'NEED_MORE',rk};if(cand.length<rk)return{v:'CONTRADICTION',rk};if(cand.length>rk)return{v:'NEED_MORE',rk};
 const s=solve(C,S,cand);if(!s.consistent||s.val.size!=cand.length)return{v:'CONTRADICTION',rk};const out=[];for(const[i,d]of s.val){const c=Buffer.from(led[i]);for(let k=0;k<L;k++)c[k]^=d[k];const p=unlock(bk,i,c);if(!p)return{v:'CONTRADICTION',rk,tag:1};out.push([i,p]);}return{v:'EDITED',out};}
export const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
export function pick(a,b,k){const s=new Set();while(s.size<k)s.add(ri(a,b));return[...s].sort((p,q)=>p-q);}
export function mk(N){const bk=book(),pl=[null],led=[null];for(let i=1;i<=N;i++){pl[i]=rec(i,ri(1,500)*10000);led[i]=lock(bk,i,pl[i]);}return{bk,pl,led,N};}
