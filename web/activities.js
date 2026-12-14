const questions=[["Which landmark was built for Khufu?","The Great Pyramid","The Great Bath","The Taj Mahal"],["At which river did Alexander face Porus?","Hydaspes","Hyphasis","Nile"],["Which ruler described remorse after Kalinga?","Ashoka","Akbar","Chandragupta II"],["What day is associated with Caesar’s assassination?","The Ides of March","The winter solstice","The Kalends of May"],["What best describes the Silk Roads?","A network of routes","One paved road","A single voyage"],["Which monastery was raided in 793?","Lindisfarne","Cluny","Monte Cassino"],["Where is the Great Bath?","Mohenjo-daro","Sarnath","Agra"],["Where does tradition place the Buddha’s first sermon?","Sarnath","Rome","Hastinapura"],["Who does Mulan replace in the ballad?","Her father","Her sister","The emperor"],["Which writer composed a history featuring Arthur around 1136?","Geoffrey of Monmouth","Homer","Herodotus"],["What was Genghis Khan’s earlier name?","Temüjin","Kublai","Timur"],["Which city was the destination of Mansa Musa’s pilgrimage?","Mecca","Carthage","Lisbon"],["Where did Gutenberg work on the printed Bible?","Mainz","Delhi","Kyoto"],["Which court sent Zheng He on his voyages?","Ming","Tokugawa","Achaemenid"],["In which city is the Taj Mahal?","Agra","Jaipur","Lahore"],["Which Paris fortress fell on 14 July 1789?","The Bastille","The Tower of London","Versailles"],["Which year saw the partition of British India?","1947","1919","1956"],["Which mission first landed humans on the Moon?","Apollo 11","Apollo 8","Gemini 4"],["Which of these was a Maya city?","Tikal","Memphis","Ur"],["What is Lascaux known for?","Cave paintings","Clay tablets","An observatory"],["Which dynasty founded the Round City of Baghdad?","Abbasid","Ming","Tudor"],["Which city is closely associated with Lakshmibai?","Jhansi","Mumbai","Madurai"],["Which government gave way during the Meiji Restoration?","Tokugawa shogunate","Han dynasty","Mughal court"],["Which year saw the Western Front armistice?","1918","1914","1929"],["Which invasion triggered war in Europe in September 1939?","Poland","France","Greece"],["When did the Berlin Wall open?","1989","1961","1999"],["Which clues helped Pacific navigators locate islands?","Birds and swells","Rail maps","Printed timetables"]]
const anonymous='epoch:guest-stamps'
function guest(){try{return JSON.parse(localStorage.getItem(anonymous)||'[]')}catch{return []}}
export function passport(ctx){
 const {panel,btn,saved,stories,me,api,savedPosition,esc}=ctx
 const section=document.createElement('section')
 section.className='passport'
 panel.append(section)
 const read=stories.filter(s=>savedPosition(s)>=.95)
 const opened=stories.filter(s=>savedPosition(s)>0)
 const stamps=me.user?api('passport'):Promise.resolve(guest())
 section.innerHTML='<h2>'+esc(me.user||'Guest')+' · History passport</h2><p>Opening your passport…</p>'
 stamps.then(rows=>{
  const earned=rows.map(r=>String(r.story))
  const visited=stories.filter(s=>earned.includes(s.id))
  section.innerHTML='<h2>'+esc(me.user||'Guest')+' · History passport</h2><small>'+(me.user?'Your stamps follow this account.':'Guest stamps stay on this device.')+' Reading progress and bookmarks are stored in this browser.</small>'+
  '<div class=stats>'+[[visited.length,'Quiz stamps'],[new Set(visited.map(s=>s.region)).size,'Regions'],[read.length,'Finished'],[saved.length,'Saved']].map(([n,label])=>'<div><strong>'+n+'</strong>'+label+'</div>').join('')+'</div>'+
  '<div class=row>'+btn('saved','Saved stories')+btn('quiz:'+(stories.find(s=>!earned.includes(s.id))||stories[0]).id,'Try a quiz','primary')+'</div>'+
  '<h3>Collected stamps</h3><div class=stamps>'+visited.map(s=>btn('full:'+s.id,'<span>'+s.place+'<small>'+s.date+'</small></span>','stamp')).join('')+'</div>'+
  (visited.length?'':'<p>Answer a story question correctly to collect its stamp.</p>')+
  '<details><summary>Places & dates visited</summary>'+visited.map(s=>'<p>'+s.date+' · '+s.place+' · '+s.title+'</p>').join('')+'</details>'+
  '<h3>Personal timeline</h3>'+stories.filter(s=>opened.includes(s)||earned.includes(s.id)).map(s=>btn('full:'+s.id,'<small>'+s.date+'</small>'+s.title+'<small>'+Math.round(savedPosition(s)*100)+'% read</small>','timelineRow')).join('')+
  (!opened.length?btn('search','Find a story'):'')
 }).catch(()=>{section.innerHTML='<p>Passport unavailable. Check your connection.</p>'+btn('explore:passport','Try again')})
}
export function quiz(ctx,s){
 const {show,btn,api,me,panel}=ctx
 const [question,...answers]=questions[s.id]
 show('<small>'+s.title+' · Knowledge check</small><h2>'+question+'</h2><div class=quizAnswers></div><p role=status></p><div class=row>'+btn('full:'+s.id,'Read story')+btn('explore:passport','My passport')+'</div>')
 const group=panel.querySelector('.quizAnswers'),result=panel.querySelector('[role=status]')
 const order=[0,1,2]
 for(let i=2;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 group.innerHTML=order.map(i=>'<button class=outline>'+answers[i]+'</button>').join('')
 Array.from(group.children).forEach((el,i)=>el.onclick=async()=>{
  el.disabled=true
  if(order[i]){result.textContent='Try another answer.';return}
  try{
   const record={story:+s.id,earned:Date.now()}
   if(me.user)await api('passport',{id:+s.id})
   else localStorage.setItem(anonymous,JSON.stringify([record,...guest().filter(item=>item.story!==record.story)]))
   group.innerHTML='<div class=stamp><span>'+s.place+'<small>'+s.date+'</small></span></div>'
   result.textContent='Correct! Your passport holds the stamp for '+s.title+'.'
  }catch{result.textContent='Correct. Could not save your stamp. Tap the answer to retry.';el.disabled=false}
 })
}
export function poll(ctx,s,login){
 const {panel,me,api}=ctx,box=panel.querySelector('.poll')
 const id=Number(s.id)
 const question=id===1?'How do you interpret the outcome at the Hydaspes?':'How convincing do you find the popular account above?'
 const labels=id===1?['Alexander held the field','Porus achieved a political victory','The evidence leaves me unsure']:['Convincing','Unconvincing','I need more evidence']
 let serial=0
 async function refresh(){
  const v=++serial
  try{
   const {totals,choice}=await api('vote?id='+id)
   if(v!==serial||!box.isConnected)return
   const votes=labels.map((_,i)=>Number(totals.find(x=>x.choice===i)?.total||0))
   const sum=votes.reduce((a,b)=>a+b,0)
   box.innerHTML='<small>Reader poll · '+sum+' votes · Opinions only</small><p>'+question+'</p>'+labels.map((t,i)=>'<button aria-pressed="'+(choice===i)+'" style="--share:'+100*votes[i]/(sum||1)+'%">'+(choice===i?'✓ ':'')+t+'<b>'+votes[i]+'</b></button>').join('')+'<small>'+(me.user?'Select again to change your vote.':'Sign in to cast a vote.')+'</small>'
   box.querySelectorAll('button').forEach((el,i)=>el.onclick=async()=>{
    if(!me.user)return login()
    try{el.disabled=true;await api('vote',{id,choice:i});refresh()}catch{el.disabled=false;box.lastElementChild.textContent='Vote not saved. Try again.'}
   })
  }catch{box.textContent='Reader poll unavailable offline.'}
 }
 refresh()
 return ()=>{if(box.isConnected&&!document.hidden&&!box.contains(document.activeElement))refresh()}
}
