import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8886'] = process.argv;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(500);
const set=(id,v)=>pg.evaluate((id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},id,v);
const open=async(t)=>{await pg.evaluate(()=>document.getElementById('addRecord').click());await w(400);await pg.evaluate(t=>document.querySelector(`#typeSeg [data-etype="${t}"]`).click(),t);await w(300);};
// expense tab: label + required
await open('expense');
console.log('EXP label:',await pg.evaluate(()=>document.querySelector('#titleWrap .lbl').textContent),'required:',await pg.evaluate(()=>document.getElementById('txTitle').required));
await set('txAmount','85');
await pg.evaluate(()=>{const s=document.getElementById('txChild');s.value='外食';s.dispatchEvent(new Event('change',{bubbles:true}))}); await w(200);
await pg.screenshot({path:'/tmp/bk/h/t-title-form.png'});
await pg.evaluate(()=>document.getElementById('entryForm').requestSubmit()); await w(600);
console.log('saved, dialog open?',await pg.evaluate(()=>document.getElementById('entryDialog').open));
const rec=()=>pg.evaluate(()=>Object.values(window.__fs).filter(v=>v&&v.type).map(v=>({type:v.type,title:v.title,child:v.categoryChild})));
console.log('DATA:',JSON.stringify(await rec()));
// day screen display
await pg.evaluate(()=>document.querySelector('[data-tab="day"]').click()); await w(400);
console.log('DAY row:',await pg.evaluate(()=>[...document.querySelectorAll('#dayContent .rrow .t')].map(e=>e.textContent).join(' | ')));
await pg.screenshot({path:'/tmp/bk/h/t-title-day.png'});
// records display
await pg.evaluate(()=>document.querySelector('[data-tab="records"]').click()); await w(400);
console.log('RECORDS row:',await pg.evaluate(()=>[...document.querySelectorAll('#recordsTable .rrow .t')].map(e=>e.textContent).join(' | ')));
// income still required
await open('income');
console.log('INC label:',await pg.evaluate(()=>document.querySelector('#titleWrap .lbl').textContent),'required:',await pg.evaluate(()=>document.getElementById('txTitle').required));
await set('txAmount','100');
await pg.evaluate(()=>document.getElementById('entryForm').requestSubmit()); await w(400);
console.log('income empty submit: dialog still open?',await pg.evaluate(()=>document.getElementById('entryDialog').open),'records:',(await rec()).length);
await pg.evaluate(()=>document.getElementById('entryDialog').close()); await w(200);
console.log('errs',errs); await b.close(); srv.close();
