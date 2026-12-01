import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8883'] = process.argv;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(500);
const audit=async(label)=>{const r=await pg.evaluate(()=>{const out=[];
 document.querySelectorAll('input,select,textarea').forEach(e=>{const rc=e.getBoundingClientRect();if(!(rc.width>0&&rc.height>0))return;
  const rest=getComputedStyle(e).fontSize; e.focus(); const focused=document.activeElement===e; const foc=getComputedStyle(e).fontSize; e.blur();
  if(focused) out.push({id:e.id||e.type,rest,foc});});return out;});
 const bad=r.filter(x=>parseFloat(x.foc)<16);
 console.log(label.padEnd(16),'fields:',String(r.length).padStart(2),bad.length?('BAD '+JSON.stringify(bad)):'ok', '| big:',r.filter(x=>x.id==='txAmount').map(x=>x.rest+'->'+x.foc).join('')); return bad.length+r.length*0+bad.length*0+bad.length;};
let bad=0;
for(const sc of ['day','report','receivables','budget','records','schedule','settings']){
 await pg.evaluate(t=>document.querySelector(`[data-tab="${t}"]`)?.click(),sc); await w(350); bad+=await audit(sc);}
await pg.evaluate(()=>{document.getElementById('filterToggle')?.click();}); await w(250); bad+=await audit('records+filter');
await pg.evaluate(()=>document.getElementById('addRecord').click()); await w(400);
for(const t of ['meal','expense','income','advance','more']){ await pg.evaluate(t=>document.querySelector(`#typeSeg [data-etype="${t}"]`).click(),t); await w(300); bad+=await audit('entry:'+t);}
// expense tab + recognition checked to reveal recStart/recEnd/initialDate
await pg.evaluate(()=>document.querySelector('#typeSeg [data-etype="expense"]').click()); await w(250);
await pg.evaluate(()=>{const c=document.getElementById('recognition'); if(c&&!c.checked)c.click();}); await w(300); bad+=await audit('entry:recog');
// screenshot: txTitle focused on expense tab
await pg.evaluate(()=>document.getElementById('txTitle').focus()); await w(200);
console.log('txTitle focused:',await pg.evaluate(()=>document.activeElement.id+' '+getComputedStyle(document.activeElement).fontSize));
await pg.screenshot({path:'/tmp/bk/h/t-zoom-entry.png'});
await pg.evaluate(()=>document.getElementById('entryDialog').close()); await w(200);
await pg.evaluate(()=>document.querySelector('[data-tab="budget"]').click()); await w(300);
await pg.evaluate(()=>{const x=[...document.querySelectorAll('#budget button')].find(b=>/新增/.test(b.textContent)); x&&x.click();}); await w(400); bad+=await audit('budgetDialog');
await pg.evaluate(()=>document.getElementById('budgetDialog')?.close()); await w(200);
await pg.evaluate(()=>document.querySelector('[data-tab="settings"]').click()); await w(300);
await pg.evaluate(()=>document.querySelector('#categoryList [data-catedit]').click()); await w(400);
bad+=await pg.evaluate(()=>{const out=[];document.querySelectorAll('#catEditDialog input,#catEditDialog select').forEach(e=>{const rc=e.getBoundingClientRect();if(!(rc.width>0&&rc.height>0))return;const rest=getComputedStyle(e).fontSize;e.focus();const foc=getComputedStyle(e).fontSize;e.blur();if(parseFloat(foc)<16)out.push(e.id+' '+rest+'->'+foc)});console.log('catEditDialog fields BAD:',JSON.stringify(out));return out.length});
console.log('TOTAL BAD:',bad,'errs',errs); await b.close(); srv.close();
