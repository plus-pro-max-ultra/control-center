import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8862'] = process.argv;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(500);
await pg.evaluate(()=>document.querySelector('[data-tab="settings"]').click()); await w(400);
const count=()=>pg.evaluate(()=>document.querySelectorAll('#categoryList [data-catdel]').length);
const n0=await count();
const btn=await pg.$('#categoryList [data-catdel]'); await btn.tap(); await w(400);
await pg.evaluate(()=>document.getElementById('confirmCancel').click()); await w(300);
console.log('after cancel: before',n0,'after',await count(),'dialogOpen',await pg.evaluate(()=>document.getElementById('confirmDialog').open));
// deleteTx path: open a record then delete via entry dialog
console.log('errs',errs); await b.close(); srv.close();
