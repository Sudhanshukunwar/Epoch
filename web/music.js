// Build the waveform once. Only a loop and a gain node run live.
let audio, gain, source, rendering, pauseTimer, rate=1
const read=(key,fallback)=>{try{return localStorage.getItem('epoch:'+key)??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem('epoch:'+key,value)}catch{}}
let enabled=read('music','on')!=='off'
let level=Math.min(1,Math.max(0,Number(read('volume','.42'))))
if(!Number.isFinite(level))level=.42
if(!level)enabled=false
const chords=[[38,45,53,57],[34,41,50,53],[36,43,52,55],[33,40,49,52],[38,45,53,60],[41,48,53,57],[31,38,46,53],[33,40,49,57]]
const motif=[62,65,69,72,69,65,64,62,57,62,65,69,67,64,61,57]

async function score(){
 const sampleRate=24000,beat=.42,length=128*beat,frames=Math.round(length*sampleRate)
 const buffer=audio.createBuffer(2,frames,sampleRate)
 const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
 const wave=new Float32Array(8192)
 for(let j=0;j<wave.length;j++)wave[j]=Math.sin(2*Math.PI*j/wave.length)
 function note(key,start,duration,volume,kind,pan=0){
  const bow=kind==='bow',drum=kind==='drum',pluck=kind==='pluck'
  const hz=440*2**((key-69+(bow?pan*.1:0))/12)
  const speed=hz*8192/sampleRate,attack=bow?.34:kind==='wind'?.14:.02
  const count=Math.round(duration*sampleRate),offset=Math.round(start*sampleRate)
  let phase=0
  for(let i=0;i<count;i++){
   const t=i/count,idx=(offset+i)%frames
   const env=t<attack?t/attack:(1-t)/(1-attack)
   const amp=volume*env*env
   const sample=amp*(wave[phase&8191]+(bow?.19:pluck?.28:0)*wave[(phase*2)&8191]+(bow?.09:0)*wave[(phase*3)&8191])
   left[idx]+=sample*(1-pan)
   right[idx]+=sample*(1+pan)
   phase+=drum?(69+48*Math.max(0,1-t*4)**2)*8192/sampleRate:speed
  }
 }
 for(let step=0;step<128;step++){
  const next=step*beat
  const bar=Math.floor(step/8)%16,i=step%8,ch=chords[bar%8]
  if(!i){
   ch.forEach((n,j)=>note(n,next+j*.055,beat*11,.087-j*.012,'bow',j%2?.36:-.36))
   note(ch[0],next,beat*9,.095,'bass')
  }
  if(i===0||i===6&&bar%2||i===3&&bar>7)note(30,next,.86,.118,'drum')
  if(i%2===0||bar%4===3)note(ch[[0,1,2,3,2,1,3,1][i]]+12,next,1.55,.062,'pluck',Math.sin(step)*.53)
  if(i===0||i===4)note(motif[(bar*2+i/4)%16]+(bar>7?0:-12),next,beat*4.4,.054,'wind',.14)

 }
 // Circular stereo reflections keep the ambience continuous across the loop.
 let peak=.001
 for(let c=0;c<2;c++){
  const data=buffer.getChannelData(c),dry=data.slice()
  const a=c?4601:3823,b=c?8779:9281
  for(let i=0;i<frames;i++){
   data[i]+=.21*dry[(frames+i-a)%frames]+.12*dry[(frames+i-b)%frames]+.07*dry[(frames+i-2*b)%frames]
   peak=Math.max(peak,Math.abs(data[i]))
  }
 }
 return {buffer,length,scale:.65/peak}
}
function tempo(id){
 return ['2','16','21','23','24'].includes(String(id))?.91:['1','5','10','13','15'].includes(String(id))?1.06:1
}
function fade(){
 if(gain)gain.gain.setTargetAtTime(enabled&&!document.hidden?level:0,audio.currentTime,.035)
}
// Start a short D minor chord while the loop is being prepared.
function opening(){
 const now=audio.currentTime
 for(const hz of [146.83,220,293.66,349.23]){
  const tone=audio.createOscillator(),env=audio.createGain()
  tone.frequency.value=hz
  env.gain.setValueAtTime(0,now)
  env.gain.linearRampToValueAtTime(.055,now+.04)
  env.gain.exponentialRampToValueAtTime(.0001,now+1.8)
  tone.connect(env).connect(gain)
  tone.start(now)
  tone.stop(now+1.85)
 }
}
function play(){
 if(!enabled||document.hidden)return
 clearTimeout(pauseTimer)
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return
 if(!audio){
  audio=new Audio({latencyHint:'interactive'})
  gain=audio.createGain()
  gain.gain.value=0
  gain.connect(audio.destination)
  audio.onstatechange=paintButtons
 }
 // Call resume synchronously inside a gesture even when an autoplay request is pending.
 if(audio.state!=='running')audio.resume().catch(paintButtons)
 if(!rendering){
  fade()
  opening()
  rendering=new Promise(resolve=>setTimeout(resolve,0)).then(score).then(({buffer,length,scale})=>{
   source=audio.createBufferSource()
   source.buffer=buffer
   source.loop=true
   source.loopEnd=length
   source.playbackRate.value=rate
   const trim=audio.createGain()
   trim.gain.value=scale
   source.connect(trim).connect(gain)
   source.start()
   fade()
   paintButtons()
  }).catch(()=>{rendering=null;enabled=false;paintButtons()})
 }
 if(source)fade()
}
function pause(){
 if(!audio)return
 fade()
 clearTimeout(pauseTimer)
 pauseTimer=setTimeout(()=>{if(!enabled||document.hidden)audio.suspend().catch(()=>{})},250)
}
function paintButtons(){
 const active=enabled&&audio?.state==='running'&&!document.hidden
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
 if(volume){volume.value=level*100;volume.oninput=()=>{
  level=volume.value/100
  save('volume',String(level))
  if(level===0){enabled=false;save('music','off');pause();paintButtons()}
  else if(!enabled)toggleMusic()
  else fade()
 }}
}
function unlock(event){
 if(event.target.closest?.('[data-do=music]'))return
 if(enabled&&audio?.state!=='running')play()
}
for(const type of ['pointerdown','touchend','click','keydown'])document.addEventListener(type,unlock,{capture:true,passive:true})
document.addEventListener('visibilitychange',()=>document.hidden?pause():play())
window.addEventListener('pageshow',play)
export function musicUI(id){
 rate=tempo(id)
 if(source)source.playbackRate.setTargetAtTime(rate,audio.currentTime,.65)
 paintButtons()
}
document.addEventListener('click',event=>{
 if(event.target.closest?.('[data-do=music]'))toggleMusic()
})
function toggleMusic(){
 // The first press on a blocked player should resume it, never mute it.
 enabled=!(enabled&&audio?.state==='running')
 save('music',enabled?'on':'off')
 if(enabled&&level===0){level=.42;save('volume',String(level))}
 if(enabled)play()
 else pause()
 paintButtons()
}
paintButtons()
play()
