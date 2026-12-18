import {metadata} from './entry-index.js'
import {cover,backdrop,credit} from './gallery.js'
import {assemble,browse,matches as findEntries,continents} from './catalogue.js'
import {game} from './game.js'
import {historyTools} from './history.js'
import {dashboard,remember} from './dashboard.js'
import {previews} from './previews.js'
import {settings} from './settings.js'
import {hindi} from './hindi.js'
import {museum,alternate} from './museum.js'
import {archive,archiveMatches,shelves} from './archive.js'
import {passport,quiz,poll} from './activities.js'
import {atlas} from './atlas.js'
import {notes} from './notes.js'
import {musicUI} from './music.js'
import {stories} from './stories.js'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const icons={compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-3 6-5 2 3-6z',chat:'M21 11a9 9 0 0 1-13 8l-6 2 2-6a9 9 0 1 1 17-4M8 10h8M8 14h5',save:'M6 3h12v18l-6-4-6 4z',world:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',down:'M6 9l6 6 6-6',book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',shuffle:'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',x:'M6 6l12 12M6 18 18 6'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
$$('i').forEach(i=>i.outerHTML=icon(i.textContent))
const dialog=$('dialog'),panel=$('#panel')
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(action,title,cls='outline')=>'<button class="'+cls+'" data-do="'+action+'">'+title+'</button>'
let filtered=stories,pos=4,folk=false,me={},saved=[],timer,notice,room,chapter=0,story,version=0
const current=()=>filtered[pos], byId=id=>stories.find(s=>s.id===id)
function toast(t){clearTimeout(notice);$('#toast').textContent=t;notice=setTimeout(()=>$('#toast').textContent='',2100)}
function stop(){clearInterval(timer);version++}
// Only an opaque marker goes into browser history. Keep DOM, scroll offsets
// and reading state in this document, never in URLs or persistent storage.
let reopen=null,restoring=false,navigating=false
const backButton=$('#panelBack')
const visits=new Map()
let sessionKey=performance.now(),level=0
const marker=()=>({epoch:sessionKey,level})
const rootURL=location.pathname+location.search
history.replaceState(marker(),'',location.href)
function capture(){
 const view={pos,welcome,selection,selectedDate,y:scrollY,reading:!reader.hidden,offset:reader.scrollTop}
 if(dialog.open){
  // Never keep recovery keys or submitted credentials in the back stack.
  if(panel.querySelector('code'))return null
  view.panel={nodes:reopen?[]:[...panel.childNodes],wide:dialog.classList.contains('wide'),
   top:dialog.scrollTop,reopen,
   tab:panel.querySelector('.exploreTabs')?.scrollLeft||0}
 }
 return view
}
function savePage(){
 const state=capture()
 if(state)visits.set(level,state)
 else visits.delete(level)
}
function enter(url=location.href){
 if(restoring)return
 // Login and recovery are one temporary step, replaced by the requested reading.
 if(dialog.open&&panel.querySelector('code,input[type=password]')){
  history.replaceState(marker(),'',url)
  return
 }
 savePage()
 for(const i of visits.keys())if(i>level||i<level-32)visits.delete(i)
 level++
 history.pushState(marker(),'',url)
}
function resetNavigation(){
 visits.clear()
 level=0
 navigating=false
 sessionKey=performance.now()
 history.replaceState(marker(),'',rootURL)
}
function back(all=false){
 if(navigating)return
 readRequest++
 let target=level-1
 if(all)while(target>0&&visits.get(target)?.panel)target--
 if(target>=0&&history.state?.epoch===sessionKey){
  navigating=true
  history.go(target-level)
 }else if(dialog.open)dialog.close()
 else if(!reader.hidden)exitReader()
 else if(selection)landing()
}
backButton.onclick=()=>back()
dialog.oncancel=e=>{e.preventDefault();back()}
function restorePage(state){
 stop()
 readRequest++
 resumeAfterLogin=null
 readingTitle=''
 reopen=null
 restoring=true
 try{
  if(!state?.panel)dialog.close()
  if(!state){exitReader(false);landing();return}
  if(state.reading&&me.user&&libraryData){
   if(reader.hidden||pos!==state.pos)travel(state.pos,i=>mountReader(stories[i],false,i))
   reader.scrollTop=state.offset
   renderReading()
  }else{
   exitReader(false)
   if(state.selection){
    if(selection!==state.selection)timelineMode(state.selection)
    selectDate(state.selectedDate)
   }else if(selection||pos!==state.pos||welcome!==state.welcome){
    travel(state.pos,i=>paintScene(i,state.welcome))
   }
   scrollTo({top:state.y,behavior:'instant'})
  }
  const page=state.panel
  if(!page)return
  if(page.reopen)page.reopen(page.top)
  else{
   dialog.classList.toggle('wide',page.wide)
   panel.replaceChildren(...page.nodes)
   if(!dialog.open)dialog.showModal()
  }
  const strip=panel.querySelector('.exploreTabs')
  if(strip)strip.scrollLeft=page.tab
  dialog.scrollTop=page.top
  backButton.focus({preventScroll:true})
 }finally{restoring=false}
}
window.addEventListener('popstate',e=>{
 navigating=false
 checkExpiry()
 if(e.state?.epoch!==sessionKey){
  resetNavigation()
  restorePage(null)
  return
 }
 savePage()
 level=e.state.level
 const state=visits.get(level)
 visits.delete(level)
 restorePage(state)
})
function show(html){enter();reopen=null;readRequest++;dialog.classList.remove('wide');toggle(false);stop();panel.innerHTML=html+'<div id=error role=alert></div>';if(!dialog.open)dialog.showModal();dialog.scrollTop=0;panel.querySelector('input,textarea')?.focus()}
dialog.onclose=()=>{if(dialog.open)return;reopen=null;readRequest++;stop();readingTitle='';resumeAfterLogin=null;if(document.body.classList.contains('booting'))landing()}
dialog.onclick=e=>{if(e.target===dialog)back(true)}
function marks(){$$('[data-do^="mark:"]').forEach(b=>{let on=saved.includes(b.dataset.do.split(':')[1]);b.classList.toggle('marked',on);b.setAttribute('aria-label',on?'Remove bookmark':'Bookmark story');b.setAttribute('aria-pressed',on)})}
import {media} from './media.js'
const pages=["Great_Pyramid_of_Giza", "Battle_of_the_Hydaspes", "Ashoka", "Assassination_of_Julius_Caesar", "Silk_Road", "Viking_Age", "Mohenjo-daro", "The_Buddha", "Hua_Mulan", "King_Arthur", "Genghis_Khan", "Mansa_Musa", "Gutenberg_Bible", "Zheng_He", "Taj_Mahal", "Storming_of_the_Bastille", "Partition_of_India", "Apollo_11", "Tikal", "Lascaux", "Baghdad", "Rani_of_Jhansi", "Meiji_Restoration", "Western_Front_(World_War_I)", "World_War_II", "Fall_of_the_Berlin_Wall", "Polynesian_navigation"]
// Camera focal point, visual motif and three short beats for each work.
const direction=`52,30|pyramid|Limestone arrives by river. At Giza, the workers build upward, course by course.|A ruler remembered in stone|Khufu’s enormous tomb survives. So does this tiny figure of the king.|How many people does it take to build a monument to one man?
66,40|river|Across the flooded Hydaspes, Porus waits. Alexander crosses upstream under cover of darkness.|The far bank|Porus loses the battle. Alexander leaves him in power. Farther east, the Macedonian army refuses to march on.|At the next river, the soldiers decide where an empire ends.
48,43|edict|Ashoka takes Kalinga. His own account remembers the families scattered by his victory.|Words cut into rock|The emperor orders his remorse made public. Rock edicts carry his words across the empire.|Whose account is missing from the stone?
55,52|senate|Caesar enters a meeting of the Senate. The conspirators close in.|The Ides of March|The senators leave a dead dictator behind. Outside, their hopes of restoring the republic unravel.|Civil war clears the way for Augustus.
43,44|route|Silk travels west, passing from one merchant to another across the length of Asia.|The return journey|Horses travel east. Reports from the envoy Zhang Qian draw the Han court closer to Central Asia.|There was never just one Silk Road.
50,46|sea|In 793, raiders reach Lindisfarne. The fear recorded there echoes in later images of raids on other shores.|Beyond the raid|A ship carved into stone preserves another part of the story. Ships carry settlers and merchants, too.|The same sea connects ports and exposes them to attack.
52,58|city|Walk the streets of Mohenjo-daro. Beneath the brickwork, covered drains carry water away.|The Great Bath|Steps descend into a pool lined with carefully sealed bricks. Its precise purpose remains a mystery.|A city speaks through its plumbing, even when its script stays silent.
50,28|wheel|Tradition tells of a seeker who tries extremes of comfort and hunger before finding a middle way.|A name on a pillar|Centuries later, an inscription at Lumbini records Ashoka’s visit to the Buddha’s birthplace.|How does a teaching travel beyond the lifetime of its teacher?
45,42|route|In the ballad, a daughter sees her father’s name on the rolls and rides out in his place.|Homecoming|After years away, Mulan returns home. Only now do her companions learn who rode beside them.|The ballad endures. Its heroine’s identity remains a legend.
47,35|wheel|A king gathers a court. Storytellers add lovers and rivals, among them Tristan and Isolde.|A king woven in thread|Geoffrey of Monmouth’s account helps turn Arthur into a conquering monarch. Later romances add the Round Table.|A legendary king takes on the ideals of each age.
53,44|route|On the steppe, leaders assemble around Temüjin. In 1206 they name him Genghis Khan.|An expanding empire|Former rivals serve under a single ruler. His armies carry destruction far beyond Mongolia.|Later generations cross Eurasia along the routes of conquest.
48,36|route|Mansa Musa leaves Mali for Mecca. In Cairo, the gold he distributes astonishes observers.|A reputation travels|Stories of his wealth reach Mediterranean mapmakers. They place the ruler of Mali on their maps.|A pilgrimage redraws a distant world’s picture of Africa.
54,58|press|A compositor sets letters one by one. The press transfers a whole page in a single impression.|A closer look|Printers reuse the metal letters. Artists still add colored initials and ornament by hand.|A printed page can still bear the touch of a single hand.
56,60|sea|Zheng He sails from Ming China. His crews use monsoon winds to cross the Indian Ocean.|An extraordinary arrival|A giraffe arrives at the Ming court through diplomatic exchanges with Bengal. An artist records the encounter.|What else crossed the ocean with the fleets?
50,34|dome|On the Yamuna, Shah Jahan commissions a tomb for Mumtaz Mahal. Its reflection completes the symmetry.|The patron|Court artists depict the emperor standing above the world. At Agra, the river and gardens frame an expression of grief.|Two portraits of power, one in paint and one in marble.
43,52|crowd|Paris, 14 July. A crowd searching for gunpowder approaches the gates of the Bastille.|The fortress falls|The governor surrenders. Artists turn a chaotic afternoon into an enduring image of revolution.|How did a prison become a symbol of liberty?
48,38|border|Leaders meet to decide how British India will be divided. Punjab and Bengal face new borders.|August 1947|Independence arrives alongside mass displacement. Families board overcrowded trains in search of safety.|A familiar journey becomes a border crossing.
52,31|orbit|Aldrin stands on the Moon. In his visor, the photographer and the lunar module appear in miniature.|Four days earlier|A Saturn V lifts three men from Florida. Two will walk on the surface. One will circle above them.|What does home look like from another world?
48,45|pyramid|Temple roofs break through the canopy at Tikal. Rival Maya courts build cities across the lowlands.|History in stone|Carvers at cities such as Copán preserve the signs and images of a world of competing dynasties.|The cities change. Maya languages and communities endure.
50,40|torch|A pool of lamplight moves over limestone. The slope of a wall becomes the back of an animal.|In the dark|Pigment follows the contours of the rock. The artists leave no written explanation of their work.|What did the animals look like in moving firelight?
46,47|city|Al-Mansur plans a capital beside the Tigris. Four roads converge on the center of a ring of walls.|A city of learning|Generations of scholars gather in Baghdad. The much later Mustansiriyya school preserves a courtyard built for study.|Ideas translated in Baghdad travel far beyond its walls.
53,45|crowd|The revolt spreads from Meerut to Delhi. In Jhansi, British forces close in on the fort.|Lakshmibai|The queen of Jhansi escapes the siege and continues resisting. She dies in 1858, the year the Crown takes control.|A defeated ruler becomes an emblem of resistance.
50,48|press|The shogun returns governing authority to the emperor. A political order more than two centuries old breaks apart.|The Meiji era|Reformers centralize power. Schools and railways reshape ordinary life as Japan expands its influence overseas.|Who bears the cost of a nation’s transformation?
52,45|border|An assassination in Sarajevo sets armies in motion. Across the Western Front, movement slows to a crawl.|In the trenches|Soldiers from across the world endure years of fighting. The armistice finally comes in November 1918.|The fighting stops. The empires that sent them are coming apart.
50,38|border|Germany invades Poland in 1939. In China, full-scale war with Japan has already raged for two years.|A war across continents|Cities fall into ruin. In Europe, Nazi Germany and its collaborators murder six million Jews in the Holocaust.|In 1945, millions face the question of where to go home.
51,56|wall|A confused announcement sends East Berliners to the crossings. Crowds build on both sides of the wall.|An open border|The guards open the gates. People chip away at the barrier that separated families for decades.|Less than a year later, Germany reunites.
49,54|sea|Navigators follow stars, winds and long ocean swells. Voyagers from East Polynesia reach Aotearoa.|An ocean of knowledge|Centuries later, the navigator Tupaia helps chart Pacific islands for European travelers.|For those who can read it, the ocean is a route between homes.`.split('\n').map(line=>line.split('|'))
const $id=id=>document.getElementById(id)
const scene=$id('scene'),painting=$id('painting'),artifact=$id('artifact'),cap=$id('caption'),end=$id('ending'),focusDot=$id('focus'),title=$id('title'),cue=$id('cue'),play=$('[data-do=play]')
const canvas=$('canvas'),g=canvas.getContext('2d')
let reduce=false
function setMotion(value){
 reduce=value==='reduce'||value!=='full'&&matchMedia('(prefers-reduced-motion: reduce)').matches
 document.body.classList.toggle('reduced',reduce)
}
setMotion(localStorage.getItem('epoch:motion'))
const clamp=n=>Math.max(0,Math.min(1,n)),ease=n=>{n=clamp(n);return n*n*(3-2*n)}
let welcome=true
let p=0,playing=false,previous=0,mx=0,my=0,dx=0,dy=0,start=0,lastMode='',lastCaption=-1
let frameWidth=0,frameHeight=0,scrollRange=1
const max=()=>scrollRange
const touchScreen=matchMedia('(pointer:coarse)')
const veil=$id('veil'),dim=$id('dim'),meter=$id('meter')
function toggle(on){
 playing=on;play.innerHTML=on?'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 3l14 9-14 9z"/></svg>'
 play.title=on?'Pause animation':'Play animation';play.setAttribute('aria-label',on?'Pause animation':'Play animation')
}
// The range stays mounted throughout the gesture, including viewport changes.
const rail=$id('ruler'),slider=$id('timeline'),ticks=$id('ticks')
let fullIndex=assemble(metadata),selection=null,selectedDate=0
const eraCard=$('#eraCard')
function timelineMode(rows){
 if(!rows.length)return
 enter(rootURL)
 if(!reader.hidden)exitReader(false)
 dialog.close()
 landing()
 selection=rows
 selectedDate=0
 slider.max=rows.length-1
 document.body.classList.add('historyMode')
 eraCard.hidden=false
 cue.dataset.do='home'
 cue.innerHTML='Return to films '+icon('down')
 ruler()
 slider.focus({preventScroll:true})
}
function selectDate(i){
 if(i!==selectedDate)readRequest++
 selectedDate=Math.max(0,Math.min(selection.length-1,i))
 const row=selection[selectedDate]
 backdrop(selection,selectedDate,esc)
 slider.value=selectedDate
 slider.setAttribute('aria-valuetext',row.date+' · '+row.name)
 rail.style.setProperty('--at',selectedDate/Math.max(1,selection.length-1)*100+'%')
 eraCard.querySelector('small').textContent=row.date+'  ·  '+(selectedDate+1)+' / '+selection.length
 eraCard.querySelector('h2').textContent=row.name
 eraCard.querySelector('p').textContent=row.type+' · '+(row.countries.join(' · ')||'International')
 $('#eraOpen').dataset.do=row.action
 $('#eraOpen').textContent=row.type==='Documentary'?'Read documentary':'Read '+row.type.toLowerCase()
}
function openEntry(id){
 const item=fullIndex.find(r=>r.id===id)
 return requireReading(item?.name||'this entry',data=>{
  const row=data.articles.find(r=>r.id===id)
  const related=fullIndex?.filter(x=>x.id!==id&&(x.groups.some(g=>row.groups.includes(g))||x.countries.some(c=>row.countries.includes(c)))).sort((a,b)=>Math.abs(a.year-row.year)-Math.abs(b.year-row.year)).slice(0,3)||[]
  show('<article class=chronicle><small>'+esc(row.type+' · '+row.date)+'</small><h2>'+esc(row.name)+'</h2><div class=origin>'+esc(row.continents.map(c=>continents[c]).join(' · '))+'<br>'+esc(row.countries.join(' · '))+'</div><figure class="articleArt"><img src="'+cover(id)[0]+'" alt="'+esc(cover(id)[1].replaceAll('_',' '))+'"><figcaption>'+credit(id,esc)+'</figcaption></figure>'+row.body.map((p,i)=>'<h3>'+(row.type==='Biography'?['Early life','Work and turning points','Historical significance']:['Setting','Turning point','Consequences and evidence'])[i]+'</h3><p>'+esc(p)+'</p>').join('')+'<h3>Sources & further reading</h3>'+row.sources.map(url=>'<a class=sourceLink href="'+esc(url)+'" target=_blank rel=noopener>'+esc(new URL(url).hostname.replace(/^www\\./,''))+' ↗</a>').join('')+(related.length?'<h3>Related reading</h3>'+related.map(r=>btn(r.action,esc(r.name))).join(''):'')+'</article>')
  dialog.classList.add('wide')
 })
}
slider.max=stories.length-1
let dragging=false,slideFrame=0
function ruler(){
 if(selection){
  const last=selection.length-1
  const stride=Math.max(1,Math.ceil(last*124/innerWidth))
  ticks.innerHTML=selection.map((r,i)=>'<span class=tick style="left:'+100*i/Math.max(1,last)+'%">'+(i%stride===0&&(i===0||i===last||last-i>=stride/2)?'<b>'+Math.abs(r.year)+(r.year<0?' BCE':'')+'</b>':'')+'</span>').join('')
  selectDate(selectedDate);return
 }
 const count=stories.length-1
 const gap=Math.max(2,Math.ceil(count*95/Math.max(250,innerWidth*.9)))
 slider.value=pos
 slider.setAttribute('aria-valuetext',welcome?'Choose a date on the timeline':stories[pos].date+' · '+stories[pos].title)
 rail.style.setProperty('--at',pos/count*100+'%')
 const labels=[pos]
 for(const index of [0,count,...stories.map((_,i)=>i)]){
  if(index%gap!==0&&index!==count)continue
  if(labels.every(n=>Math.abs(n-index)>=gap))labels.push(index)
 }
 ticks.innerHTML=stories.map((s,i)=>'<span class="tick'+(i===pos?' selected':'')+'" style="left:'+i/count*100+'%">'+(labels.includes(i)?'<b>'+esc(s.date)+'</b>':'')+'</span>').join('')
}
function slide(){
 slideFrame=0
 const i=Number(slider.value)
 if(selection){selectDate(i);return}
 if(welcome||pos!==i)paintScene(i)
}
function settle(){
 if(!dragging&&!slideFrame&&(selection?selectedDate:pos)===Number(slider.value))return
 cancelAnimationFrame(slideFrame)
 slide()
 dragging=false
 rail.classList.remove('scrubbing')
 if(!selection)enhance(pos)
}
slider.addEventListener('pointerdown',()=>{
 dragging=true;clearTimeout(warmTimer);toggle(false)
 rail.classList.add('scrubbing')
})
slider.addEventListener('input',()=>{
 if(!dragging){slide();if(!selection)enhance(pos);return}
 if(!slideFrame)slideFrame=requestAnimationFrame(slide)
})
slider.addEventListener('keydown',e=>{
 if(welcome&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(selection)$("#eraOpen").click();else go(Number(slider.value))}
})
slider.addEventListener('change',settle)
for(const type of ['pointerup','pointercancel','blur'])slider.addEventListener(type,()=>{
 if(dragging)settle()
})
// Tiny local WebP copies make every stop usable before its full images arrive.
const frames=new Map()
let warmTimer,revision=0,retryTimer
const lean=()=>window.navigator?.connection?.saveData||localStorage.getItem('epoch:data')==='light'
const canDecode=()=>!!window.Image?.prototype.decode
const full=n=>'/'+n+'.webp'
const frameURL=n=>!canDecode()||frames.get(n)?.decoded?full(n):previews[n]
function cacheFrame(n,priority='high'){
 const hit=frames.get(n)
 if(hit){
  frames.delete(n);frames.set(n,hit)
  if(priority==='high')hit.img.fetchPriority='high'
  return hit.ready
 }
 const img=new window.Image()
 img.decoding='async';img.fetchPriority=priority
 const record={img,decoded:false}
 img.src=full(n)
 record.ready=img.decode().then(()=>{record.decoded=true;return img}).catch(err=>{
  if(frames.get(n)===record)frames.delete(n)
  throw err
 })
 frames.set(n,record)
 while(frames.size>(lean()?4:8))frames.delete(frames.keys().next().value)
 return record.ready
}
function warm(s){
 if(dragging||window.navigator.onLine===false||lean()||!canDecode()||!s)return
 cacheFrame(+s.id*2,'low').catch(()=>{})
}
function enhance(i){
 clearTimeout(warmTimer)
 clearTimeout(retryTimer)
 const token=++revision,k=Number(stories[i].id)*2
 if(!canDecode())return
 const valid=()=>token===revision&&pos===i&&!dragging
 const upgrade=async j=>{
  const n=k+j
  try{
   await cacheFrame(n,j?'low':'high')
   if(!valid())return
   const art=$('.visual'),img=j?artifact.firstElementChild:painting
   if(img.getAttribute('src')!==full(n))img.src=full(n)
   if(art){
    const picture=art.querySelectorAll('img')[j]
    if(picture.getAttribute('src')!==full(n))picture.src=full(n)
    if(+art.dataset.image===j)art.style.setProperty('--art','url("'+full(n)+'")')
   }
  }catch{
   if(valid()&&window.navigator.onLine!==false){
    clearTimeout(retryTimer)
    retryTimer=setTimeout(()=>{if(valid())retry()},1100)
   }
  }
 }
 let retries=0
 function retry(){
  if(retries++<2){upgrade(0);upgrade(1)}
 }
 upgrade(0);upgrade(1)
 warmTimer=setTimeout(()=>{
  if(!valid()||!frames.get(k)?.decoded)return
  for(const delta of [-1,1])warm(stories[(i+delta+stories.length)%stories.length])
 },400)
}
window.addEventListener('online',()=>enhance(pos))
function travel(i,commit){
 clearTimeout(warmTimer)
 i=(i+stories.length)%stories.length
 commit(i)
 enhance(i)
}
function stepBy(n){if(selection)selectDate((selectedDate+n+selection.length)%selection.length);else go(pos+n)}
function go(i){readRequest++;travel(i,paintScene)}
function landing(){
 const index=stories.findIndex(s=>s.id==='1')
 travel(index,i=>paintScene(i,true))
}
function paintScene(i,opening=false){
 if(selection){backdrop(null);selection=null;delete $('#eraOpen').dataset.do;slider.max=stories.length-1;eraCard.hidden=true;document.body.classList.remove('historyMode')}
 const sameOpening=welcome&&!opening&&stories[i].id==='1'
 welcome=opening
 document.body.classList.toggle('welcome',welcome)
 updateRange()
 document.body.classList.remove('booting')
 pos=(i+stories.length)%stories.length;const s=current(),k=+s.id*2
 toggle(false);scrollTo(0,0);if(!sameOpening)start=performance.now()-(dragging?1700:0);p=0;lastCaption=-1
 const source=welcome?full(k):frameURL(k)
 if(!sameOpening&&painting.getAttribute('src')!==source)painting.src=source
 artifact.firstElementChild.src=frameURL(k+1)
 painting.alt=welcome?"A historical painting of two rulers meeting on a battlefield":media[k][0];artifact.firstElementChild.alt=media[k+1][0]
 $id('relief').hidden=true;$id('relief').style.display=k===2?'':'none'
 const heading=welcome?'Epoch':k===2?'Alexander <em>&amp; Porus</em>':s.title
 $('h1').innerHTML=heading
 title.style.setProperty('--size',Math.min(15,178/(k===2?17:s.title.length+1))+'vw')
 $id('byline').textContent=welcome?'':(s.legend?'Folklore · ':'')+s.place+'  /  '+s.date
 $('.position b').textContent=String(pos+1).padStart(2,'0')
 $id('pin').dataset.do='mark:'+s.id
 if(welcome){
  cap.style.opacity=artifact.style.opacity=end.style.opacity=0
  end.inert=true;end.style.pointerEvents='none'
  cap.querySelector('p').textContent=cap.querySelector('.over').textContent=''
  cue.dataset.do='timeline'
  cue.innerHTML='Explore the timeline'+icon('down')
  lastMode=''
 }else cue.dataset.do='scroll'
 $('#ending h2').textContent=welcome?'':direction[s.id][5]
 $('#ending .over').textContent=welcome?'':s.title+' · '+s.date
 document.title=welcome?'Epoch — A Journey Through the Ages':s.title+' — Epoch'
 if(!reduce&&reader.hidden&&!dragging&&!welcome)$('h1').animate([{opacity:.18},{opacity:1}],{duration:300})
 musicUI(s.id);ruler();marks()
}
// Browser controls can slide in and out many times during one swipe.
// Keep the artwork, projection, canvas and scroll distance in one coordinate system.
function updateRange(){
 scrollRange=Math.max(1,$('main').offsetHeight-frameHeight-(touchScreen.matches?Math.min(144,frameHeight*.24):0))
}
function resize(){
 const w=innerWidth,h=innerHeight,mobile=touchScreen.matches
 if(mobile&&w===frameWidth&&Math.abs(h-frameHeight)<=Math.min(144,frameHeight*.24))return
 const widthChanged=w!==frameWidth
 frameWidth=w;frameHeight=h
 const extra=mobile?Math.min(144,h*.24):0
 stage.style.setProperty('--frame',h+'px')
 stage.style.setProperty('--bleed',extra+'px')
 updateRange()
 if(canvas.width!==w)canvas.width=w
 if(canvas.height!==h)canvas.height=h
 if(widthChanged&&!dragging)ruler()
}
window.onresize=resize
window.onpointermove=e=>{if(e.pointerType!=='mouse')return;mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5}
for(const event of ['wheel','touchstart'])window.addEventListener(event,()=>{if(playing)toggle(false)},{passive:true})
window.onkeydown=e=>{if(dialog.open||e.target===slider)return;if(!reader.hidden){if(e.key==='Escape')back();if(e.key==='/'){e.preventDefault();library(false)}return}if(e.key==='ArrowRight')stepBy(1);if(e.key==='ArrowLeft')stepBy(-1);if(e.key==='/'){e.preventDefault();library(false)}if(e.code==='Space'&&e.target===document.body){e.preventDefault();toggle(!playing)}}
function tick(t){
 requestAnimationFrame(tick)
 const dt=Math.max(0,Math.min(40,t-previous));previous=t
 if(dialog.open||document.hidden||selection)return; if(!reader.hidden){renderReading();return}
 if(playing){p=Math.min(1,p+dt/29000);scrollTo(0,p*max());if(p>=1)toggle(false)}
 else {
  const target=clamp(scrollY/max())
  p=reduce||Math.abs(target-p)<.00005?target:p+(target-p)*(1-Math.exp(-dt/62))
 }
 const s=current(),[point,shape,beat,subtitle,second]=direction[s.id],w=frameWidth,h=frameHeight,m=w<680
 const [x,y]=point.split(',').map(Number)
 dx+=(mx-dx)*.06;dy+=(my-dy)*.06
 const move=reduce?0:1,zoom=welcome?0:ease((p-.04)/.43),turn=welcome?0:ease((p-.39)/.22),out=ease((p-.77)/.18),intro=reduce?1:ease((t-start)/1700)
 const scale=1+move*(.052*(1-intro)+.39*zoom+.14*turn+(touchScreen.matches?0:.008*Math.sin(t*.00045)))
 scene.style.transform='translate3d('+((50-x)*zoom*.65+dx*.65)*move+'%,'+((46-y)*zoom*.42+dy*.65)*move+'%,0) scale('+scale+')'
 if(welcome){
  const progress=ease(p)
  title.style.transform='translateY('+((1-intro)*18-progress*14)*move+'%)'
  title.style.opacity=1-progress*.55
  veil.style.opacity=.13;dim.style.opacity=0
  meter.style.transform='scaleX(0)'
  draw(shape,reduce?0:t/1000,w,h,0,0,s.id)
  return
 }
 title.style.transform='translateY('+((1-intro)*18-p*185)*move+'%) scale('+(1+move*p*.8)+')'
 title.style.opacity=1-ease((p-.025)/.13)
 $id('relief').style.opacity=1-ease(p/.2)
 veil.style.opacity=.13+.81*ease(p/.18)
 dim.style.opacity=.83*turn-.28*out
 const a=ease((p-.12)/.085)*(1-ease((p-.406)/.095)),b=ease((p-.48)/.1)*(1-ease((p-.76)/.1))
 const ix=p<.48?0:1
 if(lastCaption!==ix){$('#caption .over').textContent=ix?subtitle:s.place+' · '+s.date;$('#caption p').textContent=ix?second:beat;lastCaption=ix}
 cap.style.opacity=a+b;cap.style.transform='translateY('+(-50+(1-a-b)*move*18)+'%)'
 focusDot.style.opacity=0
 focusDot.style.left=(Math.max(53,x)+2)+'%';focusDot.style.top=y+'%'
 artifact.style.opacity=turn*(1-out)
 artifact.style.transform='translateZ('+move*((turn-1)*650+(p-.6)*185)+'px) rotateY('+move*((1-turn)*42-6+dx*7+out*30)+'deg) rotateZ('+move*(p-.72)*8+'deg)'
 end.style.opacity=out;end.style.pointerEvents=out>.7?'auto':'none';end.inert=out<.7
 $('#longRead').hidden=p>.1;const mode=p<.1?'Scroll to enter':p>.91?'Replay':'Continue'
 if(mode!==lastMode){cue.innerHTML=mode+icon('down');lastMode=mode}
 meter.style.transform='scaleX('+p+')'
 draw(shape,reduce?0:t/1000,w,h,clamp((p-.16)/.29),ease((p-.16)/.12)*(1-ease((p-.52)/.12)),s.id)
}
function draw(shape,t,w,h,u,alpha,id,g=canvas.getContext("2d")){
 g.clearRect(0,0,w,h)
 const mobile=w<680
 g.save()
 for(let i=0;i<(mobile?32:85);i++){
 const k=(i*47%97)/97
 g.fillStyle='rgba(255,221,160,'+(.1+k*.43)+')'
 g.beginPath();g.arc(((i*.617+t*.003)%1)*w,((i*.377+10000-t*.016*(.4+k))%1)*h,.25+k*1.17,0,7);g.fill()
 }
 g.restore()
 if(alpha<.001)return
 g.save();g.globalAlpha=alpha
 g.translate(w*(mobile?.5:.69),h*(mobile?.34:.48))
 const size=Math.min(w*(mobile?.75:.38),h*.47)/400;g.scale(size,size)
 const glow=g.createRadialGradient(0,0,10,0,0,245);glow.addColorStop(0,'#0e0a08d1');glow.addColorStop(1,'#130f0a00')
 g.fillStyle=glow;g.fillRect(-250,-250,500,500)
 g.lineWidth=1.3;g.strokeStyle='#f9ecd4cc';g.fillStyle='#ff835b'
 const line=(...pts)=>{g.beginPath();pts.forEach(([x,y])=>g.lineTo(x,y));g.stroke()}
 const circle=(x,y,r,fill=false)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);if(fill)g.fill();else g.stroke()}
 const label=(s,x,y)=>{g.font='14px Georgia';g.textAlign='center';g.fillStyle='#fff4df';g.fillText(s,x,y);g.fillStyle='#ff835b'}
 const travel=(x,y,x2,y2)=>{g.setLineDash([4,6]);line([x,y],[x2,y2]);g.setLineDash([]);circle(x+(x2-x)*u,y+(y2-y)*u,6,true)}
 if(shape==='river'){
 for(let i=0;i<9;i++){g.beginPath();g.moveTo(-45+i*6,-180);g.bezierCurveTo(60,-50,-92+i*10,0,25+i*6,178);g.stroke()}
 label('Hydaspes',0,-190);label('Alexander',-110,45);label('Porus',110,45)
 for(let i=0;i<9;i++){const q=clamp(u*1.4-i*.042);circle(-130+q*220,-i*3-100*Math.sin(q*Math.PI),4,true)}
 }else if(shape==='pyramid'||shape==='dome'){
 for(let i=0;i<30*u;i++){const y=120-i*8,r=shape==='pyramid'?150-i*5:Math.sqrt(Math.max(0,1-(i/30)**2))*118;line([-r,y],[r,y]);if(i%3===0)circle(0,y,2,true)}
 line([-190,122],[190,122]);if(shape==='dome')for(const x of [-156,156])line([x,120],[x,120-210*u])
 }else if(shape==='sea'||shape==='route'){
 const names={4:['Han China','Central Asia'],5:['Scandinavia','British Isles'],8:['Home','Frontier'],10:['Mongolia','Central Asia'],11:['Mali','Mecca'],13:['China','East Africa'],26:['Polynesia','Aotearoa']}[id]
 for(let i=0;i<60;i++)circle((i*97%400)-200,(i*19%280)-140,1)
 for(let i=0;i<5;i++) {const x=-145+i*72,y=-65*Math.sin(i*.77);circle(x,y,4);if(i<4){const n=u;u=clamp(n*4-i);if(u>0)travel(x,y,x+72,-65*Math.sin((i+1)*.77));u=n}}
 label(names[0],-133,35);label(names[1],135,35)
 if(shape==='sea')for(let k=0;k<5;k++)line(...Array.from({length:83},(_,i)=>[i*4-166,75+k*10+Math.sin(i*.2+t)*4]))
 }else if(shape==='press'||shape==='edict'){
 for(let i=0;i<84*u;i++) {const x=i%12*23-135,y=Math.floor(i/12)*31-100;g.strokeRect(x,y,17,23);if(i%4===0)g.fillRect(x+3,y+3,11,17)}
 }else if(shape==='border'||shape==='wall'){
 for(let i=0;i<21;i++){const y=i*14-140,x=shape==='wall'?0:Math.sin(i*.82)*16;g.strokeRect(x,y,24,12);for(let j=0;j<5;j++){const sign=i%2?1:-1;circle(x+12+sign*(30+j*23+(id==16? -165:32)*u),y+5,2.6,true)}}
 }else if(shape==='torch'){
 const l=g.createRadialGradient(-130+u*270,0,0,-130+u*270,0,130);l.addColorStop(0,'#ffb55688');l.addColorStop(1,'#ffa85300');g.fillStyle=l;g.fillRect(-300,-250,600,500)
 }else{
 const radius=shape==='senate'?150-105*u:134
 circle(0,0,radius);circle(0,0,11,true)
 for(let i=0;i<32;i++){const a=i*Math.PI/16+u*.72;const x=Math.cos(a)*radius,y=Math.sin(a)*radius
 if(shape==='wheel'||shape==='city')line([0,0],[x*u,y*u])
 if(shape==='crowd'||shape==='senate')circle(x,y,4,true)
 if(shape==='orbit'&&i===0){circle(134*Math.cos(u*6.28),134*Math.sin(u*6.28),7,true);label('Moon',0,40)}
 if(shape==='city')circle(0,0,40+i*2*u)}
 }
 g.restore()
}

