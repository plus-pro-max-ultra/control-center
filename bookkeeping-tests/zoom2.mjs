import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8881'] = process.argv;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(500);
const audit=async(label)=>{const r=await pg.evaluate(()=>{const out=[];
 document.querySelectorAll('input,select,textarea').forEach(e=>{const cs=getComputedStyle(e);const rc=e.getBoundingClientRect();
  let vis=rc.width>0&&rc.height>0&&cs.display!=='none'&&cs.visibility!=='hidden';let p=e.parentElement;while(p&&vis){if(getComputedStyle(p).display==='none'||p.hidden)vis=false;p=p.parentElement}
  if(!vis)return; const rest=cs.fontSize; e.focus(); const focused=document.activeElement===e; const foc=getComputedStyle(e).fontSize; e.blur();
  out.push({id:e.id||e.type,ctx:(e.closest('dialog')?.id||e.closest('section')?.id||'?'),rest,foc,focused});});return out;});
 const bad=r.filter(x=>x.focused&&parseFloat(x.foc)<16); const nf=r.filter(x=>!x.focused);
 console.log(label,'fields:',r.length,'BAD:',JSON.stringify(bad),'noFocus:',JSON.stringify(nf.map(x=>x.ctx+'/'+x.id)));
 r.forEach(x=>console.log('  ',x.ctx+'/'+(x.id||'?'),x.rest,'->',x.foc,x.focused?'':'(no-focus)')); return bad.length;};
let bad=0;
// day screen
await pg.evaluate(()=>document.querySelector('[data-tab="day"]').click()); await w(350); bad+=await audit('day');
// records + filter panel
await pg.evaluate(()=>document.querySelector('[data-tab="records"]').click()); await w(300);
await pg.evaluate(()=>document.getElementById('filterToggle').click()); await w(250); bad+=await audit('records+filter');
// entry dialog: each tab
await pg.evaluate(()=>document.getElementById('addRecord').click()); await w(400);
for(const tab of ['expense','meal','loan']){
  const clicked=await pg.evaluate(t=>{const b=document.querySelector(`#typeSeg [data-etype="${t}"]`); if(b){b.click();return true} return false},tab);
  if(clicked){await w(300); bad+=await audit('entry:'+tab);}
}
if(await pg.evaluate(()=>document.getElementById('txTitle')&&document.getElementById('txTitle').offsetParent!==null)){
  await pg.evaluate(()=>document.getElementById('txTitle').focus()); await w(200);
  console.log('txTitle focused computed:',await pg.evaluate(()=>getComputedStyle(document.activeElement).fontSize));
  await pg.screenshot({path:'/tmp/bk/h/t-zoom-entry.png'});
}
await pg.evaluate(()=>document.getElementById('entryDialog').close()); await w(200);
// category edit dialog
await pg.evaluate(()=>document.querySelector('[data-tab="settings"]').click()); await w(300);
await pg.evaluate(()=>document.querySelector('#categoryList [data-catedit]').click()); await w(400);
console.log('catEdit open:',await pg.evaluate(()=>document.getElementById('catEditDialog').open));
bad+=await audit('catEditDialog');
console.log('TOTAL BAD:',bad,'errs',errs); await b.close(); srv.close();
