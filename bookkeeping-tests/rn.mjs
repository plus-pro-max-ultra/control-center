import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8881'] = process.argv;
const L = await import(path.resolve(root,'js/ledger.js'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const ymd=L.toISODate(new Date()); const seed={}; let k=0;
const add=(type,p,c,t)=>{const x=L.buildTransaction({type,date:ymd,title:t,total:L.parseAmount('100'),categoryParent:p,categoryChild:c,paymentMethod:'現金',note:''},undefined);seed['users/u1/transactions/t'+(k++)]={...x,createdAt:new Date().toISOString()}};
add('expense','餐飲','便當','a');add('expense','餐飲','便當','b');add('expense','餐飲','外食','c');add('expense','進修','教科書','d');add('income','工作收入','薪資','e');
const month=ymd.slice(0,7);
seed['users/u1/budgets/'+L.budgetId(month,'餐飲','便當')]={month,categoryParent:'餐飲',categoryChild:'便當',amountMinor:100000};
seed['users/u1/budgets/'+L.budgetId(month,'餐飲','')]={month,categoryParent:'餐飲',categoryChild:'',amountMinor:500000};
seed['users/u1/budgets/'+L.budgetId(month,'進修','教科書')]={month,categoryParent:'進修',categoryChild:'教科書',amountMinor:200000};
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.evaluateOnNewDocument(s=>{window.__fs=JSON.parse(s);},JSON.stringify(seed));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(500);
await pg.evaluate(()=>document.querySelector('[data-tab="settings"]').click()); await w(400);
const snap=()=>pg.evaluate(()=>{const f=window.__fs;const tx=Object.entries(f).filter(([k])=>k.includes('/transactions/')).map(([k,v])=>v.categoryParent+'/'+v.categoryChild).sort();const bd=Object.entries(f).filter(([k])=>k.includes('/budgets/')).map(([k,v])=>k.split('/').pop()+'='+v.categoryParent+'/'+v.categoryChild).sort();const cats=f['users/u1/meta/settings'].categories.map(c=>c.parent+'/'+c.child);return {tx,bd,cats}});
const edit=async(idx,par,ch,all,shot)=>{
  await pg.evaluate(i=>document.querySelectorAll('#categoryList [data-catedit]')[i].click(),idx); await w(300);
  await pg.evaluate((par,ch)=>{for(const [id,v] of [['catEditParent',par],['catEditChild',ch]]){const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));}},par,ch); await w(200);
  if(all!==undefined) await pg.evaluate(a=>{const c=document.getElementById('catEditAll');c.checked=a;c.dispatchEvent(new Event('input',{bubbles:true}))},all);
  const info=await pg.evaluate(()=>[document.getElementById('catEditPreview').textContent,document.getElementById('catEditError').textContent,document.getElementById('catEditSave').disabled,!document.getElementById('catEditAllRow').classList.contains('hidden')]);
  if(shot) await pg.screenshot({path:shot});
  return info;};
// 1 child-only rename: 餐飲/便當 -> 餐飲/午便當
console.log('1',JSON.stringify(await edit(1,'餐飲','午便當',undefined,'/tmp/bk/h/rn-dialog.png')));
await pg.evaluate(()=>document.getElementById('catEditForm').requestSubmit()); await w(500);
console.log(JSON.stringify(await snap()));
// 2 parent rename all siblings: 餐飲 -> 吃喝 (idx0 = 一般早餐)
console.log('2',JSON.stringify(await edit(0,'吃喝','一般早餐',true)));
await pg.evaluate(()=>document.getElementById('catEditForm').requestSubmit()); await w(500);
console.log(JSON.stringify(await snap()));
// 3 duplicate
console.log('3 dup',JSON.stringify(await edit(0,'吃喝','外食')));
await pg.evaluate(()=>document.getElementById('catEditCancel').click()); await w(200);
// 4 move single (parent changed, applyAll false): 進修/教科書 -> 學習/教科書 ; budgets exact move, wide none
const idx=await pg.evaluate(()=>[...document.querySelectorAll('#categoryList [data-catedit]')].findIndex(b=>b.closest('.catrow')?.querySelector('.t')?.textContent==='教科書'));
console.log('4',JSON.stringify(await edit(idx,'學習','教科書',false)));
await pg.evaluate(()=>document.getElementById('catEditForm').requestSubmit()); await w(500);
console.log(JSON.stringify(await snap()));
await pg.evaluate(()=>document.querySelector('[data-tab="records"]').click()); await w(400);
await pg.screenshot({path:'/tmp/bk/h/rn-records.png'});
await pg.evaluate(()=>document.querySelector('[data-tab="settings"]').click()); await w(300);
await pg.evaluate(()=>document.getElementById('catType').scrollIntoView()); await pg.screenshot({path:'/tmp/bk/h/rn-list.png'});
console.log('errs',errs); await b.close(); srv.close();
