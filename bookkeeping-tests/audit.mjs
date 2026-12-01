import http from 'http'; import fs from 'fs'; import path from 'path';
import puppeteer from 'puppeteer-core';
const [,, root, out, port='8801'] = process.argv;
const L = await import(path.resolve(root,'js/ledger.js'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv = http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return;}s.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});s.end(d);});}).listen(+port);
fs.mkdirSync(out,{recursive:true});
const d=(n)=>{const x=new Date();x.setDate(x.getDate()-n);return L.toISODate(x)};
const seed={};
const add=(o)=>{const t=L.buildTransaction(o,undefined);seed['users/u1/transactions/'+Math.random().toString(36).slice(2)]={...t,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};};
add({type:'expense',date:d(0),title:'早餐',total:L.parseAmount('55'),categoryParent:'餐飲',categoryChild:'一般早餐',paymentMethod:'現金',note:'',recognitionType:'immediate'});
add({type:'expense',date:d(0),title:'午餐',total:L.parseAmount('120'),categoryParent:'餐飲',categoryChild:'便當',paymentMethod:'信用卡',note:'',recognitionType:'immediate'});
add({type:'expense',date:d(2),title:'教科書',total:L.parseAmount('680'),categoryParent:'進修',categoryChild:'教科書',paymentMethod:'金融卡',note:'測試',recognitionType:'immediate'});
add({type:'income',date:d(3),title:'薪資',total:L.parseAmount('42000'),categoryParent:'工作收入',categoryChild:'薪資',paymentMethod:'金融卡',note:'',recognitionType:'immediate'});
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const report={};
for (const w of [320,390,1440]) {
  const pg=await b.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(String(e))); pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await pg.setViewport({width:w,height:w<500?800:900,deviceScaleFactor:2,isMobile:w<500,hasTouch:w<500});
  await pg.evaluateOnNewDocument(s=>{window.__fs=JSON.parse(s);}, JSON.stringify(seed));
  await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,500));
  const r={w,tabs:{}};
  const tabs=['day','report','receivables','budget','records','schedule','settings'];
  for (const t of tabs) {
    await pg.evaluate(t=>document.querySelector(`[data-tab="${t}"]`)?.click(),t); await new Promise(r=>setTimeout(r,400));
    await pg.screenshot({path:`${out}/${t}-${w}.png`});
    r.tabs[t]=await pg.evaluate(()=>({hScroll:document.documentElement.scrollWidth>innerWidth+1}));
  }
  await pg.evaluate(()=>document.querySelector('[data-tab="day"]').click()); await new Promise(r=>setTimeout(r,300));
  // open entry dialog
  const opened=await pg.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('記一筆'));b?.click();return !!b}); await new Promise(r=>setTimeout(r,500));
  for (const mode of ['meal','expense','income']) {
    await pg.evaluate(m=>document.querySelector(`#typeSeg button[data-etype="${m}"]`)?.click(),mode).catch(()=>{});
    await new Promise(r=>setTimeout(r,300));
    await pg.screenshot({path:`${out}/entry-${mode}-${w}.png`});
  }
  r.opened=opened;
  r.fonts=await pg.evaluate(()=>{const g=id=>{const e=document.getElementById(id);if(!e)return null;const cs=getComputedStyle(e);return cs.fontSize};
    const lab=[...document.querySelectorAll('#entryDialog .field label, #entryDialog .field .lbl')].map(e=>[e.textContent.trim(),getComputedStyle(e).fontSize]);
    const ctl=['txTitle','txAmount','txParent','txChild','txPayment','txNote','txDateText'].map(i=>[i,g(i)]);
    return {lab,ctl}});
  r.errs=errs; report[w]=r; await pg.close();
}
fs.writeFileSync(`${out}/report.json`,JSON.stringify(report,null,1));
await b.close(); srv.close();
