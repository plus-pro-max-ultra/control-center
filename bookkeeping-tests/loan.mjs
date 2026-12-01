import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8901'] = process.argv;
const L = await import(path.resolve(root,'js/ledger.js'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const ymd=L.toISODate(new Date()); const seed={};
// legacy advance record (old data) 400, one receipt 100
const old=L.buildTransaction({type:'advance',date:ymd,title:'舊代墊',total:L.parseAmount('400'),categoryParent:'餐飲',categoryChild:'外食',paymentMethod:'現金',initialDate:ymd},undefined);
old.cashMovements.push({date:ymd,kind:'receipt',amountMinor:L.parseAmount('100'),paymentMethod:'現金'});
seed['users/u1/transactions/old1']={...old,createdAt:new Date().toISOString()};
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
await pg.evaluateOnNewDocument(s=>{window.__fs=JSON.parse(s);},JSON.stringify(seed));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(500);
const set=(id,v)=>pg.evaluate((id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));},id,v);
const open=async()=>{await pg.evaluate(()=>document.querySelector('[data-tab="records"]').click());await w(200);await pg.evaluate(()=>document.getElementById('addRecord').click());await w(400);await pg.evaluate(()=>document.querySelector('#typeSeg [data-etype="advance"]').click());await w(300);};
const save=async()=>{await pg.evaluate(()=>document.getElementById('entryForm').requestSubmit());await w(500);};
const recs=()=>pg.evaluate(()=>Object.entries(window.__fs).filter(([k])=>k.includes('/transactions/')).map(([k,v])=>({id:k.split('/').pop(),t:v.type,title:v.title,amt:v.amountMinor/100,cash:(v.cashMovements||[]).map(m=>m.kind+':'+m.amountMinor/100)})));
// 1 new advance
await open(); await set('txLoanDir','advance'); await set('txAmount','500'); await set('txTitle','代買票'); await pg.screenshot({path:'/tmp/bk/h/loan-new-advance.png'}); console.log('prev1',await pg.evaluate(()=>document.getElementById('previewBox').textContent)); await save();
// 2 new owed
await open(); await set('txLoanDir','owed'); await set('txAmount','300'); await set('txTitle','朋友付晚餐'); console.log('prev2',await pg.evaluate(()=>document.getElementById('previewBox').textContent)); await save();
console.log(JSON.stringify(await recs()));
// 3 settle owed partially (100)
await open(); await set('txLoanDir','owed'); await set('txLoanMode','settle'); await w(200);
console.log('pick',await pg.evaluate(()=>[...document.getElementById('txLoanPick').options].map(o=>o.textContent)), 'amt', await pg.evaluate(()=>document.getElementById('txAmount').value));
await set('txAmount','100'); await pg.screenshot({path:'/tmp/bk/h/loan-settle.png'}); console.log('prev3',await pg.evaluate(()=>document.getElementById('previewBox').textContent)); await save();
// 4 settle legacy advance (300 left) partially 200
await open(); await set('txLoanDir','advance'); await set('txLoanMode','settle'); await w(200);
console.log('pick4',await pg.evaluate(()=>[...document.getElementById('txLoanPick').options].map(o=>o.textContent)));
await pg.evaluate(()=>{const s=document.getElementById('txLoanPick');s.value=[...s.options].find(o=>o.textContent.includes('舊代墊')).value;s.dispatchEvent(new Event('change',{bubbles:true}))}); await set('txAmount','200'); await save();
// over-settle error
await open(); await set('txLoanDir','owed'); await set('txLoanMode','settle'); await set('txAmount','999'); await save(); console.log('over err',await pg.evaluate(()=>document.getElementById('entryError').textContent));
await pg.evaluate(()=>document.getElementById('entryDialog').close());
const R=await recs(); console.log(JSON.stringify(R));
const all=await pg.evaluate(()=>Object.entries(window.__fs).filter(([k])=>k.includes('/transactions/')).map(([k,v])=>v));
const f=ymd.slice(0,8)+'01', t=ymd.slice(0,8)+'31';
for(const mode of ['cash','accounting']){const r=L.computeReport(all,{from:f,to:t,mode});console.log(mode,JSON.stringify({income:r.income/100,expense:r.expense/100,recovered:r.recovered/100,advanced:r.advanced/100,net:r.net/100}));}
console.log('recv',L.receivables(all).totalMinor/100,'pay',L.payables(all).totalMinor/100);
await pg.evaluate(()=>document.querySelector('[data-tab="receivables"]').click()); await w(400); await pg.screenshot({path:'/tmp/bk/h/loan-recv.png'}); console.log('hero',await pg.evaluate(()=>document.getElementById('recvTotal').textContent+' | '+document.getElementById('recvCount').textContent)); await pg.evaluate(()=>document.querySelector('[data-tab="day"]').click()); await w(400); console.log('strip',await pg.evaluate(()=>document.getElementById('recvStrip').textContent.trim())); await pg.screenshot({path:'/tmp/bk/h/loan-day.png'});
console.log('errs',errs); await b.close(); srv.close();
