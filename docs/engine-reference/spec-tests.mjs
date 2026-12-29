import * as E from './spec-engine.mjs';import crypto from 'node:crypto';
const {audit,LIT,FIX,rng,book,sample,editE,receipt,right}=E;
const [,,T,seed0='1',runs0]=process.argv;const r=rng(+seed0*7919+T.length*13+T.charCodeAt(1)*31);
const tally={};const add=(k)=>tally[k]=(tally[k]||0)+1;let wrong=0;const N=400;const t0=Date.now();const extra={};
function both(name,o,rec,want){for(const[m,opt]of[['lit',LIT],['fix',FIX]]){const v=audit(o.books,rec,o.kit,opt);if(!right(o,v))wrong++;const fs=(v.findings||[]).map(f=>f.n).sort((a,b)=>a-b).join();add(`${name}/${m}:${v.code}${want&&v.code==='CHANGED'?(fs===want?'=exact':'=WRONGSET'):''}${v.why?'('+v.why+')':''}`)}}
const runs=+(runs0||0);
if(T==='E1')for(let i=0;i<runs;i++){const o=book(N,r);const j=sample(r,1,N-1,1)[0];const n=sample(r,j+1,N,1)[0];o.books.set(j,editE(o.ents[j],r));both('E1',o,[receipt(o,n)],''+j)}
if(T==='E2')for(let i=0;i<runs;i++){const o=book(N,r);both('E2',o,[receipt(o,sample(r,2,N,1)[0])])}
if(T==='E3'||T==='E4'){const[d,k]=T==='E3'?[5,1]:[20,4];for(let i=0;i<runs;i++){const o=book(N,r);const rec=sample(r,d+60,N,k);const mn=Math.min(...rec);const del=sample(r,1,mn-1,d).sort((a,b)=>a-b);del.forEach(j=>o.books.delete(j));both(T,o,rec.map(n=>receipt(o,n)),del.join())}}
if(T==='E5')for(let i=0;i<runs;i++){const o=book(N,r);const ns=sample(r,2,N,3);const rec=ns.map(n=>receipt(o,n));const gfp=i%2?crypto.randomBytes(16):o.H[ns[0]-1].subarray(0,16);rec[0]=E.signPayload(o,o.ents[ns[0]],crypto.randomBytes(240),gfp);both(i%2?'E5 fp random':'E5 fp true',o,rec)}
if(T==='E6'||T==='E7'){const k=T==='E6'?120:80;const pc=[];for(let i=0;i<runs;i++){const o=book(N,r);const rec=sample(r,1,N,k).map(n=>receipt(o,n));const v=audit(new Map(),rec,o.kit,FIX);if(!right(o,v))wrong++;add(v.code);pc.push((v.findings||[]).length/N*100);if(1){add('lit:'+audit(new Map(),rec,o.kit,LIT).code)}}
 extra.mean=pc.reduce((a,b)=>a+b)/pc.length;extra.worst=Math.min(...pc);extra.full=pc.filter(x=>x===100).length}
if(T==='E8'||T==='E9')for(const d of T==='E8'?[2,3,4]:[5,8])for(let i=0;i<runs;i++){const o=book(N,r);const n=sample(r,d+1,N,1)[0];const ed=sample(r,1,n-1,d).sort((a,b)=>a-b);ed.forEach(j=>o.books.set(j,editE(o.ents[j],r)));both(T+' d='+d,o,[receipt(o,n)],ed.join())}
if(T==='E10')for(let i=0;i<runs;i++){const o=book(N,r);const ns=sample(r,20,N,2);const x=sample(r,1,Math.min(...ns)-1,4);x.slice(0,2).forEach(j=>o.books.set(j,editE(o.ents[j],r)));x.slice(2).forEach(j=>o.books.delete(j));both('E10',o,ns.map(n=>receipt(o,n)),x.sort((a,b)=>a-b).join())}
if(T==='E12')for(const M of[31,36,40,50,60,70,72])for(let i=0;i<40;i++){const o=book(M,r);const ns=[...new Set([0,1,2,3,4,5,6,7,8,9].map(i=>Math.round(M-i*(M-1)/10)))];const rec=ns.map(n=>receipt(o,n));for(const[m,opt]of[['lit',LIT],['fix',FIX]]){const v=audit(new Map(),rec,o.kit,opt);if(!right(o,v))wrong++;add(`N=${M}/${m}:${v.code}${(v.findings||[]).length===M?'=full':'=partial'}`)}}
if(T==='E13'){const pick=(n)=>n;for(let i=0;i<runs;i++){
  // edit at time A, then more receipts, audit old+new
  let o=book(60,r);const j=sample(r,5,50,1)[0];o.books.set(j,editE(o.ents[j],r));for(let q=0;q<40;q++)E.append(o,E.rndE(r));
  const old=sample(r,j+1,60,2),nw=sample(r,61,100,2);
  both('edit; old+new',o,[...old,...nw].map(n=>receipt(o,n)),''+j);
  both('edit; 1 new',o,[receipt(o,nw[0])],''+j);
  both('edit; own+old+new',o,[j,...old,...nw].map(n=>receipt(o,n)),''+j);
  both('edit; own only',o,[receipt(o,j)],''+j);
  both('edit; own + 1 earlier',o,[j,j-1].map(n=>receipt(o,n)),''+j);
  // newest receipt before edited entry
  both('edit beyond newest receipt',o,[receipt(o,j-1)],''+j);
  // two edits, own of one scanned
  {const p=book(60,r);const[a,b]=sample(r,5,40,2).sort((x,y)=>x-y);p.books.set(a,editE(p.ents[a],r));p.books.set(b,editE(p.ents[b],r));both('2 edits; own of one + later',p,[a,50].map(n=>receipt(p,n)),[a,b].join())}
  // deletion, mixed
  o=book(60,r);const d=sample(r,5,50,1)[0];o.books.delete(d);for(let q=0;q<40;q++)E.append(o,E.rndE(r));
  const od=sample(r,d+1,60,1),nd=sample(r,61,100,2);
  both('delete; old+new',o,[...od,...nd].map(n=>receipt(o,n)),''+d);both('delete; own+old+new',o,[d,...od,...nd].map(n=>receipt(o,n)),''+d);both('delete; own only',o,[receipt(o,d)],''+d);
  // 7,8 deleted w/ one receipt
  o=book(60,r);sample(r,1,50,8).forEach(x=>o.books.delete(x));both('8 deleted,1 receipt',o,[receipt(o,60)]);
  // deleted entry both under and above newest receipt
  o=book(60,r);o.books.delete(10);o.books.delete(55);both('del 10 and 55, receipt 40',o,[receipt(o,40)],'10');
  // delete last entry only
  o=book(60,r);o.books.delete(60);both('del newest, receipt 60 (own)',o,[receipt(o,60)],'60');both('del newest, receipt 59',o,[receipt(o,59)]);
  // T7: tampered software: victim's receipt true; log and books carry altered entry
  {const p=book(40,r);const v=receipt(p,20);const alt=editE(p.ents[20],r);const q=E.newOffice();q.bookId=p.bookId;q.seed=p.seed;q.priv=p.priv;q.k=p.kit.k0;q.kit=p.kit;for(let x=1;x<=40;x++){const e=E.decode(x===20?alt:p.ents[x]);E.append(q,e)}
   for(const[m,opt]of[['lit',LIT],['fix',FIX]]){const z=audit(q.books,[v,receipt(q,30),receipt(q,35)],p.kit,opt);const f=(z.findings||[]).find(f=>f.n===20);add(`T7 own+2 altered later/${m}:${z.code}${z.why?'('+z.why+')':''} orig=${f?(f.orig.equals(p.ents[20])?'TRUE':f.orig.equals(alt)?'ALTERED':'other'):'-'}`)}
   // wiped books, same
   for(const[m,opt]of[['lit',LIT],['fix',FIX]]){const z=audit(q.books,[receipt(p,25),receipt(q,30),receipt(q,35)],p.kit,opt);add(`T7 old25+new30,35/${m}:${z.code}${z.why?'('+z.why+')':''}`)}}
 }}