const sources={2:'https://www.thebharatrepo.com/archive/artifact/ashoka-major-rock-edict-xiii',8:'https://afe.easia.columbia.edu/main_pop/ps/ps_china-mulan.htm',9:'https://historyofwales.cymru/en/events/the-history-of-the-kings-of-britain'}
function credits(){
 const s=current(),id=+s.id
 const entries=media.slice(id*2,id*2+2).map(([file,artist,license],i)=>{
 const url='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file)
 const link=license.startsWith('CC BY')?'<a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/'+license.slice(3).toLowerCase().replaceAll(' ','/')+'/">'+license+'</a>':license
 return '<div><a target=_blank rel=noopener href="'+url+'"><img alt="" src="/'+(id*2+i)+'.webp"><span>'+esc(file.replaceAll('_',' '))+'<br><small>'+esc(artist)+'</small></span></a><small>'+link+' · Wikimedia Commons</small></div>'
 }).join('')
 show('<h2>'+s.title+'</h2><small>'+s.date+' · '+s.place+'</small><div class=list>'+entries+'</div><p>Images are resized and cropped for the screen. Paintings may depict events centuries later. Animated diagrams are interpretive and are not to scale.</p><div class=row><a class=outline target=_blank rel=noopener href="https://en.wikipedia.org/wiki/'+pages[id]+'">Historical context</a>'+(sources[id]?'<a class=outline target=_blank rel=noopener href="'+sources[id]+'">Further reading</a>':'')+'</div>')
}
import {books} from './documentaries.js'
const reader=document.createElement('article')
reader.id='reader';reader.hidden=true;reader.tabIndex=-1
document.body.insertBefore(reader,dialog)
const normalize=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
for(const s of stories){
 const [chapters,ref]=books[s.id]
 s.chapters=chapters;s.reference=ref
 s.time=Math.ceil((books[s.id][2]+notes[s.id].join(' ').split(/\s+/).length)/180)
 s.search=normalize([s.title,s.date,s.region,s.place,s.a,s.b,s.legend,hindi(s.id).title,...notes[s.id],...chapters.flat()].join(' '))
 s.publicIndex=s.search
 s.slug=normalize(s.title).replaceAll(' ','-')
}
const language=()=>['hi','es','fr'].includes(localStorage.getItem('epoch:language'))?localStorage.getItem('epoch:language'):'en'
const progressKey=s=>'epoch:reader:'+encodeURIComponent(me.user||'')+':'+language()+':'+s.id
function savedPosition(s){try{return Math.min(1,Math.max(0,Number(localStorage.getItem(progressKey(s)))||0))}catch{return 0}}
function savePosition(){if(!reader.hidden)try{localStorage.setItem(progressKey(current()),String(reader.scrollTop/Math.max(1,reader.scrollHeight-reader.clientHeight)))}catch{}}
let activeSection=-1,sections=[],lastPaint=-1
function library(only){
 show('<h2>'+(only?'Saved stories':'Stories')+'</h2><small>'+(only?'Bookmarks on this device':'Search documentaries, world history, people and folklore. Sign in to read full stories.')+'</small><div class=row>'+btn('explore:catalogue','All history')+btn('explore:world','World history')+btn('explore:tales','Folklore')+btn('explore:lives','People & biographies')+btn('explore:today','On this day')+'</div><input id=findStory type=search aria-label="Search full stories" placeholder="Try Ashoka, silk, or Berlin"><div class=choices><select aria-label="Region" id=region><option>All regions</option><option>India</option><option>Asia</option><option>Europe</option><option>Americas</option><option>Africa</option><option>Oceania</option><option>Antarctica</option><option>Folklore</option></select><select aria-label="Era" id=era><option>All eras</option><option>Ancient</option><option>Medieval</option><option>Early modern</option><option>Modern</option></select>'+btn('random','Surprise me','')+'</div><div id=matches role=status></div><div class="list stories"></div>')
 function results(){
 const q=normalize($('#findStory').value),region=$('#region'),era=$('#era')
 const matches=stories.filter((s,i)=>(!only||saved.includes(s.id))&&(!region.selectedIndex||s.region===region.value||region.value==='Asia'&&s.region==='India'||s.legend===region.value)&&(!era.selectedIndex||era.selectedIndex===(i<9?1:i<18?2:i<19?3:4))&&q.split(' ').every(word=>s.search.includes(word))&&(!/[\u0900-\u097f]/.test($('#findStory').value)||JSON.stringify(hindi(s.id)).includes($('#findStory').value.trim())))
 const extra=only||(!q&&!region.selectedIndex&&!era.selectedIndex)?[]:archiveMatches(q,region.selectedIndex?region.value:'',era.selectedIndex?era.value:'',normalize)
 if((q||region.selectedIndex||era.selectedIndex)&&!only&&fullIndex){
  for(const r of findEntries(fullIndex,$('#findStory').value)){
   if(!r.action.startsWith('entry:'))continue
   if(region.selectedIndex&&!({'Americas':['NA','SA'],India:['AS'],Asia:['AS'],Europe:['EU'],Africa:['AF'],Oceania:['OC'],Antarctica:['AN']}[region.value]||[]).some(c=>r.continents.includes(c)))continue
   if(region.value==='India'&&!r.countries.includes('India'))continue
   if(era.selectedIndex&&era.selectedIndex!==(r.year<500?1:r.year<1400?2:r.year<1750?3:4))continue
   extra.push({img:cover(r.id)[0],name:r.name,date:r.date,action:r.action})
  }
 }
 const total=matches.length+extra.length
 $('#matches').textContent=total+' '+(total===1?'story':'stories')
 $('.stories').innerHTML=matches.map(s=>{
 const v=savedPosition(s),mid=v>.02&&v<.985
 const match=q&&s.chapters.find(c=>normalize(c.join(' ')).includes(q))
 return '<div class=result><img loading=lazy src="'+previews[+s.id*2]+'" alt=""><div><small>'+s.date+' · '+s.place+(s.legend?' · Folklore':'')+'</small><h3>'+s.title+'</h3><small>'+(match?'In “'+esc(match[0])+'” · ':'')+s.time+' min read · '+s.chapters.length+' chapters</small><div class=options>'+btn('full:'+s.id,mid?'Resume · '+Math.round(v*100)+'%':'Read full story','readLink')+btn('open:'+s.id,'Preview','')+'</div></div></div>'
 }).join('')+extra.map(({name,date,img,action})=>'<div class=result>'+(img?'<img loading=lazy src="'+img+'" alt="">':'<span></span>')+'<div><small>'+esc(date)+'</small><h3>'+esc(name)+'</h3>'+btn(action,'Read story','readLink')+'</div></div>').join('')||'<p>'+(only&&!saved.length?'Save a story with its bookmark to find it here.':'No matches. Try another keyword or clear a filter.')+'</p>'
 }
 results();$$('#panel input,#panel select').forEach(el=>el.oninput=results)
}
function exitReader(clear=true){
 if(reader.hidden)return
 savePosition();reader.hidden=true;document.body.classList.remove('reading')
 for(const el of $$('body>main,body>header,body>footer,body>.side'))el.inert=false
 reader.replaceChildren()
 if(clear)history.replaceState(marker(),'',rootURL)
 scrollTo(0,0);p=0;start=performance.now()
 $('#longRead').focus({preventScroll:true})
}
let libraryTask=null,sessionVersion=0,libraryData=null,readRequest=0,readingTitle=''
function clearReading(){
 resetNavigation()
 sessionVersion++;libraryTask=null;libraryData=null
 for(const s of stories){s.chapters=books[s.id][0];s.search=s.publicIndex}
 if(!reader.hidden)exitReader()
}
function prepareLibrary(){
 if(libraryData)return Promise.resolve(libraryData)
 if(libraryTask)return libraryTask
 const version=sessionVersion
 libraryTask=fetch('/api/library',{cache:'no-store'}).then(async response=>{
  if(response.status===401)return null
  if(!response.ok)throw Error()
  const data=await response.json()
  if(version!==sessionVersion)return null
  for(const s of stories){
   s.chapters=data.books[s.id][0]
   s.search=s.publicIndex+' '+normalize(s.chapters.flat().join(' '))
  }
  return libraryData=data
 }).finally(()=>{if(version===sessionVersion)libraryTask=null})
 return libraryTask
}
async function requireReading(title,open){
 checkExpiry()
 const token=++readRequest
 const feedback=setTimeout(()=>{if(token===readRequest)toast('Opening '+title+'…')},130)
 try{
  const data=me.user===null?null:libraryData||await prepareLibrary()
  if(token!==readRequest)return
  checkExpiry()
  if(!data||token!==readRequest){
   if(me.user)expireSession()
   readingTitle=title
   resumeAfterLogin=()=>requireReading(title,open)
   auth('login')
   return
  }
  readingTitle=''
  open(data)
 }catch{
  if(token===readRequest)show('<h2>Unable to open story</h2><p>Check your internet connection and try again.</p>')
 }finally{
  clearTimeout(feedback)
  if($('#toast').textContent==='Opening '+title+'…')toast('')
 }
}
function documentary(s,link=true){
 requireReading(s.title,()=>travel(stories.indexOf(s),i=>mountReader(s,link,i)))
}
function mountReader(s,link,i){
 if(link)enter(rootURL+'#story/'+s.slug)
 savePosition();dialog.close()
 paintScene(i);const id=+s.id
 const next=stories[(pos+1)%stories.length]
 const lang=language(),hi=lang!=='en'
 const [summary,units,unit]={hi:['हिन्दी सारांश',' भाग','भाग '],es:['Resumen',' partes','Parte '],fr:['Résumé',' parties','Partie '],en:['',' chapters','Chapter ']}[lang]
 const text=hi?libraryData[lang==='hi'?'hindi':lang][id]:s
 const v=savedPosition(s),resume=v>.02&&v<.985
 remember(me.user,s.id)
 api('activity',{}).catch(()=>{})
 reader.hidden=false;document.body.classList.add('reading')
 for(const el of $$('body>main,body>header,body>footer,body>.side'))el.inert=true
 reader.innerHTML='<div class=readBar>'+btn('return',icon('left')+(level?'Back':'Preview'),'')+btn('search','Stories','')+'<select aria-label="Jump to chapter" id=jump>'+text.chapters.map(([name],i)=>'<option value="'+i+'">'+(i+1)+' / '+text.chapters.length+' · '+esc(name)+'</option>').join('')+'</select>'+btn('music','Music','')+btn('sources','Sources','')+btn('mark:'+s.id,icon('save'),'')+'<div id=readMeter></div></div>'+
 '<div class=readingGrid><div class=visual><img alt=""><img alt=""><canvas aria-hidden=true></canvas><button class=artCredit data-do=inspect></button></div>'+
 '<div class=copy lang="'+lang+'"><div class=front><div class=over>'+(s.legend||s.region)+' · '+s.date+'</div><h2>'+text.title+'</h2><small>'+s.place+' &nbsp; / &nbsp; '+(hi?summary:s.time+' min read')+' &nbsp; / &nbsp; '+text.chapters.length+units+'</small><div class=listenControls>'+'<label>Language <select id=readLanguage><option value=en>English · Full story</option><option value=hi>हिन्दी · सारांश</option><option value=es>Español · Resumen</option><option value=fr>Français · Résumé</option></select></label>'+btn('explore:atlas','Explore')+btn('know','Did you know?')+'<label>Volume <input aria-label="Music volume" id=volume type=range min=0 max=100></label></div></div>'+
 text.chapters.map(([name,...paras],i)=>'<section class=part><div class=over>'+unit+''+String(i+1).padStart(2,'0')+'</div><h3>'+esc(name)+'</h3>'+paras.map(para=>'<p>'+esc(para)+'</p>').join('')+'</section>').join('')+
 (hi?'':'<section class=afterword><div class=over>Afterword · '+esc(notes[id][1])+'</div><h3>'+esc(notes[id][0])+'</h3><p>'+esc(notes[id][2])+'</p><p>'+esc(notes[id][3])+'</p><blockquote>'+esc(notes[id][4])+'</blockquote>'+btn('know:'+id,'Compare sources & vote')+'</section>')+
 '<div class=notes><div class=over>Explore the evidence</div><p>Open an image to see its full frame. Art made long after an event reflects the artist’s own time. The moving diagrams are illustrative.</p>'+btn('sources','Artwork & credits','outline')+'<a href="https://en.wikipedia.org/wiki/'+pages[id]+'" rel=noopener target=_blank>Historical background ↗</a>'+(s.reference?'<a href="'+esc(s.reference)+'" rel=noopener target=_blank>Further reading ↗</a>':'')+'<div class=row>'+btn('quiz:'+s.id,'Collect a stamp','primary')+btn('discuss','Discuss this story')+btn('chapter:0','Start over')+btn('fullscreen','Fullscreen')+btn('explore:settings','Settings')+'</div><small>Next in time</small>'+btn('full:'+next.id,next.title,'nextRead')+'</div></div></div>'
 musicUI(s.id);sections=$$('.part');activeSection=-1;lastPaint=-1
 $$('.visual img').forEach((img,i)=>{img.src=frameURL(id*2+i);img.alt=media[id*2+i][0].replaceAll('_',' ')})
 const selector=$('#readLanguage')
 selector.value=lang
 selector.onchange=()=>{
  const section=activeSection
  savePosition()
  localStorage.setItem('epoch:language',selector.value)
  reader.hidden=true;mountReader(s,false,i)
  if(section>0)jumpTo(Math.min(section,4))
 }
 $('#jump').onchange=e=>jumpTo(+e.target.value)
 reader.scrollTop=resume?v*(reader.scrollHeight-reader.clientHeight):0
 marks();reader.focus({preventScroll:true});renderReading()
}
function jumpTo(i){reader.scrollTo({top:i?sections[i].getBoundingClientRect().top+reader.scrollTop-(innerWidth<=760?Math.min(innerHeight*.57,$('.visual').getBoundingClientRect().bottom+14):95):0,behavior:reduce||Math.abs(i-activeSection)>1?'instant':'smooth'})}
function inspect(){
 const n=current().id*2+Number($('.visual').dataset.image)
 const [file,artist,license]=media[n]
 show('<img style="width:100%;max-height:58svh;object-fit:contain" src="/'+n+'.webp" alt="'+esc(file)+'"><p>'+esc(file.replaceAll('_',' '))+'</p><small>'+esc(artist)+' · '+esc(license)+'</small><div class=row><a class=outline target=_blank rel=noopener href="https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file)+'">Open original ↗</a></div>')
}
function renderReading(){
 if(reader.hidden||lastPaint===reader.scrollTop&&reader.clientWidth===reader._w&&reader.clientHeight===reader._h)return
 lastPaint=reader.scrollTop;reader._w=reader.clientWidth;reader._h=reader.clientHeight
 const mobile=innerWidth<=760,h=reader.clientHeight
 let i=0
 sections.forEach((el,k)=>{if(el.getBoundingClientRect().top<h*(mobile?.60:.41))i=k})
 const el=sections[i],fraction=clamp((h*(mobile?.60:.41)-el.getBoundingClientRect().top)/el.offsetHeight)
 const s=current(),art=$('.visual'),images=$$('.visual img'),canvas=$('.visual canvas')
 const image=[0,1,1,0,1,0][i%6],diagram=i===2
 if(i!==activeSection){
  if(activeSection<0){art.classList.add('fresh');setTimeout(()=>art.classList.remove('fresh'),100)}
  activeSection=i;$('#jump').selectedIndex=i;art.dataset.image=image
  art.style.setProperty('--art','url("'+frameURL(+s.id*2+image)+'")')
  const [file,artist]=media[+s.id*2+image]
  $('.artCredit').textContent='⊕  '+artist.split(' (')[0]+' · View artwork'
  art.classList.toggle('diagram',diagram)
  images.forEach((im,n)=>{im.style.opacity=n===image?1:0})
 }
 const img=images[image],amount=reduce?0:fraction
 // Keep all four edges inside the frame, even at the end of the scroll.
 img.style.transform='scale('+(reduce?1:.965+amount*.035)+')'
 if(diagram){
  const ctx=canvas.getContext('2d'),w=art.clientWidth,hh=art.clientHeight
  if(canvas.width!==w||canvas.height!==hh){canvas.width=w;canvas.height=hh}else ctx.clearRect(0,0,w,hh)
  ctx.save();ctx.translate(w*(mobile?0:-.19),hh*(mobile?.13:0))
  draw(direction[s.id][1],amount*12,w,hh,reduce?1:amount,1,s.id,ctx)
  ctx.restore()
 }
 $('#readMeter').style.width=100*reader.scrollTop/Math.max(1,reader.scrollHeight-h)+'%'
}
let saveTimer
reader.addEventListener('scroll',()=>{clearTimeout(saveTimer);saveTimer=setTimeout(savePosition,300)},{passive:true})
window.addEventListener('pagehide',savePosition)
function route(){
 const s=stories.find(s=>location.hash==='#story/'+s.slug)
 if(s){go(stories.indexOf(s));documentary(s,false)}
}

async function api(path,data){
 const res=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 const out=await res.json();if(out.error)throw Error(out.error);return out
}
let expiryTimer,expiresAt=0
function expireSession(){
 if(!me.user)return
 clearTimeout(expiryTimer);expiresAt=0
 readRequest++;stop();clearReading();dialog.close();panel.replaceChildren()
 me={user:null,local:true};saved=[];marks()
 $('#account').innerHTML=btn('login','Log in','')+btn('signup','Sign up','primary')
 toast('Your session ended. Log in to continue.')
}
function checkExpiry(){
 if(expiresAt&&Date.now()>=expiresAt)expireSession()
}
document.addEventListener('visibilitychange',()=>{
 checkExpiry()
 if(!document.hidden&&me.user){
  const version=sessionVersion
  api('me?session=1').then(data=>{
   if(version===sessionVersion&&data.user!==me.user)expireSession()
  }).catch(()=>{})
 }
})
window.addEventListener('storage',e=>{if(e.key==='epoch:logout')expireSession()})
window.addEventListener('pageshow',checkExpiry)
async function account(){
 const requested=Date.now()
 const result=await api('me')
 if(me.user&&result.user!==me.user)clearReading()
 me=result
 if(me.user)prepareLibrary().catch(()=>{})
 clearTimeout(expiryTimer)
 expiresAt=me.user&&Number.isFinite(me.remainingMs)?requested+me.remainingMs:0
 if(expiresAt)expiryTimer=setTimeout(expireSession,Math.max(0,expiresAt-Date.now()))
 $('#account').innerHTML=me.user?btn('profile',(me.profile?.photo?'<img class=miniAvatar alt="" src="'+esc(me.profile.photo)+'">':'')+'<span>'+esc(me.user)+'</span>','myProfile'):btn('login','Log in','')+btn('signup','Sign up','primary')
 saved=JSON.parse(localStorage.getItem('epoch:'+(me.user||''))||'[]');marks()
}
let resumeAfterLogin=null
function finishAuth(){
 const resume=resumeAfterLogin
 resumeAfterLogin=null
 if(resume)resume()
 else back()
}
function auth(mode){
 const signup=mode==='signup',reset=mode==='reset'
 const title=signup?'Sign up':reset?'Reset password':'Log in'
 const email=panel.querySelector('input[name=email]')?.value||''
 const note=readingTitle&&!reset?'Log in or sign up free to read “'+esc(readingTitle)+'”. You’ll return here automatically.':reset?'Enter the recovery key you saved when you signed up or last reset your password. No email will be sent.':signup?'Choose a public display name. Save the recovery key you receive next to reset your password later.':'Sign in to create rooms and join discussions.'
 show('<h2>'+title+'</h2><small>'+note+'</small><form>'+
 (signup?'<label>Display name<input required name=name maxlength=32 autocomplete=nickname></label>':'')+
 '<label>Email<input required name=email type=email autocomplete=username maxlength=254 value="'+esc(email)+'"></label>'+
 (reset?'<label>Recovery key<input required name=code autocomplete=off autocapitalize=none spellcheck=false></label>':'')+
 '<label>'+(reset?'New password':'Password')+'<input required name=password type=password minlength=8 maxlength=256 placeholder="At least 8 characters" autocomplete="'+(signup||reset?'new-password':'current-password')+'"></label>'+
 '<button class=primary>'+title+'</button></form><div class=row>'+
 (mode==='login'?btn('reset','Forgot password?','')+btn('signup','Sign up',''):btn('login','Log in',''))+'</div>')
 reopen=()=>auth(mode)
 submit(async data=>{
  const form=panel.querySelector('form')
  const result=await api('auth',{mode,...data})
  if(result.recovery){
   show('<h2>Save your recovery key</h2><p>'+(reset?'Your password has changed. Your previous key no longer works. ':'')+'Keep this key private. It is shown only once and is required to reset your password.</p><code style="user-select:all;display:block;padding:15px;background:#080808">'+esc(result.recovery)+'</code><div class=row>'+btn('copykey','Copy key')+btn('finish','I saved my key','primary')+'</div>')
  }
  const finish=result.recovery&&panel.querySelector('[data-do=finish]')
  if(finish)finish.disabled=true
  try{await account()}finally{if(finish)finish.disabled=false}
  if(!result.recovery&&form.isConnected&&dialog.open)finishAuth()
 })
}
function submit(fn){$('form').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{await fn(Object.fromEntries(new FormData(e.target)))}catch(err){error(err)}finally{b.disabled=false}}}
function error(e){if(dialog.open)$('#error').textContent=e.message;else toast(e.message)}
let rooms=[]
async function directory(s){
 story=s
 show('<h2>Discussion rooms</h2>'+(s?'<p>'+s.title+'</p>':'')+btn('create','+ Create room','primary')+'<div class=list>Loading…</div>')
 reopen=()=>directory(s)
 const v=version
 try{rooms=await api('rooms')}catch(err){if(v===version){$('.list').textContent='';error(err)}return}if(v!==version)return
 $('.list').innerHTML=rooms.filter(r=>!s||r.story===s.title).map(r=>btn('room:'+r.id,'<span>'+esc(r.title)+'<br><small>'+esc(r.story)+' · '+r.total+' messages</small></span>','')).join('')||'<p>No rooms yet. Start the first conversation.</p>'
}
function create(){
 if(!me.user){resumeAfterLogin=create;return auth('login')}
 const title=story?.title||(welcome?'World history':current()?.title)
 show('<h2>Create room</h2><p>'+title+' · Visible to all site visitors</p><form><input name=title required maxlength=80 placeholder="What would you like to discuss?"><button class=primary>Create room</button></form>')
 submit(async data=>chat(await api('rooms',{...data,story:title})))
}
function chat(r){
 room=r
 show('<small>'+esc(r.story)+' · Hosted by '+esc(r.owner)+'</small><h2>'+esc(r.title)+'</h2><div id=log></div>'+(me.user?'<form><textarea required name=body maxlength=1000 placeholder="Write a message"></textarea><button class=primary>Send</button></form>':btn('join','Log in to join'))+'<div class=row>'+btn('rooms','All rooms')+'</div>')
 reopen=()=>chat(r)
 const v=version;let last=-1
 async function poll(){const msgs=await api('chat?id='+r.id);if(v!==version||last===JSON.stringify(msgs))return;last=JSON.stringify(msgs);const log=$('#log'),follow=!log.children.length||log.scrollHeight-log.clientHeight-log.scrollTop<60;log.innerHTML=msgs.map(m=>'<p><small>'+esc(m.author)+' · '+new Date(m.created).toLocaleString()+'</small><br>'+esc(m.body)+(me.user?'<br><button data-post="'+m.id+'" value=like>↑ '+m.likes+'</button> <button data-post="'+m.id+'" value=reply>Reply</button> <button data-post="'+m.id+'" value=report>Report</button>':'')+'</p>').join('')||'<p>Start the conversation.</p>';log.querySelectorAll('[data-post]').forEach(b=>b.onclick=async()=>{
 const id=+b.dataset.post
 if(b.value==='reply'){const input=panel.querySelector('textarea');input.value='@'+msgs.find(m=>+m.id===id).author+' · #'+id+' '+input.value;input.focus();return}
 if(b.value==='report'&&!confirm('Flag this message for review?'))return
 try{await api('post',{id,choice:b.value});b.textContent=b.value==='like'?'Upvoted':'Reported';b.disabled=true}catch(e){error(e)}
 });if(follow)log.scrollTop=log.scrollHeight}
 poll().catch(error);timer=setInterval(()=>{if(!document.hidden&&window.navigator.onLine!==false)poll().catch(error)},3000)
 if(me.user)submit(async data=>{await api('chat',{id:r.id,...data});if(version===v){$('textarea').value='';await poll()}})
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-do]');if(!b)return
 const [a,id]=b.dataset.do.split(':'),s=byId(id)
 try{switch(a){
 case 'fullscreen':{
  if(document.fullscreenElement)await document.exitFullscreen()
  else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
  else {b.textContent='Use browser fullscreen';break}
  if(dialog.open)back(true)
  break
 }
 case 'quiz':quiz(toolsForView(),s||current());break
 case 'explore':explore(id);break
 case 'music':break
 case 'know':welcome&&!s?topics():discovery(s||current());break
 case 'allFacts':topics();break
 case 'home':enter(rootURL);landing();break
 case 'timeline':explore('catalogue');break
 case 'entry':await openEntry(id);break
 case 'gameLogin':resumeAfterLogin=()=>explore('games');auth('login');break
 case 'join':resumeAfterLogin=()=>chat(room);auth('login');break
 case 'finish':if(!me.user)await account();if(b.isConnected&&dialog.open)finishAuth();break
 case 'copykey':await navigator.clipboard.writeText(panel.querySelector('code').textContent);b.textContent='Copied';break
 case 'close':back(true);break
 case 'full':documentary(s||current());break
 case 'return':back();break
 case 'inspect':inspect();break
 case 'chapter':jumpTo(+id);break
 case 'open':enter(rootURL);travel(stories.indexOf(s),i=>{exitReader();dialog.close();paintScene(i)});break
 case 'go':go(+id);break
 case 'next':stepBy(1);break
 case 'prev':stepBy(-1);break
 case 'play':if(p>.98){p=0;scrollTo(0,0)}toggle(!playing);break
 case 'scroll':toggle(false);scrollTo({top:max()*(p<.22?.29:p<.53?.66:p<.91?1:0),behavior:reduce?'instant':'smooth'});break
 case 'sources':credits();break
 case 'random':documentary(stories[(pos+1+Math.floor(Math.random()*26))%stories.length]);break

 case 'mark':saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];localStorage.setItem('epoch:'+(me.user||''),JSON.stringify(saved));marks();if(!dialog.open)toast(saved.includes(id)?'Story saved':'Bookmark removed');break
 case 'saved':case 'search':library(a==='saved');break
 case 'rooms':await directory();break
 case 'discuss':await directory(s||current());break
 case 'create':create();break
 case 'room':chat(rooms.find(r=>r.id===+id));break
 case 'login':case 'reset':case 'signup':auth(a);break
 case 'profile':{
  if(panel.querySelector('#saveProfile')){back();break}
  const profile=(top=0)=>{dashboard(toolsForView(),account,chat,top);reopen=profile}
  profile();break
 }
 case 'worldItem':case 'talesItem':case 'livesItem':case 'mysteryItem':explore(a.slice(0,-4),+id);break
 case 'person':explore('lives',+id);break
 case 'logout':await api('auth',{mode:'logout'});localStorage.setItem('epoch:logout',Date.now());clearReading();await account();dialog.close();break
 }}catch(err){error(err)}
})

