// Generate the original score at build time. No synthesis on visitor devices.
import {writeFileSync} from 'node:fs'
const chords=[[38,45,53,57],[34,41,50,53],[36,43,52,55],[33,40,49,52],[38,45,53,60],[41,48,53,57],[31,38,46,53],[33,40,49,57]]
const motif=[62,65,69,72,69,65,64,62,57,62,65,69,67,64,61,57]

function score(name,theme,transposition,tempo){
 const ambience=['wind','rain','sea'].includes(name)
 const motif=theme||[0]
 let seed=39,last=0,breeze=0
 function noise(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/2147483648-1
 }
 const sampleRate=24000,beat=tempo,length=ambience?16:128*beat,frames=Math.round(length*sampleRate)
 const left=new Float32Array(frames),right=new Float32Array(frames)
 const wave=new Float32Array(65536)
 for(let j=0;j<wave.length;j++)wave[j]=Math.sin(2*Math.PI*j/wave.length)
 function note(key,start,duration,volume,kind,pan=0){
  const bow=kind==='bow',drum=kind==='drum',pluck=kind==='pluck'
  const hz=440*2**((key+transposition-69+(bow?pan*.1:0))/12)
  const speed=hz*65536/sampleRate,attack=bow?.34:kind==='wind'?.14:.02
  const count=Math.round(duration*sampleRate),offset=Math.round(start*sampleRate)
  let phase=0
  for(let i=0;i<count;i++){
   const t=i/count,idx=(offset+i)%frames
   const env=t<attack?t/attack:(1-t)/(1-attack)
   const amp=volume*(.5-.5*Math.cos(Math.PI*env))
   const sample=amp*(wave[phase&65535]+(bow?.19:pluck?.28:0)*wave[(phase*2)&65535]+(bow?.09:0)*wave[(phase*3)&65535])
   left[idx]+=sample*(1-pan)
   right[idx]+=sample*(1+pan)
   phase+=drum?(108+43*Math.max(0,1-t*4)**2)*65536/sampleRate:speed
  }
 }
 for(let step=0;!ambience&&step<128;step++){
  const next=step*beat
  const bar=Math.floor(step/8)%16,i=step%8,ch=chords[bar%8]
  if(!i){
   ch.forEach((n,j)=>note(n,next+j*.055,beat*11,.087-j*.012,'bow',j%2?.36:-.36))
   note(ch[0]+12,next,beat*9,.053,'bass')
  }
  if(i===0||i===6&&bar%2||i===3&&bar>7)note(30,next,.86,.052,'drum')
  if(i%2===0||bar%4===3)note(ch[[0,1,2,3,2,1,3,1][i]]+12,next,1.55,.062,'pluck',Math.sin(step)*.53)
  if(i===0||i===4)note(motif[(bar*2+i/4)%16]+(bar>7?0:-12),next,beat*4.4,.054,'wind',.14)

 }

 // Keep the mix gentle on small speakers. Taper both ends to zero.
 const samples=new Float32Array(frames)
 let peak=0
 for(let i=0;i<frames;i++){
  const a=(frames+i-3823)%frames,b=(frames+i-8779)%frames
  let mix=(left[i]+right[i])*.5+.18*left[a]+.10*right[b]
  if(ambience){
   const t=i/sampleRate,n=noise()
   last+=.055*(n-last);breeze+=.009*(last-breeze)
   mix=name==='rain'?n*.06+last*.27:name==='sea'?(last*.65+n*.023)*(.6+.37*Math.cos(t*Math.PI/4)):breeze*(.52+.36*Math.cos(t*Math.PI/8))
  }
  const edge=Math.min(1,i/(sampleRate*.22),(frames-1-i)/(sampleRate*.42))
  samples[i]=mix*(.5-.5*Math.cos(Math.PI*edge))
  peak=Math.max(peak,Math.abs(samples[i]))
 }
 const wav=Buffer.alloc(44+2*frames)
 wav.write('RIFF',0)
 wav.writeUInt32LE(wav.length-8,4)
 wav.write('WAVEfmt ',8)
 wav.writeUInt32LE(16,16)
 wav.writeUInt16LE(1,20)
 wav.writeUInt16LE(1,22)
 wav.writeUInt32LE(sampleRate,24)
 wav.writeUInt32LE(sampleRate*2,28)
 wav.writeUInt16LE(2,32)
 wav.writeUInt16LE(16,34)
 wav.write('data',36)
 wav.writeUInt32LE(frames*2,40)
 for(let i=0;i<frames;i++)wav.writeInt16LE(Math.round((ambience?6200:13500)*samples[i]/peak),44+i*2)
 writeFileSync(new URL('./web/'+name+'.wav',import.meta.url),wav)
}
score('epoch-v1',motif,0,.42)
score('river',[62,65,67,69,72,69,67,65,62,60,62,65,67,65,62,60],2,.5)
score('steppe',[57,62,69,65,60,69,65,62,53,57,62,65,69,72,69,65],-2,.37)
score('harbor',[69,72,74,76,74,72,69,67,65,62,65,69,67,65,62,60],3,.46)
for(const name of ['wind','rain','sea'])score(name,null,0,.42)
