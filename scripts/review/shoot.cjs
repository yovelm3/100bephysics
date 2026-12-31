const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');(async()=>{const S=path.resolve(process.env.OUT)+'/',root=S+'player';fs.mkdirSync(S+(process.env.DIR||'img3'),{recursive:true});const L=JSON.parse(fs.readFileSync(root+'/parts.json'));const T={js:'text/javascript',html:'text/html',css:'text/css'};const [sh,of,...only]=process.argv.slice(2);fs.mkdirSync(S+(process.env.DIR||'img3'),{recursive:true});
const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen((+process.env.PO||3400));
let ids=Object.keys(L).sort();if(only.length)ids=ids.filter(i=>only.some(o=>i.includes(o)));ids=ids.filter((_,i)=>i%of==sh);
const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
for(const id of ids){const d={parts:L[id].map(label=>({label}))};const p=await b.newPage({viewport:{width:+(process.env.VW||620),height:900}});
 for(let i=0;i<d.parts.length;i++){try{await p.goto(`http://localhost:${(+process.env.PO||3400)}/index.html?q=${id}&fx=low&theme=${process.env.TH||'light'}&part=${encodeURIComponent(d.parts[i].label)}`);await p.waitForSelector('canvas',{timeout:60000});await p.waitForFunction(()=>window.__set);await p.waitForTimeout(i?900:2200);
  const run=await p.locator('button',{hasText:'הפעלת ההנפשה'}).count();const us=run?(process.env.US||'0.02,0.35,0.68,0.98').split(',').map(Number):[0];
  for(let k=0;k<us.length;k++){if(run){await p.evaluate(u=>window.__set(u),us[k]);await p.waitForTimeout(450)}await p.locator('canvas').first().locator('xpath=..').screenshot({path:`${S}${process.env.DIR||'img3'}/${id}_${i}_${k}.png`})}}catch(e){console.log('BAD',id,i,String(e).slice(0,120))}}
 await p.close();console.log('done',id)}
await b.close();s.close()})()
