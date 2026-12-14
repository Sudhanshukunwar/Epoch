// An original 16-bar score. Schedule a few beats ahead on the Web Audio clock.
let ctx,bus,verb,compressor,timer,next,step=0,active=false,level=.42,mode=0
const chords=[[38,45,53,57],[34,41,50,53],[36,43,52,55],[33,40,49,52],[38,45,53,60],[41,48,53,57],[31,38,46,53],[33,40,49,57]]
const motif=[62,65,69,72,69,65,64,62,57,62,65,69,67,64,61,57]
function setup(){
 ctx=new AudioContext()
 bus=ctx.createGain();bus.gain.value=0
 compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-15
 bus.connect(compressor);compressor.connect(ctx.destination)
 verb=ctx.createConvolver()
 const impulse=ctx.createBuffer(2,ctx.sampleRate*2.8,ctx.sampleRate)
 for(let c=0;c<2;c++){
  const data=impulse.getChannelData(c)
  for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length)**3
 }
 verb.buffer=impulse
 const wet=ctx.createGain();wet.gain.value=.32;verb.connect(wet);wet.connect(bus)
 next=ctx.currentTime+.06
}
function note(key,start,duration,volume,kind,pan=0){
 const osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter(),side=ctx.createStereoPanner()
 const hz=440*2**((key-69)/12)
 osc.type=kind==='bow'?'sawtooth':kind==='pluck'?'triangle':'sine'
 osc.frequency.value=hz
 if(kind==='drum'){
  osc.frequency.setValueAtTime(115,start);osc.frequency.exponentialRampToValueAtTime(43,start+.19)
 }
 if(kind==='bow')osc.detune.value=pan*10
 filter.frequency.value=kind==='bow'?Math.min(780,hz*3.4):1700
 filter.Q.value=.4
 side.pan.value=pan
 const attack=kind==='bow'?duration*.36:kind==='wind'?.17:.012
 gain.gain.setValueAtTime(.0001,start);gain.gain.linearRampToValueAtTime(volume,start+attack)
 if(kind==='bow'||kind==='wind')gain.gain.linearRampToValueAtTime(volume*.67,start+duration*.68)
 gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
 osc.connect(filter);filter.connect(gain);gain.connect(side);side.connect(bus);side.connect(verb)
 osc.onended=()=>{osc.disconnect();filter.disconnect();gain.disconnect();side.disconnect()}
 osc.start(start);osc.stop(start+duration+.04)
}
function schedule(){
 if(!active||document.hidden)return
 next=Math.max(next,ctx.currentTime+.025)
 const beat=[.42,.49,.38][mode]
 while(next<ctx.currentTime+.55){
  const bar=Math.floor(step/8)%16,i=step%8,ch=chords[bar%8]
  if(!i){
   ch.forEach((n,j)=>note(n,next+j*.055,beat*11,.087-j*.012,'bow',j%2?.36:-.36))
   note(ch[0]-12,next,beat*9,.095,'bass')
  }
  if(i===0||i===6&&bar%2||i===3&&bar>7)note(30,next,.86,mode===1?.078:.21,'drum')
  if(i%2===0||mode===2)note(ch[[0,1,2,3,2,1,3,1][i]]+12,next,1.55,.062,'pluck',Math.sin(step)*.53)
  if(i===0||i===4)note(motif[(bar*2+i/4)%16]+(bar>7?0:-12),next,beat*4.4,.054,'wind',.14)
  step++;next+=beat
 }
}
function paintButtons(){
 document.querySelectorAll('[data-do=music]').forEach(el=>{
  el.setAttribute('aria-pressed',String(active))
  el.title=active?'Pause music':'Play music'
  el.setAttribute('aria-label',el.title)
  el.innerHTML='<span class="soundBars" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></span><span class="soundLabel">'+(active?'Music on':'Music')+'</span>'
 })
 const volume=document.querySelector('#volume')
 if(volume){volume.value=level*100;volume.oninput=()=>{level=volume.value/100;if(active)bus.gain.setTargetAtTime(level,ctx.currentTime,.06)}}
}
function visibility(){
 if(!ctx)return
 if(active&&!document.hidden){ctx.resume();schedule()}else ctx.suspend()
}
document.addEventListener('visibilitychange',visibility)
export function musicUI(id){
 mode=['2','16','21','23','24'].includes(String(id))?1:['1','5','10','13','15'].includes(String(id))?2:0
 paintButtons()
}
export async function toggleMusic(){
 if(!ctx)setup()
 if(active){
  active=false;clearInterval(timer);bus.gain.setTargetAtTime(0,ctx.currentTime,.055)
  setTimeout(()=>{if(!active)ctx.suspend()},320)
 }else{
  await ctx.resume();active=true;bus.gain.setTargetAtTime(level,ctx.currentTime,.24)
  schedule();timer=setInterval(schedule,120)
 }
 paintButtons()
}