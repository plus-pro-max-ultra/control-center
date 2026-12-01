import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8902'] = process.argv;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(500);
// seed: expense 85 (meal 早餐), income 5000, advance 450, budget 餐飲 1000
const set=(id,v)=>pg.evaluate((id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},id,v);
const open=async(t)=>{await pg.evaluate(()=>document.getElementById('addRecord').click());await w(400);if(t)await pg.evaluate(t=>document.querySelector(`#typeSeg [data-etype="${t}"]`).click(),t);await w(300);};
const save=async()=>{await pg.evaluate(()=>document.getElementById('entryForm').requestSubmit());await w(600);};
await open(); await set('txAmount','85'); await save();               // meal expense default
await open('income'); await set('txAmount','5000'); await save();
await open('advance'); await set('txAmount','450'); await save();
// budget
await pg.evaluate(()=>document.querySelector('[data-tab="budget"]').click()); await w(500);
await pg.evaluate(()=>document.getElementById('addBudget').click()); await w(400);
await set('bAmount','1000');
await pg.evaluate(()=>document.getElementById('budgetForm').requestSubmit()); await w(700);
// HOME checks
await pg.evaluate(()=>document.querySelector('[data-tab="day"]').click()); await w(600);
console.log('HERO:',await pg.evaluate(()=>document.getElementById('dayHero').textContent+'|'+document.getElementById('dayHero').className+'|unit:'+document.getElementById('dayUnit').textContent));
console.log('BUDGETSTRIP:',await pg.evaluate(()=>document.getElementById('budgetStrip').innerText.replace(/\n/g,' ')));
console.log('BUDGETSTRIP-HTML:',await pg.evaluate(()=>document.getElementById('budgetStrip').querySelector('b.num')?.outerHTML||'none'));
console.log('RECVSTRIP:',await pg.evaluate(()=>document.getElementById('recvStrip').innerText.replace(/\n/g,' ')));
console.log('RECVSTRIP-HTML:',await pg.evaluate(()=>document.getElementById('recvStrip').querySelector('.v')?.outerHTML||'none'));
console.log('MEAL:',await pg.evaluate(()=>document.querySelector('#mealList .mealcell:not(.empty) .amt')?.textContent||'none'));
console.log('OTHERROWS:',await pg.evaluate(()=>[...document.querySelectorAll('#otherList .rrow .amount')].map(e=>e.textContent+'|'+e.className).join(' ; ')));
await pg.screenshot({path:'t-dollar-home.png'});
// RECORDS
await pg.evaluate(()=>document.querySelector('[data-tab="records"]').click()); await w(500);
console.log('RECS:',await pg.evaluate(()=>[...document.querySelectorAll('#recordsContent .rrow .amount, #recList .rrow .amount')].map(e=>e.textContent).join(' | ')||document.querySelector('#records').innerText.slice(0,200)));
await pg.screenshot({path:'t-dollar-records.png'});
// ANALYSIS
await pg.evaluate(()=>document.querySelector('[data-tab="report"]')?.click()||document.querySelector('[data-tab="analysis"]')?.click()); await w(600);
console.log('REPORT:',await pg.evaluate(()=>document.getElementById('reportContent').innerText.replace(/\n/g,' | ').slice(0,400)));
await pg.screenshot({path:'t-dollar-report.png'});
// RECEIVABLES
await pg.evaluate(()=>document.querySelector('[data-tab="more"]')?.click()); await w(400);
await pg.evaluate(()=>{[...document.querySelectorAll('[data-tab="receivables"],[data-view="receivables"]')][0]?.click()}); await w(600);
console.log('RECVPAGE:',await pg.evaluate(()=>document.getElementById('recvList').innerText.replace(/\n/g,' | ')));
console.log('RECVTOTAL:',await pg.evaluate(()=>document.getElementById('recvTotal').textContent+'|'+document.getElementById('recvUnit').textContent));
// BUDGET page
await pg.evaluate(()=>document.querySelector('[data-tab="budget"]').click()); await w(500);
console.log('BUDGETPAGE:',await pg.evaluate(()=>document.getElementById('budget').innerText.replace(/\n/g,' | ').slice(0,300)));
console.log('errs',errs); await b.close(); srv.close();
