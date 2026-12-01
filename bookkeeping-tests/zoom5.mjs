import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8884'] = process.argv;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(500);
await pg.evaluate(()=>document.getElementById('addRecord').click()); await w(400);
await pg.evaluate(()=>document.querySelector('#typeSeg [data-etype="expense"]').click()); await w(300);
console.log(await pg.evaluate(()=>{
 const t=document.getElementById('txTitle'); const rc=t.getBoundingClientRect();
 t.focus(); const a=document.activeElement;
 const amt=document.getElementById('txAmount'); amt.focus(); const afs=getComputedStyle(amt).fontSize; amt.blur();
 t.focus();
 return JSON.stringify({titleRect:[rc.width,rc.height], activeId:a.id, activeTag:a.tagName, titleFocusSize:getComputedStyle(document.activeElement).fontSize, amtFocusSize:afs});
}));
await pg.screenshot({path:'/tmp/bk/h/t-zoom-entry.png'});
await b.close(); srv.close();
