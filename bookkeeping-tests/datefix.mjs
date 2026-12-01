import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8942'] = process.argv;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(500);
const set=(id,v)=>pg.evaluate((id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},id,v);
const val=(id)=>pg.evaluate(id=>document.getElementById(id).value,id);
const open=async(t)=>{await pg.evaluate(()=>document.getElementById('addRecord').click());await w(400);if(t)await pg.evaluate(t=>document.querySelector(`#typeSeg [data-etype="${t}"]`).click(),t);await w(300);};
const save=async()=>{await pg.evaluate(()=>document.getElementById('entryForm').requestSubmit());await w(700);};
const dump=()=>pg.evaluate(()=>Object.values(window.__fs).filter(v=>v&&v.type).map(v=>({type:v.type,meal:v.quickMeal||'',eventDate:v.eventDate,moves:(v.cashMovements||[]).map(m=>m.kind+':'+m.date)})));

// 1) 三餐 past: open meal, change date -> initialDate follows
await open(); await set('txAmount','50'); await set('txDate','2026-11-26');
console.log('1 meal: initialWrap hidden?',await pg.evaluate(()=>document.getElementById('initialWrap').classList.contains('hidden')),'initialDate follows:',await val('initialDate'));
await save();
// 2) expense future
await open('expense'); await set('txAmount','100'); await set('txDate','2026-12-20');
console.log('2 expense: initialDate follows:',await val('initialDate'));
await save();
// 3) income past + override payment date AFTER event date (manual)
await open('income'); await set('txAmount','200'); await set('txDate','2026-11-25'); await set('initialDate','2026-11-27');
console.log('3 income: event 11/25, manual initialDate:',await val('initialDate'));
await save();
// 4) income again: manual initialDate then change event date -> initialDate must NOT follow
await open('income'); await set('txAmount','220'); await set('initialDate','2026-11-01'); await set('txDate','2026-11-25');
console.log('4 income: manual first then event change, initialDate stays:',await val('initialDate'));
await save();
// 5) advance past: event date change -> initialDate follows (the reported bug)
await open('advance'); await set('txAmount','300'); await set('txDate','2026-11-20');
console.log('5 advance: initialDate follows:',await val('initialDate'));
await save();
// 6) settle the advance with past settle date
await pg.evaluate(()=>document.querySelector('[data-tab="receivables"]')?.click()||0); await w(400);
await pg.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent==='新增收款');b.click()}); await w(500);
await set('settleAmount','100'); await set('settleDate','2026-11-22');
await pg.evaluate(()=>document.getElementById('settleForm').requestSubmit()); await w(700);
console.log(JSON.stringify(await dump()));
console.log('errs',errs); await b.close(); srv.close();
