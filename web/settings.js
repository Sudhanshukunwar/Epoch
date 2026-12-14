import {currentTrack,changeTrack} from './music.js'
const supported='serviceWorker' in window.navigator&&window.isSecureContext
const cacheName='epoch-read-v1'
let install
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();install=e})
if(supported)window.navigator.serviceWorker.register('/sw.js').catch(()=>{})
export async function offlineIds(){
 if(!supported)return []
 const c=await caches.open(cacheName)
 const paths=new Set((await c.keys()).map(r=>new URL(r.url).pathname))
 return Array.from({length:27},(_,n)=>String(n)).filter(id=>paths.has('/'+id*2+'.webp')&&paths.has('/'+(id*2+1)+'.webp'))
}
export async function download(button,id){
 if(!supported){button.textContent='Offline storage unavailable';return}
 button.disabled=true
 try{
  const c=await caches.open(cacheName),paths=[0,1].map(n=>'/'+(id*2+n)+'.webp')
  if((await offlineIds()).includes(id)){
   await Promise.all(paths.map(p=>c.delete(p)))
   button.textContent='Download for offline reading'
  }else{
   button.textContent='Saving artwork…'
   await Promise.race([window.navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(reject,18000))])
   await c.addAll(paths)
   button.textContent='Saved offline · Remove'
  }
 }catch{button.textContent='Download failed · Retry'}
 finally{button.disabled=false}
}
export async function offlineButton(button,id){
 if(!button)return
 try{if((await offlineIds()).includes(id))button.textContent='Saved offline · Remove'}catch{}
}
export function settings(ctx,setMotion){
 const {panel,btn,byId,saved}=ctx
 const wrap=document.createElement('section')
 wrap.className='preferences'
 panel.append(wrap)
 const mixes={'epoch-v1':'Dawn · original score',river:'River courts · South Asia',steppe:'Steppe · Central Asia',harbor:'Harbor · Mediterranean',rain:'Gentle rain',sea:'Ocean surf',wind:'Evening wind'}
 wrap.innerHTML='<h2>Experience</h2><div class=preferencesGrid><div><label>Soundscape<select id=mix>'+Object.entries(mixes).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select></label><small>Original interpretations and ambient sounds. Choosing a track starts playback.</small><label>Motion<select id=motion><option value=system>Follow device</option><option value=reduce>Reduce motion</option><option value=full>Full animation</option></select></label><label>Artwork loading<select id=dataUse><option value=auto>Preload nearby stories</option><option value=light>Save data · current story only</option></select></label><label>Reader language<select id=language><option value=en>English · complete documentaries</option><option value=hi>हिन्दी · पाँच भागों में सारांश</option></select></label><small>Applies when opening a story. You can also change language inside the reader.</small></div><div><h3>Offline library</h3><small>Downloads include story text and artwork on this browser. Music, polls, accounts and discussions require a connection.</small><div id=offlineList></div><button class=outline id=downloads>Download bookmarks</button><small id=saveStatus role=status></small><h3>Open as an app</h3><p>Use your browser’s Install app or Add to Home Screen command.</p>'+(install?'<button id=install class=primary>Install Epoch</button>':'')+'<div class=row>'+btn('fullscreen','Toggle fullscreen')+'</div></div></div>'
 const input=(id,key,init,change)=>{
  const el=wrap.querySelector('#'+id)
  el.value=localStorage.getItem('epoch:'+key)||init
  el.onchange=()=>{localStorage.setItem('epoch:'+key,el.value);change?.(el.value)}
 }
 input('motion','motion','system',setMotion)
 input('language','language','en')
 input('dataUse','data','auto')
 const mix=wrap.querySelector('#mix')
 mix.value=currentTrack()
 mix.onchange=()=>changeTrack(mix.value)
 if(install)wrap.querySelector('#install').onclick=async e=>{await install.prompt();install=null;e.target.hidden=true}
 async function list(){
  const ids=await offlineIds()
  wrap.querySelector('#offlineList').innerHTML=ids.map(id=>btn('full:'+id,byId(id).title,'timelineRow')).join('')||'<p>No downloads yet.</p>'
 }
 list().catch(()=>{})
 const bulk=wrap.querySelector('#downloads'),status=wrap.querySelector('#saveStatus')
 bulk.onclick=async()=>{
  bulk.disabled=true
  try{
   if(!saved.length){status.textContent='Bookmark a story first.';return}
   const stored=await offlineIds()
   for(const id of saved){
    if(stored.includes(id)||!byId(id))continue
    status.textContent='Saving '+byId(id).title
    const b=document.createElement('button')
    await download(b,id)
    if(!b.textContent.startsWith('Saved'))throw Error()
   }
   status.textContent='Bookmarks available offline.'
   await list()
  }catch{status.textContent='Could not save all bookmarks. Check your connection or browser storage.'}
  finally{bulk.disabled=false}
 }
}
