import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8961'] = process.argv;
const L = await import(path.resolve(root,'js/ledger.js'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const ymd=L.toISODate(new Date()); const seed={};
const inc=L.buildTransaction({type:'income',date:ymd,title:'薪水',total:L.parseAmount('2000'),categoryParent:'工作收入',categoryChild:'薪資',paymentMethod:'現金'},undefined);
seed['users/u1/transactions/i1']={...inc,createdAt:new Date().toISOString()};
const exp=L.buildTransaction({type:'expense',date:ymd,title:'午餐',total:L.parseAmount('300'),categoryParent:'餐飲',categoryChild:'外食',paymentMethod:'現金',initialDate:ymd},undefined);
seed['users/u1/transactions/e1']={...exp,createdAt:new Date().toISOString()};
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
await pg.evaluateOnNewDocument(s=>{window.__fs=JSON.parse(s);},JSON.stringify(seed));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(600);
// --- Bug 1: analysis colors
await pg.evaluate(()=>document.querySelector('[data-tab="report"]').click()); await w(500);
console.log('REPORT COLORS:',await pg.evaluate(()=>[...document.querySelectorAll('#reportContent .amount, #reportContent .hero-num, #reportContent .num')].map(e=>{const cs=getComputedStyle(e);return (e.textContent.trim().slice(0,18)||'?')+' | cls='+e.className+' | color='+cs.color;}).filter((v,i,a)=>a.indexOf(v)===i)));
await pg.screenshot({path:'/tmp/bk/h/t-report.png'});
// --- Bug 2: delete button event path
await pg.evaluate(()=>{window.__log=[];window.confirm=(m)=>{window.__log.push('CONFIRM:'+m.slice(0,30));return true;};
  document.addEventListener('click',e=>window.__log.push('click:'+(e.target.tagName+'.'+e.target.className).slice(0,40)),true);
  ['pointerdown','pointerup','touchstart','touchend'].forEach(t=>document.addEventListener(t,e=>window.__log.push(t+':'+(e.target.tagName+'.'+e.target.className).slice(0,40)),true));});
await pg.evaluate(()=>document.querySelector('[data-tab="settings"]').click()); await w(500);
const tap=async(sel)=>{const r=await pg.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};},sel);if(!r)return ['NO-ELEM '+sel];await pg.touchscreen.tap(r.x,r.y);await w(400);return await pg.evaluate(()=>window.__log.splice(0));};
console.log('CATEDIT TAP:',JSON.stringify(await tap('[data-catedit]')));await w(300);await pg.evaluate(()=>{document.getElementById('catEditDialog')?.close();window.__log=[];});
console.log('CATDEL TAP:',JSON.stringify(await tap('[data-catdel]')));
// records delete
await pg.evaluate(()=>document.querySelector('[data-tab="records"]').click()); await w(500);
console.log('RECDEL TAP:',JSON.stringify(await tap('[data-delete]')));
console.log('errs',errs); await b.close(); srv.close();
