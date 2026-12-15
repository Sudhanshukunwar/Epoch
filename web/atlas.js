import {coast,boundaries} from './mapdata.js'
// Longitudes and latitudes mark one place connected with each narrative.
const places=[[31.13,29.98],[73.5,32.9],[85.8,20.2],[12.49,41.9],[108.9,34.3],[-1.8,55.67],[68.14,27.33],[83,25.3],[112,39],[-4.75,50.67],[109,48],[-8,12.9],[8.27,50],[118.8,32],[78,27.17],[2.37,48.85],[74.5,31.6],[-80.65,28.57],[-89.62,17.22],[1.17,45.05],[44.4,33.3],[78.58,25.45],[139.7,35.7],[18.4,43.86],[21,52.23],[13.38,52.52],[175,-38]]
const journeys={
 1:[[22.5,40.75],[26,40],[35,36],[32,31],[43,36],[52,30],[66,36],[73.5,32.9]],
 4:[[108.9,34.3],[94.7,40.1],[76,39.5],[67,39.6],[62,37.7],[51,35],[36,36]],
 11:[[-8,12.9],[0,17],[10,24],[31,30],[39.8,21.4]],
 13:[[119,32],[122,29],[109,14],[104,1],[95,6],[80,6],[75,11],[65,16],[55,16],[47,10],[40,-3]],
 26:[[-149,-17],[-160,-21],[-177,-31],[175,-38]]
}
export const times={
 100:['Rome|Ships at the port of Ostia feed an imperial capital.','South Asia|Kushan rulers connect the northwest to Central Asia.','China|Han officials maintain frontier garrisons along trading corridors.'],
 400:['Europe|Two imperial courts govern the eastern and western Roman territories.','India|Gupta patronage supports Sanskrit learning and religious monuments.','Americas|Teotihuacan exerts influence far beyond the Valley of Mexico.'],
 800:['Europe|Charlemagne is crowned emperor in Rome.','West Asia|Harun al-Rashid rules the Abbasid caliphate.','Asia|Tang China trades with Indian Ocean merchants through Guangzhou.'],
 1300:['South Asia|Alauddin Khalji rules from Delhi.','Africa|Gold and salt travel across the Sahara during the rise of Mali.','East Asia|The Yuan court rules China from Khanbaliq, present-day Beijing.'],
 1500:['India|Vijayanagara draws merchants to a vast capital on the Tungabhadra.','Europe|Printers in Venice produce editions of ancient Greek texts.','China|Ming kilns at Jingdezhen supply markets around the world.','Americas|Roads connect the Andes under Inca rule.','Africa|Songhai rulers govern commerce along the Niger.'],
 1700:['India|Aurangzeb campaigns in the Deccan as Maratha power persists.','Japan|Tokugawa rule links the regional domains to Edo.','Europe|The death of Charles II leaves the Spanish succession contested.'],
 1800:['South Asia|The Maratha Confederacy and East India Company compete for influence.','France|Napoleon holds office as First Consul.','Caribbean|The Haitian Revolution is transforming Saint-Domingue.'],
 1914:['Europe|The assassination at Sarajevo is followed by a series of declarations of war.','India|Indian troops travel to the Western Front.','Japan|Japan enters the war against Germany.'],
 1960:['Africa|Seventeen African countries gain independence this year.','Asia|India and Pakistan sign the Indus Waters Treaty.','Europe|Berlin remains divided, a year before the Wall goes up.']
}
const palette=['#f09262','#cea656','#b4cd85','#92d6cf','#b59bda','#cf7588','#83b1df','#ecb7a3','#c5c8ed','#ffdc96','#96c3a4']
const rad=Math.PI/180
let points
function terrain(){
 if(points)return points
 points=[]
 coast.forEach((cuts,k)=>{
  const lat=k-89,cl=Math.cos(lat*rad)
  for(let j=0;j<cuts.length-1;j+=2){
   for(let lon=Math.ceil(cuts[j]);lon<=cuts[j+1];lon+=Math.max(1,Math.round(1/cl))){
    points.push([Math.sin(lon*rad)*cl,Math.sin(lat*rad),Math.cos(lon*rad)*cl,Math.floor((90-lat)/2)*180+Math.floor((lon+180)/2)])
   }
  }
 })
 return points
}
export function atlas({panel,stories,current,btn,reduce},compare=false){
 const years=Object.keys(times)
 let idx=stories.indexOf(current()),year=4,mode=compare,selected=-1
 let [lon,lat]=mode?[65,25]:places[stories[idx].id]
 let drag,targets=[],colors=[],spin,frame
 panel.insertAdjacentHTML('beforeend','<div class="atlas"><div class=planet><canvas tabindex="0" aria-label="Globe. Use arrow keys or drag to rotate. Select a story below."></canvas><div class=mapHint>Drag to rotate · Tap a point</div></div><div class=mapTools><div class=mapSwitch><button>Stories</button><button>Empires & eras</button></div><div class=mapDetail></div></div></div>')
 const canvas=panel.querySelector('.planet canvas'),g=canvas.getContext('2d'),detail=panel.querySelector('.mapDetail')
 const switches=panel.querySelectorAll('.mapSwitch button')
 canvas.width=canvas.height=780
 const land=terrain()
 function render(){
  if(!canvas.isConnected)return
  const co=Math.cos(lon*rad),so=Math.sin(lon*rad),ca=Math.cos(lat*rad),sa=Math.sin(lat*rad)
  function project([x,y]){
   const h=Math.cos(y*rad),z=h*Math.cos((x-lon)*rad),v=Math.sin(y*rad)
   return [390+359*h*Math.sin((x-lon)*rad),390-359*(v*ca-z*sa),z*ca+v*sa]
  }
  g.clearRect(0,0,780,780)
  const grad=g.createRadialGradient(260,210,20,390,390,364)
  grad.addColorStop(0,'#314344');grad.addColorStop(.85,'#142426');grad.addColorStop(1,'#0c181c')
  g.beginPath();g.arc(390,390,360,0,Math.PI*2);g.fillStyle=grad;g.fill();g.strokeStyle='#b7bbb280';g.lineWidth=1.6;g.stroke()
  function curve(path,color,width){
   g.beginPath();let visible=false
   for(const p of path){const [x,y,z]=project(p);if(z>0){if(visible)g.lineTo(x,y);else g.moveTo(x,y)}visible=z>0}
   g.strokeStyle=color;g.lineWidth=width;g.stroke()
  }
  for(let y=-60;y<=60;y+=30)curve(Array.from({length:121},(_,i)=>[i*3,y]),'#c2d8dc30',1)
  for(let x=0;x<360;x+=30)curve(Array.from({length:61},(_,i)=>[x,i*3-90]),'#c2d8dc30',1)
  for(const [x,y,z,index] of land){
   const front=z*co+x*so,depth=front*ca+y*sa
   if(depth<=0)continue
   const n=mode?colors[index]:-1
   g.fillStyle=n>=0&&(selected<0||n===selected)?palette[n]:(mode?'#65716a':'#aba689')
   const size=depth*2+2.4
   g.fillRect(388+359*(x*co-z*so),388-359*(y*ca-front*sa),size,size)
  }
  targets=[]
  if(!mode){
   const path=journeys[stories[idx].id]
   if(path){
    const line=[]
    for(let i=1;i<path.length;i++){
     const [a,b]=path[i-1],[x,y]=path[i],dx=(x-a+540)%360-180
     for(let j=0;j<=20;j++)line.push([a+dx*j/20,b+(y-b)*j/20])
    }
    curve(line,'#ffae64',4)
   }
   for(const i of [...stories.keys()].filter(i=>i!==idx).concat(idx)){
    const [x,y,z]=project(places[stories[i].id])
    if(z<=0)continue
    targets.push({i,x,y})
    g.beginPath();g.arc(x,y,i===idx?12:7,0,2*Math.PI);g.fillStyle=i===idx?'#ff7950':'#fff5d7';g.fill()
    g.strokeStyle='#1b1714';g.lineWidth=3;g.stroke()
    if(i===idx){g.beginPath();g.arc(x,y,21,0,2*Math.PI);g.strokeStyle='#ffae86';g.stroke()}
   }
  }
 }
 function rotate(x,y){
  cancelAnimationFrame(spin)
  const start=performance.now(),a=lon,b=lat,dx=((x-a)%360+540)%360-180
  function move(t){
   if(!canvas.isConnected)return
   const u=reduce?1:Math.min(1,(t-start)/540),p=u*u*(3-2*u)
   lon=a+dx*p;lat=b+(y-b)*p;render()
   if(u<1)spin=requestAnimationFrame(move)
  }
  spin=requestAnimationFrame(move)
 }
 function display(){
  switches.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(mode))))
  panel.querySelector('.mapHint').textContent=mode?'Drag to rotate · Select a territory below':'Drag to rotate · Tap a point'
  const s=stories[idx],yearKey=years[year],list=mode?years:stories
  const [names,row]=boundaries[yearKey]
  colors=[];row.replace(/(\d+)(.)/g,(_,n,c)=>{for(let i=0;i<+n;i++)colors.push(c.charCodeAt(0)-65)})
  detail.innerHTML='<div class=chronos><button aria-label="Earlier">‹</button><strong>'+(mode?yearKey+' CE':s.date)+'</strong><button aria-label="Later">›</button></div><input type=range aria-label="Timeline" min=0 max="'+(list.length-1)+'" value="'+(mode?year:idx)+'"><div class=period></div>'
  function change(n){
   if(n<0||n>=list.length)return
   if(mode){year=n;selected=-1}else{idx=n;rotate(...places[stories[n].id])}
   display()
  }
  const arrows=detail.querySelectorAll('.chronos button')
  arrows[0].disabled=(mode?year:idx)===0;arrows[1].disabled=(mode?year:idx)===list.length-1
  arrows.forEach((b,i)=>b.onclick=()=>change((mode?year:idx)+(i?1:-1)))
  const range=detail.querySelector('input')
  range.oninput=()=>{
   detail.querySelector('strong').textContent=mode?years[range.value]+' CE':stories[range.value].date
   if(!mode)rotate(...places[stories[range.value].id])
   else {selected=-1;colors=[];boundaries[years[range.value]][1].replace(/(\d+)(.)/g,(_,n,c)=>{for(let i=0;i<+n;i++)colors.push(c.charCodeAt(0)-65)});render()}
  }
  range.onchange=()=>{change(+range.value);detail.querySelector('input').focus({preventScroll:true})}
  const box=detail.querySelector('.period')
  if(mode){
   box.innerHTML='<select aria-label="Focus on historical territory"><option value="-1">All selected territories</option>'+names.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')+'</select><small>Approximate snapshots · Uncolored areas lack a selected layer.</small><h3>Meanwhile, elsewhere</h3>'+times[yearKey].map(t=>{const [place,text]=t.split('|');return '<p><b>'+place+'</b> '+text+'</p>'}).join('')+'<a target=_blank rel=noopener href="https://github.com/aourednik/historical-basemaps">A. Ourednik · Historical Basemaps ↗</a>'
   box.querySelector('select').onchange=e=>{
    selected=+e.target.value
    const samples=land.filter(p=>colors[p[3]]===selected)
    if(selected<0||!samples.length)return render()
    const [x,y,z]=samples.reduce((sum,p)=>sum.map((v,i)=>v+p[i]),[0,0,0])
    rotate(Math.atan2(x,z)/rad,Math.atan2(y,Math.hypot(x,z))/rad)
   }
  }else{
   box.innerHTML='<select aria-label="Globe story">'+stories.map((v,i)=>'<option '+(i===idx?'selected':'')+'>'+v.title+'</option>').join('')+'</select><p>'+s.a+'</p><small>'+s.place+(journeys[s.id]?' · Illustrative route':' · Representative location')+'</small><div class=row>'+btn('full:'+s.id,'Read story','primary')+btn('open:'+s.id,'Preview')+'</div><a href="https://www.naturalearthdata.com/" target=_blank rel=noopener>Land data · Natural Earth ↗</a>'
   box.querySelector('select').onchange=e=>change(e.target.selectedIndex)
  }
  render()
 }
 switches.forEach((b,i)=>b.onclick=()=>{mode=!!i;selected=-1;display();if(!mode)rotate(...places[stories[idx].id])})
 canvas.onpointerdown=e=>{cancelAnimationFrame(spin);canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,lon,lat]}
 canvas.onpointermove=e=>{
  if(!drag)return
  lon=drag[2]-(e.clientX-drag[0])*160/canvas.clientWidth
  lat=Math.max(-80,Math.min(80,drag[3]+(e.clientY-drag[1])*150/canvas.clientHeight))
  cancelAnimationFrame(frame);frame=requestAnimationFrame(render)
 }
 canvas.onpointercancel=()=>drag=null
 canvas.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<7){
   const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*780/r.width,y=(e.clientY-r.top)*780/r.height
   const dist=t=>Math.hypot(x-t.x,y-t.y)
   const t=targets.sort((a,b)=>dist(a)-dist(b))[0]
   if(t&&dist(t)<28){idx=t.i;display();rotate(...places[stories[idx].id])}
  }
  drag=null
 }
 canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();rotate(lon+(e.key==='ArrowRight'?15:e.key==='ArrowLeft'?-15:0),Math.max(-80,Math.min(80,lat+(e.key==='ArrowUp'?10:e.key==='ArrowDown'?-10:0))))}}
 display()
}

