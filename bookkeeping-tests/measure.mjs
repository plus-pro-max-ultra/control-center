import http from 'http'; import fs from 'fs'; import path from 'path';
import puppeteer from 'puppeteer-core';
const [,, root, port='8802'] = process.argv;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv = http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return;}s.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});s.end(d);});}).listen(+port);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const res={};
for (const w of [320,390,768,1440]) {
  const pg=await b.newPage(); await pg.setViewport({width:w,height:900,deviceScaleFactor:2,isMobile:w<500,hasTouch:w<500});
  await pg.evaluateOnNewDocument(()=>{window.__fs={};});
  await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,400));
  const out=[];
  for (const t of ['day','report','receivables','budget','records','schedule','settings']) {
    await pg.evaluate(t=>document.querySelector(`[data-tab="${t}"]`)?.click(),t); await new Promise(r=>setTimeout(r,300));
    // also open entry dialog on day
    const r=await pg.evaluate((t)=>{
      const res=[];
      const els=[...document.querySelectorAll('button,.btn,.chip,a.linkbtn,.pill,.seg button')];
      for(const e of els){
        const r=e.getBoundingClientRect(); if(r.width<4||r.height<4) continue; const cs=getComputedStyle(e); if(cs.visibility==='hidden')continue;
        const tw=document.createTreeWalker(e,NodeFilter.SHOW_TEXT); let n,rects=[];
        while(n=tw.nextNode()){ if(!n.textContent.trim())continue; const rg=document.createRange(); rg.selectNodeContents(n); const rr=rg.getBoundingClientRect(); if(rr.width) rects.push(rr);}        
        if(!rects.length) continue;
        const top=Math.min(...rects.map(x=>x.top)),bot=Math.max(...rects.map(x=>x.bottom)),l=Math.min(...rects.map(x=>x.left)),rt=Math.max(...rects.map(x=>x.right));
        const dy=((top+bot)/2)-(r.top+r.height/2), dx=((l+rt)/2)-(r.left+r.width/2);
        res.push({tab:t,txt:e.textContent.trim().slice(0,14),cls:e.className.slice(0,30),id:e.id,w:Math.round(r.width),h:Math.round(r.height),dy:+dy.toFixed(1),dx:+dx.toFixed(1),over:(l<r.left-0.5||rt>r.right+0.5||top<r.top-0.5||bot>r.bottom+0.5)});
      }
      return res;},t);
    out.push(...r);
  }
  res[w]=out; await pg.close();
}
fs.writeFileSync('/tmp/bk/h/measure-'+path.basename(root)+'.json',JSON.stringify(res));
for (const w in res){const bad=res[w].filter(x=>Math.abs(x.dy)>1.2||Math.abs(x.dx)>2||x.over);console.log(w,res[w].length,'bad',bad.length);console.log(JSON.stringify(bad.slice(0,25)));}
await b.close(); srv.close();
