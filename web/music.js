const read=(key,fallback)=>{try{return localStorage.getItem('epoch:'+key)??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem('epoch:'+key,value)}catch{}}
let enabled=read('music','on')!=='off'
let level=Math.min(1,Math.max(0,Number(read('volume','.42'))))
if(!Number.isFinite(level))level=.42
if(!level)enabled=false

let track=read('mix','epoch-v1')
const allowed=['epoch-v1','river','steppe','harbor','rain','sea','wind']
if(!allowed.includes(track))track=allowed[0]
export function changeTrack(id){
 if(!allowed.includes(id)||!player)return
 track=id;save('mix',track)
 generation++;pending=false;clearInterval(ramp)
 player.pause();player.src='/'+track+'.wav'
 enabled=true;save('music','on')
 if(!level){level=.42;save('volume',level)}
 play()
}
export function currentTrack(){return track}
const player=typeof Audio==='function'?new Audio():null
let pending=false, blocked=false, generation=0, ramp
if(player){
 player.loop=true
 player.preload='auto'
 if(window.navigator?.onLine===false)blocked=true
 player.volume=level
 player.addEventListener('playing',()=>{blocked=false;paintButtons()})
 player.addEventListener('pause',paintButtons)
 player.addEventListener('error',()=>{pending=false;blocked=true;paintButtons()})
}
function play(){
 if(!enabled||!player||document.hidden||pending||window.navigator?.onLine===false)return
 clearInterval(ramp)
 player.volume=level
 if(!player.paused)return
 if(!player.src||player.error)player.src='/'+track+'.wav'
 const token=++generation
 pending=true
 player.play().catch(()=>{
  if(token===generation)blocked=true
 }).finally(()=>{
  if(token===generation){pending=false;paintButtons()}
 })
}
function pause(){
 generation++
 pending=false
 clearInterval(ramp)
 if(!player)return
 if(document.hidden||player.paused||player.volume!==level){player.pause();return}
 const start=performance.now()
 ramp=setInterval(()=>{
  const fraction=Math.max(0,1-(performance.now()-start)/120)
  player.volume=level*fraction
  if(!fraction){clearInterval(ramp);player.pause()}
 },12)
}
function paintButtons(){
 const active=!!(enabled&&player&&!player.paused&&!document.hidden&&!blocked)
 const waiting=enabled&&!active
 const label=waiting?'Play sound':active?'Music on':'Music off'
 document.querySelectorAll('[data-do=music]').forEach(el=>{
  el.setAttribute('aria-pressed',String(active))
  el.title=active?'Turn music off':'Play music'
  el.classList.toggle('waitingSound',waiting)
  el.setAttribute('aria-label',el.title)
  el.classList.toggle('sounding',!!active)
  el.innerHTML='<span class="soundBars" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></span><span class="soundLabel">'+label+'</span>'
 })
 const volume=document.querySelector('#volume')
 if(volume&&player){volume.parentElement.hidden=Math.abs(player.volume-level)>.001&&!player.paused;volume.value=level*100;volume.oninput=()=>{
  level=volume.value/100
  save('volume',String(level))
  if(level===0){enabled=false;save('music','off');pause();paintButtons()}
  else if(!enabled)toggleMusic()
  else if(player.paused)play()
  else player.volume=level
 }}
}
function unlock(event){
 if(event.target.closest?.('[data-do=music]'))return
 if(enabled&&player?.paused)play()
}
for(const type of ['pointerdown','touchend','click','keydown'])document.addEventListener(type,unlock,{capture:true,passive:true})
document.addEventListener('visibilitychange',()=>document.hidden?pause():play())
window.addEventListener('pageshow',()=>{if(!blocked)play()})
export function musicUI(){paintButtons()}
document.addEventListener('click',event=>{
 if(event.target.closest?.('[data-do=music]'))toggleMusic()
})
function toggleMusic(){
 enabled=!(enabled&&player&&!player.paused&&!blocked)
 save('music',enabled?'on':'off')
 if(enabled&&level===0){level=.42;save('volume',String(level))}
 if(enabled)play()
 else pause()
 paintButtons()
}
play()
paintButtons()
