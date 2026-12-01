import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8891'] = process.argv;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(500);
const set=(id,v)=>pg.evaluate((id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},id,v);
const open=async(t)=>{await pg.evaluate(()=>document.getElementById('addRecord').click());await w(400);if(t)await pg.evaluate(t=>document.querySelector(`#typeSeg [data-etype="${t}"]`).click(),t);await w(300);};
const save=async()=>{await pg.evaluate(()=>document.getElementById('entryForm').requestSubmit());await w(600);};
const recs=()=>pg.evaluate(()=>Object.values(window.__fs).filter(v=>v&&v.type).map(v=>({type:v.type,title:v.title,child:v.categoryChild})));
// 1 expense empty
await open('expense'); await set('txAmount','85');
await pg.evaluate(()=>{const s=document.getElementById('txChild');s.value='外食';s.dispatchEvent(new Event('change',{bubbles:true}))}); await save();
// 2 income empty
await open('income'); await set('txAmount','5000'); await save();
// 3 advance empty (應記款, default 新增/代墊)
await open('advance'); await set('txAmount','450'); await set('initialDate','2026-12-01');
await pg.evaluate(()=>{const e=document.getElementById('initialDate');e.dispatchEvent(new Event('change',{bubbles:true}))}); await save();
// 4 income WITH title
await open('income'); await set('txAmount','200'); await set('txTitle','獎金'); await save();
console.log('DATA:',JSON.stringify(await recs()));
console.log('required attr gone:',await pg.evaluate(()=>!document.getElementById('txTitle').required));
// day + records display
await pg.evaluate(()=>document.querySelector('[data-tab="day"]').click()); await w(400);
console.log('DAY:',await pg.evaluate(()=>[...document.querySelectorAll('#otherList .rrow .t')].map(e=>e.textContent).join(' | ')));
await pg.evaluate(()=>document.querySelector('[data-tab="records"]').click()); await w(400);
console.log('RECORDS:',await pg.evaluate(()=>[...document.querySelectorAll('#recordsTable .rrow .t')].map(e=>e.textContent).join(' | ')));
await pg.screenshot({path:'/tmp/bk/h/t-title3-records.png'});
// receivables shows advance fallback
await pg.evaluate(()=>document.querySelector('[data-tab="receivables"]').click()); await w(400);
console.log('RECV:',await pg.evaluate(()=>[...document.querySelectorAll('#recvList .rrow .t')].map(e=>e.textContent).join(' | ')));
// settle flow still works (title-less): open settle for the advance
await open('advance');
await pg.evaluate(()=>document.querySelector('#loanModeTiles [data-tile="settle"]').click()); await w(400);
console.log('SETTLE pick shows:',await pg.evaluate(()=>[...document.getElementById('txLoanPick').options].map(o=>o.textContent).join(' | ')));
await set('txAmount','100'); await set('txDate','2026-12-01');
await pg.evaluate(()=>document.getElementById('txDate').dispatchEvent(new Event('change',{bubbles:true}))); await save();
console.log('after settle errs?',errs.length, 'rec count:', (await recs()).length);
console.log('errs',errs); await b.close(); srv.close();
