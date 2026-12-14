const exhibits=[
 ['A punch-marked coin','Mauryan India','maurya','Small marks crowd one face of this coin. Turn it over to compare the much quieter reverse. The relief and thickness in this viewer are illustrative. Both faces use Sujit Kumar’s photograph.','India_Mauryan_emperor_Ashoka_Punch-marked_Coin.jpg'],
 ['The Great Pyramid','Giza',0,'Compare the photograph with an idealized reconstruction of the outer shape. Look at the difference between the smooth original casing and the stepped surface visible today.'],
 ['The Sarnath Buddha','India',14,'Look at the position of the hands, the wheel below them and the tiny figures near the base. In Buddhist art the turning wheel recalls the beginning of the teaching.'],
 ['A page from the Gutenberg Bible','Mainz',25,'Compare the repeating black letters with the colored decoration. A printed page could still require the work of a skilled hand.'],
 ['A portrait of Shah Jahan','Mughal India',29,'The artist places objects of royal power in a carefully ordered space. Consider how the globe changes the scale of the figure above it.'],
 ['The Catalan Atlas','Mediterranean world',22,'Find the seated ruler associated with Mali. Gold in his hand makes a distant trading economy legible to a European viewer.'],
 ['A court giraffe','Ming China',27,'Notice the relationship between the attendant and the animal. A court painter recorded an extraordinary journey by making its traveler stand still.'],
 ['An ocean drawn from memory','Pacific',53,'Trace the relationships between island names on the chart associated with Tupaia. The marks reflect a meeting of navigational traditions.']
]
export function museum({panel,media,esc,btn}){
 const root=document.createElement('section')
 root.className='museum';panel.append(root)
 let item=0,turn=0,zoom=1,pan=[0,0],model=true
 function display(){
  const [name,origin,id,caption,file]=exhibits[item],coin=!item,pyramid=item===1
  const [filename,author,licence]=coin?[file,'Sujit kumar','CC BY-SA 4.0']:media[id]
  const show3d=model&&(coin||pyramid)
  const src='/'+id+'.webp'
  root.innerHTML='<div class=case><div class=stage tabindex=0 aria-label="Drag to inspect or use the controls below">'+
  (show3d&&coin?'<div class="piece coin"><i></i><i></i></div>':show3d?'<div class="piece pyramid"><i></i><i></i><i></i><i></i></div>':'<img class=piece alt="'+esc(name)+'" src="'+src+'">')+
  '</div><div class=objectControls><button aria-label="Zoom out">−</button><button aria-label="Reset view">Reset</button><button aria-label="Zoom in">+</button>'+(show3d?'<button>'+(coin?'Flip':'Rotate')+'</button>':'')+'</div></div>'+
  '<div class=objectInfo><small>Gallery · '+(item+1)+' / '+exhibits.length+'</small><h2>'+name+'</h2><small>'+origin+'</small><p>'+caption+'</p><small>'+(show3d?'Illustrative 3D model · Drag to turn':'Photograph · Zoom and drag to inspect')+'</small>'+
  (coin||pyramid?'<button class="swap outline">'+(show3d?'View photograph':'View 3D model')+'</button>':'')+
  '<div><a href="https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(filename)+'" target=_blank rel=noopener>'+esc(author)+' · '+esc(licence)+' ↗</a></div>'+
  '<div class=row><button class=previous>← Previous</button><button class=next>Next object →</button></div></div>'
  const stage=root.querySelector('.stage'),piece=root.querySelector('.piece')
  let drag
  function apply(){
   if(show3d&&pyramid)piece.style.setProperty('--half',piece.offsetWidth/2+'px')
   pan=pan.map((v,i)=>Math.max(-1,Math.min(1,v/((i?stage.clientHeight:stage.clientWidth)*.45*zoom)))*(i?stage.clientHeight:stage.clientWidth)*.45*zoom)
   piece.style.transform='translate('+pan[0]+'px,'+pan[1]+'px) scale('+zoom+') '+(show3d?(pyramid?'rotateX(-18deg) ':'')+'rotateY('+turn+'deg)':'')
  }
  function reset(){turn=pyramid?34:0;zoom=1;pan=[0,0];apply()}
  function scale(n){zoom=Math.min(4,Math.max(1,zoom+n));if(zoom===1)pan=[0,0];apply()}
  reset()
  if(show3d&&pyramid&&window.ResizeObserver){
   const observer=new ResizeObserver(()=>{if(piece.isConnected)apply();else observer.disconnect()})
   observer.observe(piece)
  }
  root.querySelectorAll('.objectControls button').forEach((b,i)=>b.onclick=[()=>scale(-.5),reset,()=>scale(.5),()=>{turn+=coin?180:45;apply()}][i])
  stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,turn,...pan];piece.style.transition='none'}
  stage.onpointermove=e=>{if(!drag)return
   const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
   if(show3d&&zoom===1)turn=drag[2]+dx*1.3
   else if(zoom>1)pan=[drag[3]+dx,drag[4]+dy]
   apply()
  }
  stage.onpointerup=stage.onpointercancel=()=>{drag=null;piece.style.transition='';if(coin&&show3d)turn=Math.round(turn/180)*180;apply()}
  stage.onkeydown=e=>{if(e.key==='+'||e.key==='-')scale(e.key==='+'?.5:-.5)
   if(e.key.startsWith('Arrow')){e.preventDefault();const move=e.key==='ArrowLeft'||e.key==='ArrowUp'?-35:35
    if(show3d&&zoom===1)turn+=Math.sign(move)*(coin?180:45)
    else pan[e.key==='ArrowLeft'||e.key==='ArrowRight'?0:1]+=move
    apply()}}
  if(root.querySelector('.swap'))root.querySelector('.swap').onclick=()=>{model=!model;display()}
  function next(n){item=(item+n+exhibits.length)%exhibits.length;model=true;display();panel.closest('dialog').scrollTop=0}
  root.querySelector('.previous').onclick=()=>next(-1)
  root.querySelector('.next').onclick=()=>next(1)
 }
 display()
}
const paths=[
 ['At the Hyphasis','326 BCE · Alexander’s exhausted troops refused to march farther east. Imagine that they agreed to one more season.','A messenger arrives from a neighboring court.','Invite the rulers to trade','The first caravan arrives. Two courts ask for exclusive trading rights.','Continue east','The expedition lengthens. Local guides disagree about the next crossing.','Make a binding agreement','A few courts gain influence. Rivals build alternative trade routes and the alliance starts to fray.','Keep several routes open','The expedition breaks into smaller delegations. New contacts outlast the temporary camps.',1],
 ['Rome survives in the west','476 CE · The western imperial office disappears. Imagine that the court at Ravenna survives.','The treasury has enough for one reform.','Share tax revenue with cities','City councils reopen local granaries. Ravenna has less authority over prices.','Restore the central courier network','Letters arrive faster. Towns object to paying for a service used mainly by officials.','Convene a regional council','The empire slowly becomes a federation. Imperial titles survive, but the meaning of citizenship changes.','Keep power in Ravenna','The palace records impressive reforms. Beyond its roads, people turn to local rulers instead.',3],
 ['After a different Waterloo','1815 · Napoleon lost at Waterloo. Imagine a French victory that leaves the wider coalition intact.','What does the new government in Paris offer?','Call a peace conference','Delegates arrive, but insist on guarantees before recognizing the government.','Hold a constitutional vote','Public debate begins while European courts wait to see who holds power.','Accept limits on the emperor','A fragile constitutional monarchy takes shape, dependent on promises that each side interprets differently.','Defend personal rule','Negotiators depart. One victory cannot resolve the deeper dispute over Europe’s balance of power.',15],
 ['Steam on the Hooghly','18th century · Industrialization took off in Britain. Imagine a different concentration of early investment in Bengal.','Where does a coalition of merchants invest?','Improve river transport','Freight moves faster. Boat builders ask to share the proceeds.','Fund textile workshops','Production rises. Independent weavers worry about losing control of their work.','Create worker-owned cooperatives','Families pool tools, spreading new techniques along the river. Credit remains a constant challenge.','Concentrate ownership','A few firms grow quickly. When demand falls, entire neighborhoods bear the cost.',null]
]
export function alternate({panel,btn}){
 const root=document.createElement('div')
 root.className='fork';panel.append(root)
 let index=0,choices=[]
 function paint(){
  const row=paths[index],n=choices.length
  root.innerHTML='<div class=over>Alternate history · Fiction</div><h2>What if?</h2><select aria-label="Scenario">'+paths.map((p,i)=>'<option '+(i===index?'selected':'')+'>'+p[0]+'</option>').join('')+'</select><p>'+row[1]+'</p><div class=branch><h3>'+row[2]+'</h3>'+choices.map((c,i)=>'<section><small>'+row[3+4*i+2*c]+'</small><p>'+row[4+4*i+2*c]+'</p></section>').join('')+'</div>'+
  (n===2?'<small>One imagined ending. Which assumption would you challenge?</small>':'<div class=decide><button class=outline>'+row[3+4*n]+'</button><button class=outline>'+row[5+4*n]+'</button></div>')+
  '<div class=row>'+(n?'<button class=undo>← Reconsider</button><button class=again>Start over</button>':'')+(row[11]!==null?btn('full:'+row[11],'Actual history'):'')+'</div>'
  root.querySelector('select').onchange=e=>{index=e.target.selectedIndex;choices=[];paint()}
  root.querySelectorAll('.decide button').forEach((b,i)=>b.onclick=()=>{choices.push(i);paint();root.lastElementChild.scrollIntoView({block:'nearest'})})
  if(n){root.querySelector('.undo').onclick=()=>{choices.pop();paint()};root.querySelector('.again').onclick=()=>{choices=[];paint()}}
 }
 paint()
}
