import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8910'] = process.argv;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(500);
await pg.evaluate(()=>document.querySelector('[data-tab="settings"]').click()); await w(500);
const order=()=>pg.evaluate(()=>[...document.querySelectorAll('#categoryList .catsec')].map(sec=>sec.dataset.type+':'+[...sec.querySelectorAll('.catgroup')].map(g=>g.querySelector('.catgroup-h .t').textContent+'['+[...g.querySelectorAll('.catrow .t')].map(r=>r.textContent).join(',')+']').join(' ')).join(' | '));
const storeOrder=()=>pg.evaluate(()=>{const k=Object.keys(window.__fs).filter(x=>x.includes('settings'))[0];return window.__fs[k].categories.map(c=>`${c.type}/${c.parent}/${c.child}`).join(' | ')});
console.log('NORMAL: handles visible?',await pg.evaluate(()=>getComputedStyle(document.querySelector('.draghandle')).display), '| 編輯 btn?',await pg.evaluate(()=>!!document.querySelector('[data-catedit]')), '| arrows?',await pg.evaluate(()=>!!document.querySelector('.movebtn,[data-catup],[data-pup]')));
await pg.screenshot({path:'t-dnd-normal.png'});
console.log('BEFORE:',await order());
// enter reorder
await pg.evaluate(()=>document.getElementById('catReorderBtn').click()); await w(400);
console.log('REORDER: btn label',await pg.evaluate(()=>document.getElementById('catReorderBtn').textContent),'| handle display',await pg.evaluate(()=>getComputedStyle(document.querySelector('.draghandle')).display),'| touch-action',await pg.evaluate(()=>getComputedStyle(document.querySelector('.draghandle')).touchAction),'| rowbtns display',await pg.evaluate(()=>getComputedStyle(document.querySelector('#categoryList .rowbtns')).display));
await pg.screenshot({path:'t-dnd-reorder.png'});
// mouse drag: first expense child down one
const h1=await pg.evaluate(()=>{const h=document.querySelector('.catsec[data-type="expense"] .catrow .draghandle');const r=h.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
const r2=await pg.evaluate(()=>{const rows=document.querySelectorAll('.catsec[data-type="expense"] .catgroup .catrow');const r=rows[1].getBoundingClientRect();return{y:r.y+r.height/2}});
await pg.mouse.move(h1.x,h1.y); await pg.mouse.down(); for(let i=1;i<=8;i++) await pg.mouse.move(h1.x, h1.y+(r2.y+10-h1.y)*i/8); await pg.mouse.up(); await w(600);
console.log('AFTER MOUSE DRAG:',await order());
console.log('STORE MATCHES:',await pg.evaluate(()=>{const k=Object.keys(window.__fs).filter(x=>x.includes('settings'))[0];const cats=window.__fs[k].categories;const dom=[...document.querySelectorAll('#categoryList .catrow')].map(r=>r.dataset.cid);return dom.every((id,i)=>cats[i]&&cats[i].id===id)}));
// group drag: drag 2nd expense group above 1st
const gh=await pg.evaluate(()=>{const g=document.querySelectorAll('.catsec[data-type="expense"] .catgroup');if(g.length<2)return null;g[1].querySelector('.catgroup-h').scrollIntoView({block:'center'});const h=g[1].querySelector('.catgroup-h .draghandle');const r=h.getBoundingClientRect();const t=g[0].querySelector('.catgroup-h').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,ty:Math.max(80,t.y+t.height/2)}});
if(gh){ await pg.mouse.move(gh.x,gh.y); await pg.mouse.down(); for(let i=1;i<=10;i++) await pg.mouse.move(gh.x, gh.y+(gh.ty-10-gh.y)*i/10); await pg.mouse.up(); await w(600); console.log('AFTER GROUP DRAG:',await order()); }
// touch drag via CDP: drag first income child down one (if >=2 income kids)
const th=await pg.evaluate(()=>{const g=[...document.querySelectorAll('.catsec .catgroup')].find(g=>g.querySelectorAll('.catrow').length>=2&&g.closest('.catsec').dataset.type==='income');if(!g)return null;const rows=g.querySelectorAll('.catrow');rows[0].scrollIntoView({block:'center'});const h=rows[0].querySelector('.draghandle').getBoundingClientRect();const t=rows[1].getBoundingClientRect();return{x:h.x+h.width/2,y:h.y+h.height/2,ty:Math.min(820,t.y+t.height/2+10)}});
if(th){
  const cdp=await pg.createCDPSession();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:th.x,y:th.y,id:1}]});
  for(let i=1;i<=8;i++) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:th.x,y:th.y+(th.ty-th.y)*i/8,id:1}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await w(600);
  console.log('AFTER TOUCH DRAG:',await order());
} else console.log('TOUCH DRAG: skipped (income kids <2)');
// auto-scroll near bottom edge
const as=await pg.evaluate(()=>{const rows=document.querySelectorAll('.catsec[data-type="expense"] .catrow');rows[0].scrollIntoView({block:'center'});const h=rows[0].querySelector('.draghandle').getBoundingClientRect();return{x:h.x+h.width/2,y:h.y+h.height/2}});
const sy0=await pg.evaluate(()=>window.scrollY);
await pg.mouse.move(as.x,as.y); await pg.mouse.down();
for(let i=0;i<10;i++){await pg.mouse.move(as.x,830); await w(80);}
const sy1=await pg.evaluate(()=>window.scrollY);
await pg.mouse.move(as.x,as.y); await pg.mouse.up(); await w(400);
console.log('AUTOSCROLL: scrollY',sy0,'->',sy1,sy1>sy0?'OK':'FAIL');
// exit reorder
await pg.evaluate(()=>document.getElementById('catReorderBtn').click()); await w(400);
console.log('EXIT: handles',await pg.evaluate(()=>getComputedStyle(document.querySelector('.draghandle')).display),'| 編輯 back?',await pg.evaluate(()=>getComputedStyle(document.querySelector('[data-catedit]')).display!=='none'));
console.log('FINAL STORE:',await storeOrder());
console.log('errs',errs); await b.close(); srv.close();