const evidenceLinks={"0":[["Harvard Giza Project","https://giza.fas.harvard.edu/faq/"]],"1":[["Arrian, Book V","https://en.wikisource.org/wiki/The_Anabasis_of_Alexander/Book_V/Chapter_XIX"],["S. Sairam, research thesis","https://etheses.whiterose.ac.uk/32067/1/Sairam_S_Ancient%20History_MAR_2022.pdf#page=50"]],"5":[["National Museum of Denmark","https://en.natmus.dk/historical-knowledge/denmark/prehistoric-period-until-1050-ad/the-viking-age/weapons/helmets/"]],"11":[["Smithsonian","https://www.smithsonianmag.com/smithsonian-institution/why-there-more-gold-meets-eye-180971937/"]],"14":[["National Museum of Asian Art","https://asia.si.edu/wp-content/uploads/2024/07/sah-babur-basics-moonlight-garden-ar.pdf#page=16"]],"17":[["NASA archive","https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/a11_h_40_5875.html"]],"25":[["City of Berlin","https://www.berlin.de/en/history/8482274-8619314-opening-and-fall-of-the-berlin-wall.en.html"]]}
function toolsForView(){return {requireReading,panel,stories,current,btn,reduce,byId,esc,media,me,saved,savedPosition,show,api,toast,explore}}
function explore(view='atlas',start){
 if(Number.isInteger(start)&&!libraryData&&['world','lives','tales','mystery'].includes(view)){
  const item=shelves[view].split('\n')[start]
  if(item)requireReading(item.split('|')[0],()=>explore(view,start))
  return
 }
 const tabs={atlas:'Globe',catalogue:'All history',world:'World history',eras:'Meanwhile',lives:'People',year:'Time machine',families:'Families',today:'On this day',games:'Quiz rooms',tales:'Folklore',mystery:'Mysteries',museum:'Museum',fiction:'What if?',passport:'Passport',settings:'Settings',sources:'Sources'}
 if(view==='sources')return credits()
 show('<div class=exploreTabs>'+Object.entries(tabs).map(([id,title])=>'<button data-do="explore:'+id+'" aria-pressed="'+(view===id)+'">'+title+'</button>').join('')+'</div>')
 dialog.classList.add('wide')
 const strip=panel.querySelector('.exploreTabs')
 const edges=()=>{
  strip.classList.toggle('before',strip.scrollLeft>1)
  strip.classList.toggle('after',strip.scrollLeft+strip.clientWidth<strip.scrollWidth-1)
 }
 strip.onscroll=edges
 requestAnimationFrame(edges)
 const tab=panel.querySelector('[aria-pressed=true]')
 if(tab)tab.scrollIntoView?.({block:'nearest',inline:'center'})
 const context=toolsForView()
 if(view==='catalogue')browse(context,fullIndex,timelineMode,start)
 if(['world','lives','tales','mystery'].includes(view))archive(context,view,start)
 if(['year','families','today'].includes(view))historyTools(context,view)
 if(view==='games'){game(context);reopen=()=>explore(view)}
 if(view==='settings')settings(context,setMotion)
 if(view==='museum')museum(context)
 if(view==='fiction')alternate(context)
 if(view==='passport')passport(context)
 if(view==='atlas'||view==='eras'){atlas(context,view==='eras');reopen=()=>explore(view)}
}
function discovery(s){
 const [title,kind,claim,evidence,question]=notes[s.id]
 const links=[...(evidenceLinks[s.id]||[]),['Background','https://en.wikipedia.org/wiki/'+pages[s.id]]]
 if(s.reference)links.push(['Further reading',s.reference])
 const next=stories[(stories.indexOf(s)+1)%stories.length]
 show('<article class=discovery><div class=over>Did you know? &nbsp; / &nbsp; '+esc(kind)+'</div><h2>'+esc(title)+'</h2>'+
 '<figure><img src="/'+s.id*2+'.webp" alt="'+esc(media[s.id*2][0])+'"><figcaption>'+esc(s.title)+' · '+esc(s.date)+'</figcaption></figure>'+
 '<p>'+esc(claim)+'</p><h3>What the evidence tells us</h3><p>'+esc(evidence)+'</p><div class=references>'+links.map(([name,url])=>'<a target="_blank" rel="noopener" href="'+esc(url)+'">'+name+' ↗</a>').join('')+'</div>'+
 '<blockquote>'+esc(question)+'</blockquote><div class=poll></div><div class=row>'+btn('discuss:'+s.id,'Discuss in rooms','primary')+btn('full:'+s.id,'Read full story')+'</div>'+
 '<div class=row>'+btn('allFacts','All topics','')+btn('know:'+next.id,'Next topic →','')+'</div></article>')
 reopen=()=>discovery(s)
 timer=setInterval(poll(toolsForView(),s,()=>{resumeAfterLogin=()=>discovery(s);auth('login')}),12000)
}
function topics(){
 show('<h2>Did you know?</h2><input type=search placeholder="Search topics" aria-label="Search topics"><div class=topics></div>')
 const field=$('.topics').previousElementSibling
 field.oninput=()=>{$('.topics').innerHTML=stories.filter(s=>normalize([s.title,...notes[s.id]].join(' ')).includes(normalize(field.value))).map(s=>btn('know:'+s.id,'<small>'+esc(s.date)+' · '+esc(s.title)+'</small>'+esc(notes[s.id][0]),'topic')).join('')||'<p>No matching topics</p>'}
 field.oninput()
}
let touch
const stage=$('#theater')
stage.addEventListener('touchstart',e=>{
 touch=e.touches.length===1&&!e.target.closest('button')?e.touches[0]:null
},{passive:true})
stage.addEventListener('touchcancel',()=>{touch=null},{passive:true})
stage.addEventListener('touchmove',e=>{
 if(!touch)return
 const finger=e.touches[0]
 if(e.touches.length!==1||Math.abs(finger.clientY-touch.clientY)>Math.max(12,Math.abs(finger.clientX-touch.clientX)))touch=null
},{passive:true})
stage.addEventListener('touchend',e=>{
 if(!touch)return
 const end=e.changedTouches[0],dx=end.clientX-touch.clientX,dy=end.clientY-touch.clientY
 touch=null
 if(Math.abs(dx)>58&&Math.abs(dx)>Math.abs(dy)*2)stepBy(dx<0?1:-1)
},{passive:true})

history.scrollRestoration='manual';resize();if(!stories.some(s=>location.hash==='#story/'+s.slug))landing();else route();account().catch(e=>{if(window.navigator.onLine!==false)error(e);else{$('#account').innerHTML=btn('explore:settings','Offline','')}});requestAnimationFrame(tick)




document.addEventListener('pointerover',event=>{
 const target=event.target.closest?.('[data-do]')
 if(dragging||!target||event.pointerType==='touch'||target.contains(event.relatedTarget))return
 const [key,id]=target.dataset.do.split(':')
 clearTimeout(warmTimer)
 warmTimer=setTimeout(()=>{
  if(key==='next'||key==='prev')warm(stories[(pos+(key==='next'?1:-1)+stories.length)%stories.length])
  if((key==='full'||key==='open')&&id)warm(byId(id))
 },120)
})
