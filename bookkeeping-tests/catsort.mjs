import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8885'] = process.argv;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(500);
await pg.evaluate(()=>document.querySelector('[data-tab="settings"]').click()); await w(400);
const list=()=>pg.evaluate(()=>[...document.querySelectorAll('#categoryList .catsec')].map(sec=>sec.querySelector('.catsec-t').textContent+':'+[...sec.querySelectorAll('.catgroup')].map(g=>g.querySelector('.catgroup-h .t').textContent+'['+[...g.querySelectorAll('.catrow .t')].map(x=>x.textContent).join(',')+']').join(' ')));
const settingsDoc=()=>pg.evaluate(()=>{const k=Object.keys(window.__fs).find(k=>k.includes('settings'));return k?window.__fs[k].categories.map(c=>c.type+'/'+c.parent+'/'+c.child):null});
console.log('INITIAL:',JSON.stringify(await list()));
// child move: 便當 (c2, second kid of 餐飲) up -> becomes first
await pg.evaluate(()=>document.querySelector('#categoryList [data-catup="c2"]').click()); await w(300);
console.log('AFTER c2 up:',JSON.stringify(await list()));
// parent move: 進修 group up (was 2nd expense parent) -> before 餐飲
await pg.evaluate(()=>document.querySelector('#categoryList [data-pup][data-pparent="進修"]').click()); await w(300);
const after=await list(); console.log('AFTER 進修 up:',JSON.stringify(after));
console.log('PERSISTED:',JSON.stringify(await settingsDoc()));
// entry picker follows: parents order in 支出 entry
await pg.evaluate(()=>document.getElementById('addRecord').click()); await w(400);
await pg.evaluate(()=>document.querySelector('#typeSeg [data-etype="expense"]').click()); await w(300);
console.log('PICKER parents:',await pg.evaluate(()=>[...document.getElementById('txParent').options].map(o=>o.value).join(',')));
await pg.evaluate(()=>{const s=document.getElementById('txParent');s.value='餐飲';s.dispatchEvent(new Event('change',{bubbles:true}))}); await w(250);
console.log('PICKER kids(餐飲):',await pg.evaluate(()=>[...document.getElementById('txChild').options].map(o=>o.value).join(',')));
await pg.evaluate(()=>document.getElementById('entryDialog').close()); await w(200);
// boundary disabled states
console.log('BOUNDARY:',await pg.evaluate(()=>{const first=document.querySelector('#categoryList [data-pup]');const rows=[...document.querySelectorAll('#categoryList .catrow')];return JSON.stringify({firstParentUpDisabled:first.disabled,firstKidUp:rows[0].querySelector('[data-catup]').disabled})}));
await pg.evaluate(()=>document.querySelector('[data-tab="settings"]').click()); await w(300);
await pg.evaluate(()=>document.getElementById('categoryList').scrollIntoView()); await w(200);
await pg.screenshot({path:'/tmp/bk/h/t-catsort.png'});
console.log('errs',errs); await b.close(); srv.close();