if(T==='DEMO'){for(let i=0;i<runs;i++){const o=book(30,r);E.append(o,{time:1767001000,member:7,type:1,paise:500000,label:'Judge'});for(let q=0;q<5;q++)E.append(o,E.rndE(r));
  const e=E.decode(o.ents[31]);e.paise=50000;const sav=new Map(o.books);o.books.set(31,E.encode(e));
  for(const n of[32,33,36])both('edit31; receipt '+n,o,[receipt(o,n)],'31');both('edit31; receipt 31',o,[receipt(o,31)],'31');both('edit31; receipt 30',o,[receipt(o,30)],'31');
  o.books.delete(31);both('del31; receipt 32',o,[receipt(o,32)],'31');
  const ns=[0,1,2,3,4,5,6,7,8,9].map(i=>Math.round(36-i*35/10));extra.ten=ns.join();const ten=ns.map(n=>receipt(o,n));
  const W={...o,books:new Map()};
  for(let k=1;k<=10;k++)for(const[m,opt]of[['lit',LIT],['fix',FIX]]){const v=audit(W.books,ten.slice(0,k),o.kit,opt);if(!right(o,v))wrong++;add(`wipe ${k} rcpts/${m}:${v.code} ${opt===FIX?(v.findings||[]).length:''}`)}
  // forged with valid signature, garbled blocks
  const forge=(n,falseOwn)=>E.signPayload(o,falseOwn?E.encode({...E.decode(o.ents[n]),paise:100}):o.ents[n],crypto.randomBytes(240),crypto.randomBytes(16));
  const chk=(name,bk,rec)=>{for(const[m,opt]of[['lit',LIT],['fix',FIX]]){const v=audit(bk,rec,o.kit,opt);add(`${name}/${m}:${v.code}${v.why?'('+v.why+')':''}${right(o,v)?'':' WRONG VALUE RESTORED'}`)}};
  chk('forged+2 honest, books wiped',W.books,[forge(34,false),receipt(o,36),receipt(o,33)]);
  chk('forged false own+2 honest, books wiped',W.books,[forge(34,true),receipt(o,36),receipt(o,33)]);
  chk('ten+forged false own, books wiped',W.books,[...ten,forge(34,true)]);
  chk('forged+2 honest, books good',sav,[forge(34,false),receipt(o,36),receipt(o,33)]);
  chk('forged false own+2 honest, books good',sav,[forge(34,true),receipt(o,36),receipt(o,33)]);
  {const b=new Map(sav);b.set(31,E.encode(e));chk('forged+2 honest, 31 edited',b,[forge(34,false),receipt(o,36),receipt(o,33)]);}
  // false own only, true blocks
  chk('false own entry, true blocks, +36, books good',sav,[E.signPayload(o,E.encode({...E.decode(o.ents[33]),paise:100}),E.blocksFor(o,33),o.H[32].subarray(0,16)),receipt(o,36),receipt(o,35)]);
  chk('false own entry, true blocks ALONE, books good',sav,[E.signPayload(o,E.encode({...E.decode(o.ents[33]),paise:100}),E.blocksFor(o,33),o.H[32].subarray(0,16))]);
 }}
console.log(T,'seed',seed0,JSON.stringify(tally,null,1),'wrong',wrong,JSON.stringify(extra),((Date.now()-t0)/1000).toFixed(1)+'s');
