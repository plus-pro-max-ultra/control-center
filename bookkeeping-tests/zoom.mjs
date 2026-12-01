import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8880'] = process.argv;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(500);
const audit=async(label)=>{const r=await pg.evaluate(()=>{const out=[];
 document.querySelectorAll('input,select,textarea').forEach(e=>{const cs=getComputedStyle(e);const r=e.getBoundingClientRect();
  let vis=r.width>0&&r.height>0&&cs.display!=='none'&&cs.visibility!=='hidden';let p=e.parentElement;while(p&&vis){if(getComputedStyle(p).display==='none')vis=false;p=p.parentElement}
  if(!vis)return; const rest=cs.fontSize; e.focus(); const foc=getComputedStyle(e).fontSize; e.blur();
  out.push({id:e.id||e.name||e.type||e.tagName,ctx:(e.closest('dialog')?.id||e.closest('section')?.id||'?'),rest,foc});});return out;});
 const bad=r.filter(x=>parseFloat(x.foc)<16); console.log(label,'fields:',r.length,'BAD:',JSON.stringify(bad));
 console.log('  sample:',r.slice(0,6).map(x=>x.ctx+'/'+(x.id||'?')+' '+x.rest+'->'+x.foc).join(' | ')); return bad.length;};
let bad=0;
for(const sc of ['day','report','receivables','budget','records','schedule','settings']){
 await pg.evaluate(t=>document.querySelector(`[data-tab="${t}"]`)?.click(),sc); await w(350); bad+=await audit(sc);}
// dialogs
await pg.evaluate(()=>document.querySelector('[data-tab="records"]').click()); await w(300);
await pg.evaluate(()=>document.getElementById('addRecord').click()); await w(400); bad+=await audit('entryDialog');
// focus the 名稱 input for a screenshot
await pg.evaluate(()=>{const e=document.getElementById('txTitle')||[...document.querySelectorAll('#entryDialog input')].find(i=>i.type==='text');e&&e.focus();}); await w(250);
await pg.screenshot({path:'/tmp/bk/h/t-zoom-entry.png'});
console.log('  txTitle focused size:',await pg.evaluate(()=>{const e=document.activeElement;return e.id+' '+getComputedStyle(e).fontSize}));
await pg.evaluate(()=>document.getElementById('entryDialog').close()); await w(200);
// budget dialog
await pg.evaluate(()=>document.querySelector('[data-tab="budget"]').click()); await w(300);
const bbtn=await pg.evaluate(()=>{const b=[...document.querySelectorAll('#budget button, #budget [data-bedit]')].find(x=>/新增|預算/.test(x.textContent)); if(b){b.click();return b.textContent.trim().slice(0,10)} return null}); await w(400);
if(bbtn){bad+=await audit('budgetDialog'); await pg.evaluate(()=>document.getElementById('budgetDialog')?.close());}
// category edit dialog (settings)
await pg.evaluate(()=>document.querySelector('[data-tab="settings"]').click()); await w(300);
await pg.evaluate(()=>document.querySelector('#categoryList [data-catedit]')?.click()); await w(400); bad+=await audit('catEditDialog');
console.log('TOTAL BAD:',bad,'errs',errs); await b.close(); srv.close();
