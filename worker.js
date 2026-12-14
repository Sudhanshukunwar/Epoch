export default {async fetch(req,env){
 const path=new URL(req.url).pathname
 if(path.startsWith('/api/')){
 const id=req.headers.get('oai-authenticated-user-id')
 let user=null
 if(id){
 const name=req.headers.get('oai-authenticated-user-full-name')
 user=(name?decodeURIComponent(name):'Reader')+' · '+id.slice(-5)
 }
 return api(req,env.DB,user)}
 if(!Object.hasOwn(assets,path))return new Response('Not found',{status:404})
 const [type,body]=assets[path]
 return new Response(Uint8Array.from(atob(body),c=>c.charCodeAt(0)),{headers:{'Content-Type':type}})
}}
