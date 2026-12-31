import path from "node:path"; import fs from "node:fs";
const root=process.cwd(); const {buildStyle,esbuild}=await import(root+"/scripts/package-lib.ts");
const out=process.argv[2]; const Q:any={}; for(const f of fs.readdirSync(root+"/content/bagrut",{recursive:true}).map(String)){ if(!f.endsWith(".json"))continue; const j=JSON.parse(fs.readFileSync(root+"/content/bagrut/"+f,"utf8")); const y=+(/^bagrut-(\d{4})-q/.exec(j.id)?.[1]??0); if(y>=2010&&y<=2015) Q[j.id]=j.parts.map((p:any)=>p.label)}
fs.rmSync(out,{recursive:true,force:true}); fs.mkdirSync(out+"/fonts",{recursive:true});
await esbuild.build({entryPoints:{player:root+"/scripts/package-partner/player.tsx"},outdir:out,entryNames:"[name]",chunkNames:"chunks/[name]-[hash]",bundle:true,minify:true,splitting:true,format:"esm",target:"es2020",jsx:"automatic",define:{"process.env.NODE_ENV":'"production"'},tsconfig:root+"/tsconfig.json",legalComments:"none",charset:"utf8",plugins:[{name:"s",setup(b:any){
 b.onResolve({filter:/^virtual:scenes$/},()=>({path:"scenes",namespace:"scenes"}));
 b.onLoad({filter:/.*/,namespace:"scenes"},()=>({resolveDir:root,loader:"ts",contents:`export const PARTS=${JSON.stringify(Q)};export const LOAD={${Object.keys(Q).map(i=>`"${i}":()=>import("@/lib/animations3d/scenes/${i}")`).join(",")}};`}));
 b.onLoad({filter:/Player3D\.tsx$/},(a:any)=>({loader:"tsx",contents:fs.readFileSync(a.path,"utf8").replace("  const t = pb.t;\n",'  useEffect(() => { const w = window as unknown as Record<string, unknown>; w.__set = (u: number) => setPb({ ...startPlayback(win), t: start + (end - start) * u }); }, [start, end, win]);\n  const t = pb.t;\n')}));
}}]});
fs.writeFileSync(out+"/player.css",await buildStyle((f:string)=>{fs.copyFileSync(f,out+"/fonts/"+path.basename(f));return "fonts/"+path.basename(f)}));
fs.copyFileSync(root+"/scripts/package-partner/colors.css",out+"/colors.css"); fs.writeFileSync(out+"/parts.json",JSON.stringify(Q));
fs.writeFileSync(out+"/index.html",'<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="player.css"><link rel="stylesheet" href="colors.css"></head><body><div id="figure"></div><script type="module" src="player.js"></script></body></html>');
for(const d of ["characters","textures","ground"]) fs.symlinkSync(root+"/public/"+d,out+"/"+d);
console.log(Object.keys(Q).length,"questions");
