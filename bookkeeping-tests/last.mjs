import fs from 'fs';
let s=fs.readFileSync('catdel.mjs','utf8');
s=s.replace("const n0=await count();","for(let i=0;i<12;i++){await (await pg.$('#categoryList [data-catdel]')).tap();await w(250);}const n0=await count();");
fs.writeFileSync('catdel2.mjs',s);
