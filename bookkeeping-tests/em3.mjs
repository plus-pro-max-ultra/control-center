import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, out, port='8821'] = process.argv;
const L = await import(path.resolve(root,'js/ledger.js'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
fs.mkdirSync(out,{recursive:true});
const ymd=L.toISODate(new Date());
const seed={}; const t=L.buildTransaction({type:'expense',date:ymd,title:'午餐',total:L.parseAmount('120'),categoryParent:'餐飲',categoryChild:'便當',paymentMethod:'現金',note:''},undefined); seed['users/u1/transactions/a1']={...t,createdAt:new Date().toISOString()};
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const pg=await b.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await pg.evaluateOnNewDocument(s=>{window.__fs=JSON.parse(s);},JSON.stringify(seed));
await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'}); const w=ms=>new Promise(r=>setTimeout(r,ms)); await w(500);
const sizes=(sel)=>pg.evaluate(sel=>{const m={};for(const root of document.querySelectorAll(sel)){const wk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=wk.nextNode()){const t=n.textContent.trim();if(!t)continue;const e=n.parentElement;if(e.closest('[hidden],.hidden'))continue;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')continue;const k=cs.fontSize;(m[k]=m[k]||[]).push(t.slice(0,14));}}return Object.fromEntries(Object.entries(m).map(([k,v])=>[k,[v.length,[...new Set(v)].slice(0,8)]]));},sel);
const rep={};
for (const tab of ['day','report','records','budget','settings']) { await pg.evaluate(t=>document.querySelector(`[data-tab="${t}"]`)?.click(),tab); await w(400); rep[tab]=await sizes(`#${tab}`); }
await pg.evaluate(()=>document.querySelector('[data-tab="day"]').click()); await w(300);
await pg.evaluate(()=>[...document.querySelectorAll('button')].find(x=>x.textContent.includes('記一筆'))?.click()); await w(500);
for (const mode of ['meal','expense','income']) { await pg.evaluate(m=>document.querySelector(`#typeSeg button[data-etype="${m}"]`)?.click(),mode).catch(()=>{}); await w(300); rep['entry-'+mode]=await sizes('#entryDialog'); await pg.screenshot({path:`${out}/entry-${mode}.png`}); }
await pg.evaluate(()=>document.getElementById('entryDialog').close()); await w(200);
await pg.evaluate(()=>document.querySelector('[data-tab="budget"]').click()); await w(300);
await pg.evaluate(()=>[...document.querySelectorAll('#budget button')].find(e=>/設定/.test(e.textContent))?.click()); await w(400); rep['budgetDlg']=await sizes('#budgetDialog');
console.log(JSON.stringify(await pg.evaluate(()=>{const g=e=>e?getComputedStyle(e).fontSize:null;const d=document.getElementById("entryDialog");return {lbl:g(d.querySelector(".frow .lbl")),sel:g(d.querySelector(".frow select")),date:g(d.querySelector(".dateval")),body:getComputedStyle(document.documentElement).getPropertyValue("--t-body"),tb:g(document.body)}}))); await b.close(); srv.close();
