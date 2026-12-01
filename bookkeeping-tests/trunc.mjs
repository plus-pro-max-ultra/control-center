import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const root='/tmp/bk/h/fixb'; const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return;}s.writeHead(200,{'content-type':mime[path.extname(p)]||'x'});s.end(d);});}).listen(8803);
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
for (const w of [320,390,1440]) {
  const pg=await b.newPage(); await pg.setViewport({width:w,height:900,deviceScaleFactor:2,isMobile:w<500,hasTouch:w<500});
  await pg.evaluateOnNewDocument(()=>{window.__fs={};});
  await pg.goto('http://localhost:8803/index.html',{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,300));
  const chk=()=>pg.evaluate(()=>{const c=document.createElement('canvas').getContext('2d');const bad=[];
    for(const e of document.querySelectorAll('select,input:not([type=hidden]),button,.btn,.chip')){const r=e.getBoundingClientRect();if(r.width<4)continue;const cs=getComputedStyle(e);if(cs.visibility==='hidden')continue;
      let txt=e.tagName==='SELECT'?e.selectedOptions[0]?.textContent:(e.tagName==='INPUT'?e.value:e.textContent.trim()); if(!txt)continue; c.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const tw=c.measureText(txt).width; const avail=r.width-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-(e.tagName==='SELECT'?22:0);
      if(tw>avail+1)bad.push({id:e.id||e.className.slice(0,20),txt:txt.slice(0,20),tw:Math.round(tw),avail:Math.round(avail)});}
    return bad;});
  const all=[];
  for (const t of ['day','report','receivables','budget','records','schedule','settings']){await pg.evaluate(t=>document.querySelector(`[data-tab="${t}"]`).click(),t);await new Promise(r=>setTimeout(r,200));all.push(...(await chk()).map(x=>({t,...x})));}
  await pg.evaluate(()=>document.querySelector('[data-tab="budget"]').click());
  await pg.evaluate(()=>[...document.querySelectorAll('button')].find(b=>b.textContent.includes('設定')&&b.textContent.includes('預算'))?.click());await new Promise(r=>setTimeout(r,300));
  all.push(...(await chk()).map(x=>({t:'budgetDlg',...x}))); await pg.screenshot({path:`/tmp/bk/h/bud-${w}.png`});
  console.log(w,JSON.stringify(all)); await pg.close();}
await b.close(); srv.close();
