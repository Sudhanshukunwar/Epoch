const shell='epoch-shell-v9',gallery='epoch-read-v1'
const files=['/entry-index.js','/gallery.js','/artwork.js','/miniatures.js','/','/style.css','/index.html','/app.js','/catalogue.js','/dashboard.js','/history.js','/game.js','/previews.js','/activities.js','/archive.js','/atlas.js','/mapdata.js','/museum.js','/music.js','/notes.js','/documentaries.js','/stories.js','/media.js','/settings.js','/hindi.js','/epoch-192.png','/epoch-512.png','/icon.svg','/manifest.webmanifest']
self.addEventListener('install',e=>e.waitUntil(caches.open(shell).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(Promise.all([caches.delete('epoch-shell-v1'),caches.delete('epoch-shell-v2'),caches.delete('epoch-shell-v3'),caches.delete('epoch-shell-v4'),caches.delete('epoch-shell-v5'),caches.delete('epoch-shell-v6'),caches.delete('epoch-shell-v7'),caches.delete('epoch-shell-v8'),caches.delete(gallery),self.clients.claim()])))
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith('/api/'))return
 if(/^\/\d+\.webp$/.test(url.pathname)){
  e.respondWith(caches.open(gallery).then(async c=>(await c.match(req))||fetch(req)))
 }else if(files.includes(url.pathname)){
  e.respondWith((async()=>{
   const c=await caches.open(shell)
   const cached=await c.match(url.pathname)
   if(cached)return cached
   try{
    const res=await fetch(req)
    if(res.ok)c.put(url.pathname,res.clone()).catch(()=>{})
    return res
   }catch{return await c.match(url.pathname)||Response.error()}
  })())
 }
})
