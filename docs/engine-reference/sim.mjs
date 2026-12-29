import * as E from './lib.mjs';
const {mk,issue,audit,lock,rec,ri,pick,solve,synd,unlock,B,L}=E;const N=400;const sc=process.argv[2],arg=process.argv[3];const t0=Date.now();const tally={};const add=k=>tally[k]=(tally[k]||0)+1;
const edit=(w,led,i)=>{led[i]=lock(w.bk,i,rec(i,ri(1,500)*10000+100));};
const okOut=(w,r,set)=>r.out&&r.out.length==set.length&&r.out.every(([i,p])=>p&&p.equals(w.pl[i]))&&set.every(i=>r.out.some(o=>o[0]==i));
const runs=(k,f)=>{for(let t=0;t<k;t++)f();};
if(sc=='edit1')runs(600,()=>{const w=mk(N);const n=ri(2,N),r=[issue(w.bk,w.led,n)];const j=ri(1,n-1),l=[...w.led];edit(w,l,j);const a=audit(w.bk,l,r);add(a.v=='EDITED'&&okOut(w,a,[j])?'OK':a.v);});
if(sc=='clean')runs(600,()=>{const w=mk(N);add(audit(w.bk,w.led,[issue(w.bk,w.led,ri(2,N))]).v);});
if(sc=='del')runs(150,()=>{const[k,q]=arg.split(',').map(Number);const w=mk(N);const ns=pick(N/2,N,q),r=ns.map(n=>issue(w.bk,w.led,n));const d=pick(1,ns[0]-1,k),l=[...w.led];d.forEach(i=>l[i]=null);const a=audit(w.bk,l,r);add(a.v=='RESTORED'&&okOut(w,a,d)?'OK':a.v);});
if(sc=='editk')runs(300,()=>{const[k,q]=arg.split(',').map(Number);const w=mk(N);const ns=pick(N/2,N,q),r=ns.map(n=>issue(w.bk,w.led,n));const d=pick(1,ns[0]-1,k),l=[...w.led];d.forEach(i=>edit(w,l,i));const a=audit(w.bk,l,r);add(a.v=='EDITED'?(okOut(w,a,d)?'OK':'WRONG_ANSWER'):a.v);});
if(sc=='false')runs(300,()=>{const w=mk(N);const ns=pick(2,N,3),r=ns.map(n=>issue(w.bk,w.led,n));const f=r[ri(0,2)];if(arg=='random')f.bl=f.bl.map(b=>b.map(()=>ri(0,255)));else{const l=[...w.led];edit(w,l,ri(1,f.n-1));f.bl=issue(w.bk,l,f.n).bl;}const pos=r.indexOf(f)==2?' (false one is newest)':'';add(audit(w.bk,w.led,r).v+pos);});
if(sc=='split')runs(300,()=>{const w=mk(N);const at=ri(150,300),j=ri(1,100),l=[...w.led];edit(w,l,j);const r=[issue(w.bk,w.led,ri(101,at)),issue(w.bk,l,ri(at+1,N))];add('old+new receipts together: '+audit(w.bk,l,r).v);const o=audit(w.bk,l,[r[0]]);add('old alone: '+(o.v=='EDITED'&&okOut(w,o,[j])?'OK':o.v));add('new alone: '+audit(w.bk,l,[r[1]]).v);});
if(sc=='shift')runs(60,()=>{const w=mk(N);const n=ri(200,N),r=issue(w.bk,w.led,n),j=ri(1,n-1);const pl=w.pl.filter((_,i)=>i!=j);/* books renumbered */let hit=[];const C=[];for(let b=0;b<B;b++)C.push(E.coef(w.bk,n,b));
 // suffix/prefix sums: records before gap keep position, after gap go back up by one
 const same=[],up=[];for(let i=1;i<n;i++){const q=pl[i]?Buffer.from(pl[i]):null;if(q){const a=Buffer.from(q);a.writeUInt32BE(i,0);same[i]=lock(w.bk,i,a);}const u=pl[i-1];if(u){const a=Buffer.from(u);a.writeUInt32BE(i,0);up[i]=lock(w.bk,i,a);}}
 const S=r.bl.map(b=>Uint8Array.from(b));for(let i=2;i<n;i++)for(let b=0;b<B;b++)E.axpy(S[b],0,up[i],0,L,C[b][i-1]);
 for(let g=1;g<n;g++){const s=solve(C,S,[g]);if(s.consistent&&s.val.size){const p=unlock(w.bk,g,s.val.get(g));if(p)hit.push([g,p]);}if(g+1<n)for(let b=0;b<B;b++){E.axpy(S[b],0,same[g],0,L,C[b][g-1]);E.axpy(S[b],0,up[g+1],0,L,C[b][g]);}}
 add(hit.length==1&&hit[0][0]==j&&hit[0][1].equals(w.pl[j])?'OK':'hits '+hit.length);});
if(sc=='wipe'){const[f,n,k]=arg.split(',').map(Number);const res=[];for(let t=0;t<k&&Date.now()-t0<50000;t++){const w=mk(n);const q=Math.round(f*n);const ns=pick(1,n,q);const rs=ns.map(i=>issue(w.bk,w.led,i));const l=Array(n+1).fill(null);ns.forEach(i=>l[i]=w.led[i]);const top=Math.max(...ns);const use=rs.filter(r=>r.n>1);const{C,S}=synd(w.bk,l,use);const U=[];for(let i=1;i<top;i++)if(!l[i])U.push(i);const s=solve(C,S,U);let ok=q;for(const[i,c]of s.val){const p=unlock(w.bk,i,c);if(p&&p.equals(w.pl[i]))ok++;else add('BAD');}res.push(ok/n);}
 res.sort((a,b)=>a-b);tally.runs=res.length;tally.mean=(res.reduce((a,b)=>a+b)/res.length).toFixed(4);tally.min=res[0].toFixed(3);tally.p5=res[Math.floor(res.length*.05)].toFixed(3);tally.full=res.filter(v=>v==1).length;}
console.log(sc,arg||'',JSON.stringify(tally),((Date.now()-t0)/1000).toFixed(1)+'s');
