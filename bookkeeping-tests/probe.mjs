import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8962'] = process.argv;
const L = await import(path.resolve(root,'js/ledger.js'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const ymd=L.toISODate(new Date()); const seed={};
const exp=L.buildTransaction({type:'expense',date:ymd,title:'午餐',total:L.parseAmount('300'),categoryParent:'餐飲',categoryChild:'外食',paymentMethod:'現金',initialDate:ymd},undefined);
seed['users/u1/transactions/e1']={...exp,createdAt:new Date().toISOString()};
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
await pg.evaluateOnNewDocument(s=>{window.__fs=JSON.parse(s);},JSON.stringify(seed));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(600);
await pg.evaluate(()=>document.querySelector('[data-tab="records"]').click()); await w(400);
console.log('DELETE ELEMS:',await pg.evaluate(()=>[...document.querySelectorAll('[data-delete]')].map(e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {vis:cs.display+'/'+cs.visibility,rect:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)].join(','),hit:hit?hit.tagName+'.'+hit.className:'null'};})));
// entry dialog deleteTx
await pg.evaluate(()=>document.querySelector('#recordsTable [data-open]').click()); await w(500);
console.log('DELETETX:',await pg.evaluate(()=>{const e=document.getElementById('deleteTx');const r=e.getBoundingClientRect();const cs=getComputedStyle(e);const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {hidden:e.closest('.hidden')?'IN-HIDDEN':'visible',vis:cs.display+'/'+cs.visibility,rect:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)].join(','),hit:hit?hit.tagName+'.'+(hit.className||''):'null',onclickBound: typeof e.onclick==='function'};}));
console.log('errs',errs); await b.close(); srv.close();
