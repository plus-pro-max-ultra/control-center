import http from 'http'; import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
const [,, root, port='8831', only] = process.argv;
const L = await import(path.resolve(root,'js/ledger.js'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const srv=http.createServer((q,s)=>{let p=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[path.extname(p)]||'text/plain'});s.end(d)})}).listen(+port);
const d=(n)=>{const x=new Date();x.setDate(x.getDate()-n);return L.toISODate(x)};
const seed={}; let k=0;
const add=o=>{const t=L.buildTransaction(o,undefined);seed['users/u1/transactions/t'+(k++)]={...t,createdAt:new Date().toISOString()}};
add({type:'expense',date:d(0),title:'午餐',total:L.parseAmount('120'),categoryParent:'餐飲',categoryChild:'便當',paymentMethod:'現金',note:''});
add({type:'expense',date:d(1),title:'教科書',total:L.parseAmount('680'),categoryParent:'進修',categoryChild:'教科書',paymentMethod:'金融卡',note:''});
add({type:'income',date:d(2),title:'薪資',total:L.parseAmount('42000'),categoryParent:'工作收入',categoryChild:'薪資',paymentMethod:'金融卡',note:''});
seed['users/u1/budgets/b1']={month:L.toISODate(new Date()).slice(0,7),categoryParent:'餐飲',categoryChild:'',amountMinor:300000};
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const w=ms=>new Promise(r=>setTimeout(r,ms));
async function fresh(){const pg=await b.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
 pg.on('dialog',x=>x.dismiss().catch(()=>{}));
 await pg.evaluateOnNewDocument(s=>{window.__fs=JSON.parse(s);},JSON.stringify(seed));
 await pg.goto(`http://localhost:${port}/index.html`,{waitUntil:'networkidle0'});await w(400);return pg;}
const LIST=`(()=>{const out=[];const sel='button,a[href],[role=button],[data-tab],select,input,summary,.datefield,[data-bedit],[onclick]';
 document.querySelectorAll(sel).forEach((e,i)=>{const cs=getComputedStyle(e);const r=e.getBoundingClientRect();
  let vis=r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'; let p=e; while(p&&vis){if(p.hidden||p.classList?.contains('hidden')||getComputedStyle(p).display==='none')vis=false;p=p.parentElement}
  if(vis&&(r.bottom<=0||r.top>=innerHeight*3))vis=false;
  if(!vis)return; e.dataset.auditId=String(i); out.push({id:i,tag:e.tagName,txt:(e.textContent||e.value||e.getAttribute('aria-label')||'').trim().slice(0,16),cls:(e.className||'').toString().slice(0,30),dis:!!e.disabled,w:Math.round(r.width),h:Math.round(r.height)});});return out})()`;
const OPEN={
 'entry-expense':`document.querySelector('[data-tab="day"]').click();await new Promise(r=>setTimeout(r,200));[...document.querySelectorAll('button')].find(x=>x.textContent.includes('記一筆'))?.click();await new Promise(r=>setTimeout(r,400));`,
 'entry-meal':`document.querySelector('[data-tab="day"]').click();await new Promise(r=>setTimeout(r,200));[...document.querySelectorAll('button')].find(x=>x.textContent.includes('記一筆'))?.click();await new Promise(r=>setTimeout(r,400));document.querySelector('#typeSeg button[data-etype="meal"]')?.click();await new Promise(r=>setTimeout(r,300));`,
 'entry-income':`document.querySelector('[data-tab="day"]').click();await new Promise(r=>setTimeout(r,200));[...document.querySelectorAll('button')].find(x=>x.textContent.includes('記一筆'))?.click();await new Promise(r=>setTimeout(r,400));document.querySelector('#typeSeg button[data-etype="income"]')?.click();await new Promise(r=>setTimeout(r,300));`,
 'entry-advance':`document.querySelector('[data-tab="day"]').click();await new Promise(r=>setTimeout(r,200));[...document.querySelectorAll('button')].find(x=>x.textContent.includes('記一筆'))?.click();await new Promise(r=>setTimeout(r,400));document.querySelector('#typeSeg button[data-etype="advance"]')?.click();await new Promise(r=>setTimeout(r,300));`,
 'budgetdlg':`document.querySelector('[data-tab="budget"]').click();await new Promise(r=>setTimeout(r,300));[...document.querySelectorAll('#budget button')].find(e=>/設定/.test(e.textContent))?.click();await new Promise(r=>setTimeout(r,400));`,
 'recordedit':`document.querySelector('[data-tab="records"]').click();await new Promise(r=>setTimeout(r,300));document.querySelector('#records .rows button, #records [data-id], #records .row-item')?.click();await new Promise(r=>setTimeout(r,500));`,
 'dayrow':`document.querySelector('[data-tab="day"]').click();await new Promise(r=>setTimeout(r,300));document.querySelector('#otherList button, #otherList [data-id]')?.click();await new Promise(r=>setTimeout(r,500));`,
};
const screens=Object.keys(OPEN);
const res=[];
for (const sc of screens) { if(only&&sc!==only)continue;
 let pg=await fresh(); await pg.evaluate(c=>(new Function('return (async()=>{'+c+'})()'))(),OPEN[sc]); await w(300);
 const open0=await pg.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(x=>x.id)); console.error(sc,'open:',open0.join(',')); const items=await pg.evaluate(LIST); await pg.close();
 for (const it of items) {
  pg=await fresh(); await pg.evaluate(c=>(new Function('return (async()=>{'+c+'})()'))(),OPEN[sc]); await w(300);
  await pg.evaluate(LIST);
  const info=await pg.evaluate(id=>{const e=document.querySelector(`[data-audit-id="${id}"]`);if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();const cx=r.left+r.width/2,cy=r.top+r.height/2;const t=document.elementFromPoint(cx,cy);const hit=!!t&&(t===e||e.contains(t)||t.contains(e));
   return {cx,cy,hit,cover:hit?'':(t?(t.tagName+'.'+(t.className||'').toString().slice(0,25)):'none'),dis:e.disabled}},it.id);
  if(!info){res.push({sc,...it,issue:'gone'});await pg.close();continue}
  if(['INPUT','SELECT'].includes(it.tag)||info.dis){ if(!info.hit)res.push({sc,...it,issue:'covered by '+info.cover}); await pg.close(); continue}
  const snap=()=>pg.evaluate(()=>JSON.stringify([document.body.innerHTML.length,[...document.querySelectorAll('dialog[open]')].map(x=>x.id),document.querySelector('.tabbar .active,[data-tab].active')?.dataset.tab,location.hash,[...document.querySelectorAll('.hidden')].length,document.activeElement?.id,[...document.querySelectorAll('.active,[aria-pressed=true],.on,[aria-expanded=true]')].length,document.body.innerText.length]));
  const before=await snap(); await pg.mouse.click(info.cx,info.cy); await w(350); const after=await snap();
  const changed=before!==after;
  if(!info.hit)res.push({sc,...it,issue:'covered by '+info.cover+(changed?' (click still did something)':'')});
  else if(!changed)res.push({sc,...it,issue:'no visible effect'});
  await pg.close();
 }
 console.error('done',sc,items.length);
}
console.log(JSON.stringify(res)); await b.close(); srv.close();
