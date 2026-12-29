// Can a crooked office that KNOWS which receipts will be audited choose many edits that cancel out?
import * as E from './lib.mjs';import{createHash}from'node:crypto';const{mk,issue,audit,lock,rec,ri,coef,MUL,L,B}=E;
const N=+process.argv[2],R=+process.argv[3],runs=+process.argv[4]||5;const t0=Date.now();let bal=0,edits=0,fp=0,solved=0,other=0;
const chain=l=>{let h=Buffer.alloc(32);for(let i=1;i<l.length;i++)h=createHash('sha256').update(h).update(l[i]).digest();return h.subarray(0,16).toString('hex');};
for(let t=0;t<runs;t++){const w=mk(N);const rs=[];for(let q=0;q<R;q++)rs.push(issue(w.bk,w.led,N-q));const lo=N-R; // entries every audited receipt covers
 const alt=[null];for(let i=1;i<=lo;i++){const p=Buffer.from(w.pl[i]);p[17]^=ri(1,255);p[18]^=ri(1,255);alt[i]=lock(w.bk,i,p);} // only 2 amount bytes differ
 const cols=[17,18,32,33,34,35,36,37,38,39],bits=R*B*cols.length*8;const words=Math.ceil((lo+1)/32);const M=Array.from({length:bits},()=>new Uint32Array(words));
 rs.forEach((r,q)=>{for(let b=0;b<B;b++){const c=coef(w.bk,r.n,b);for(let i=1;i<=lo;i++)cols.forEach((k,ci)=>{const v=MUL[c[i-1]<<8|(alt[i][k]^w.led[i][k])];for(let z=0;z<8;z++)if(v>>z&1)M[((q*B+b)*cols.length+ci)*8+z][i>>5]|=1<<(i&31);});}});
 let rk=0;const piv=[],isP=new Set();for(let c=1;c<=lo&&rk<bits;c++){let p=rk;while(p<bits&&!(M[p][c>>5]>>>(c&31)&1))p++;if(p==bits)continue;[M[p],M[rk]]=[M[rk],M[p]];for(let r=0;r<bits;r++)if(r!=rk&&M[r][c>>5]>>>(c&31)&1)for(let k=0;k<words;k++)M[r][k]^=M[rk][k];piv.push(c);isP.add(c);rk++;}
 const free=[];for(let c=1;c<=lo;c++)if(!isP.has(c))free.push(c);if(!free.length){continue;}solved++;const f=free[0],set=[f];for(let r=0;r<rk;r++)if(M[r][f>>5]>>>(f&31)&1)set.push(piv[r]);
 const l=[...w.led];set.forEach(i=>l[i]=alt[i]);edits+=set.length;const v=audit(w.bk,l,rs).v;v=='BALANCED'?bal++:other++;if(chain(w.led)!=chain(l))fp++;}
console.log(`book ${N}, office knows ${R} audited receipt(s): attack solvable ${solved}/${runs}, audit fooled into BALANCED ${bal}, avg entries altered ${solved?(edits/solved).toFixed(0):'-'}, caught by 16-byte fingerprint ${fp}/${solved}`,((Date.now()-t0)/1000).toFixed(1)+'s');
