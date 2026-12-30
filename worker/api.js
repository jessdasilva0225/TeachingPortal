const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const safeName=s=>String(s||"attachment").replace(/[^a-zA-Z0-9._ -]/g,"_").slice(0,160)||"attachment";
export async function api(request,env){
 const u=new URL(request.url), owner=request.headers.get("oai-authenticated-user-id");
 if(!owner)return json({error:"Sign in with ChatGPT to access your personal workspace."},401);
 if(!env.DB||!env.BUCKET)return json({error:"Cloud storage is not available."},503);
 if(!["GET","HEAD"].includes(request.method)&&request.headers.get("Origin")!==u.origin)return json({error:"Invalid request origin."},403);
 const key=encodeURIComponent(owner)+"/";
 try{
 if(u.pathname==="/api/workspace"){
  if(request.method==="GET"){let row=await env.DB.prepare("SELECT revision,payload,updated_at FROM workspace WHERE owner=?").bind(owner).first();return json(row?{state:JSON.parse(row.payload),revision:row.revision,updatedAt:row.updated_at}:{state:null,revision:0});}
  if(request.method==="PUT"){
   const body=await request.text();if(body.length>1800000)return json({error:"Workspace record limit exceeded. Export a backup and remove large embedded files."},413);
   let {state,revision}=JSON.parse(body);
   if(!Number.isSafeInteger(revision)||revision<0||!state||typeof state.year!=="string"||!state.years||typeof state.years!=="object"||!state.years[state.year]||Object.keys(state.years).length>100)return json({error:"Invalid workspace."},400);
   const payload=JSON.stringify(state),now=new Date().toISOString();
   const current=await env.DB.prepare("SELECT revision,payload FROM workspace WHERE owner=?").bind(owner).first();
   if((current?.revision||0)!==revision)return json({error:"The workspace was updated on another device. Refresh or export your unsaved copy first.",revision:current?.revision||0},409);
   if(revision===0){
    const r=await env.DB.prepare("INSERT OR IGNORE INTO workspace(owner,revision,payload,updated_at) VALUES(?,1,?,?)").bind(owner,payload,now).run();
    if(!r.meta.changes)return json({error:"Workspace already initialized."},409);
   }else{
    const r=await env.DB.prepare("UPDATE workspace SET payload=?,revision=revision+1,updated_at=? WHERE owner=? AND revision=?").bind(payload,now,owner,revision).run();
    if(!r.meta.changes)return json({error:"A newer revision exists."},409);
    try{await env.DB.batch([env.DB.prepare("INSERT OR IGNORE INTO workspace_backup(owner,revision,payload,created_at) VALUES(?,?,?,?)").bind(owner,revision,current.payload,now),env.DB.prepare("DELETE FROM workspace_backup WHERE owner=? AND revision NOT IN (SELECT revision FROM workspace_backup WHERE owner=? ORDER BY revision DESC LIMIT 15)").bind(owner,owner)]);}catch(e){console.error("Backup creation failed",e.message);}
   }
   return json({revision:revision+1,updatedAt:now});
  }
 }
 if(u.pathname==="/api/backups"&&request.method==="GET"){let rows=await env.DB.prepare("SELECT revision,created_at FROM workspace_backup WHERE owner=? ORDER BY revision DESC LIMIT 15").bind(owner).all();return json({backups:rows.results});}
 if(/^\/api\/backups\/\d+$/.test(u.pathname)&&request.method==="GET"){let row=await env.DB.prepare("SELECT payload FROM workspace_backup WHERE owner=? AND revision=?").bind(owner,Number(u.pathname.split("/").pop())).first();return row?json({state:JSON.parse(row.payload)}):json({error:"Backup not found"},404);}
 if(u.pathname==="/api/files"&&request.method==="POST"){
  const size=Number(request.headers.get("Content-Length")||0);if(size>11*1024*1024)return json({error:"Maximum file size is 10 MB."},413);
  const form=await request.formData(),file=form.get("file");if(!file||typeof file==="string"||file.size>10*1024*1024)return json({error:"Select a file up to 10 MB."},400);
  const fileId=crypto.randomUUID(),filename=safeName(file.name);
  await env.BUCKET.put(key+fileId,file.stream(),{httpMetadata:{contentType:"application/octet-stream"},customMetadata:{filename}});
  return json({fileId,filename,size:file.size});
 }
 if(/^\/api\/files\/[a-zA-Z0-9-]+$/.test(u.pathname)&&request.method==="GET"){
  const file=await env.BUCKET.get(key+u.pathname.split("/").pop());if(!file)return json({error:"File not found."},404);
  return new Response(file.body,{headers:{"Content-Type":"application/octet-stream","Content-Disposition":'attachment; filename="'+safeName(file.customMetadata?.filename)+'"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 }
 return json({error:"Not found."},404);
 }catch(e){console.error("Workspace request failed",e?.message);return json({error:"Unable to complete request. Please try again."},500);}
}
