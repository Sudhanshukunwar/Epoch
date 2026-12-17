import {shelves} from './archive.js'
import {stories} from './stories.js'
export const continents={AF:'Africa',AS:'Asia',EU:'Europe',NA:'North America',SA:'South America',OC:'Australia and Oceania',AN:'Antarctica'}
const periods=[[-3500,'Prehistory'],[-800,'Ancient history'],[500,'Classical antiquity'],[1400,'Medieval period'],[1600,'Renaissance & exploration'],[1750,'Colonial expansion'],[1914,'Industrial age & imperialism'],[1919,'First World War'],[1939,'Interwar period'],[1946,'Second World War'],[1992,'Cold War & decolonization'],[2000,'Late 20th century'],[Infinity,'Contemporary history']]
const aliases={industrial:'Industrial Revolution',credit:'Great Recession Lehman Brothers',ai:'AI deep learning neural networks Hinton Hopfield',covid:'coronavirus SARS CoV 2 Wuhan WHO',pole:'Amundsen Scott',web:'internet Tim Berners Lee',gaza:'Hamas Palestine Gaza',ukraine:'Russian invasion',ada:'Babbage coding programmer',budj:'eel aquaculture',ozone:'Montreal protocol',genome:'DNA sequencing',warsaw:'Nazi Germany',treaty:'diplomacy',oceans:'BBNJ high seas',chandrayaan:'Vikram Pragyan Moon',taino:'Columbus colonization',curie:'radium polonium'}
export const clean=s=>s.toLowerCase().replaceAll('ł','l').replaceAll('ø','o').replaceAll('æ','ae').replaceAll('ß','ss').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const legacy={
 film:`-15000|EU|France|Palaeolithic
-2600|AS|Pakistan,India|Indus Valley
-2560|AF|Egypt|Old Kingdom
-450|AS|India,Nepal|Buddhism
-326|AS,EU|Pakistan,India,Greece|Macedon,Punjab
-261|AS|India|Maurya
-138|AS|China|Han,Silk Roads
-44|EU|Italy|Rome
250|NA|Guatemala|Maya
500|AS|China|Ballad
762|AS|Iraq|Abbasid
793|EU|United Kingdom,Norway|Norse
1136|EU|United Kingdom|Arthurian literature
1206|AS|Mongolia|Mongol Empire
1280|OC|New Zealand|Māori
1324|AF|Mali|Mali Empire
1405|AS|China|Ming
1455|EU|Germany|Printing
1632|AS|India|Mughal
1789|EU|France|Revolution
1857|AS|India|British Empire
1868|AS|Japan|Meiji
1914|EU,AS,AF,OC,NA|France,Belgium|World War I
1939|EU,AS,AF,NA,OC|Germany,Japan,Poland,China|World War II
1947|AS|India,Pakistan,Bangladesh|Partition,Decolonization
1969|NA|United States|Space exploration
1989|EU|Germany|Cold War`,
 world:`-3200|AS|Iraq|Sumer
-1750|AS|Iraq|Babylon
-1450|AF|Egypt|New Kingdom
-539|AS|Iran,Iraq|Achaemenid
-508|EU|Greece|Athens
-221|AS|China|Qin
350|AS|India|Gupta
476|EU|Italy|Rome
622|AS|Saudi Arabia|Islam
1150|AS|Cambodia|Khmer
1100|AF|Zimbabwe|Shona
1347|AS,EU,AF|Egypt,Italy|Plague
1450|SA|Peru|Inca
1453|EU,AS|Türkiye|Ottoman,Byzantine
1517|EU|Germany|Reformation
1521|NA|Mexico|Mexica,Aztec
1526|AS|India|Mughal
1760|EU|United Kingdom|Industrial Revolution
1791|NA|Haiti|Slavery,Independence
1840|OC|New Zealand|Māori
1888|SA|Brazil|Abolition
1930|AS|India|Gandhi,Independence
1948|AF|South Africa|Apartheid
1955|AS,AF|Indonesia|Decolonization`,
 lives:`-270|AS|India|Maurya
-320|AS|India|Maurya
1630|AS|India|Maratha
1540|AS|India|Mewar
-100|EU|Italy|Rome
1769|EU|France|French Empire
1162|AS|Mongolia|Mongol Empire
1412|EU|France|Hundred Years War
1534|AS|Japan|Sengoku
-356|EU,AS|Greece|Macedon
-326|AS|Pakistan,India|Punjab
1889|EU|Austria,Germany|Nazi Germany,World War II
1878|EU,AS|Georgia,Russia|Soviet Union
1706|NA|United States|American Revolution
1924|NA|United States|Cold War
1946|NA|United States|Presidency
1901|AS|Japan|Shōwa,World War II
1884|AS|Japan|World War II
1897|EU|Germany|Nazi Germany,World War II
1900|EU|Germany|Nazi Germany,World War II
1893|EU|Germany|Nazi Germany,World War II`
}
export function assemble(metadata){
 const rows=[...metadata]
 for(const [key,lines] of Object.entries(legacy)){
  const items=key==='film'?stories.map(s=>[s.title,s.date]):shelves[key].split('\n').map(r=>r.split('|'))
  lines.split('\n').forEach((line,i)=>{
   const [year,c,p,g]=line.split('|'),[name,date]=items[i]
   rows.push({year:+year,name,date,continents:c.split(','),countries:p.split(','),groups:g.split(','),type:key==='film'?'Documentary':key==='lives'?'Biography':'Event',id:key+'-'+i,action:key==='film'?'full:'+stories[i].id:key+'Item:'+i})
  })
 }
 return rows.map(r=>{
  const period=periods.find(([end])=>r.year<end)[1]
  const terms=clean([r.name,r.date,r.type,r.year,period,r.id,...r.groups,...r.countries,...r.continents.map(c=>continents[c]),aliases[r.id]||''].join(' '))
  return {...r,period,terms,action:r.action||'entry:'+r.id}
 }).sort((a,b)=>a.year-b.year||a.name.localeCompare(b.name))
}
export function matches(rows,term){
 const words=clean(term).split(' ').filter(Boolean)
 return rows.filter(r=>words.every(w=>r.terms.includes(w)))
}
export function browse(ctx,rows,useTimeline,initial=''){
 const {panel,esc,btn}=ctx
 const el=document.createElement('section')
 el.className='catalogue';panel.append(el)
 const options=(key,title,values)=>'<select aria-label="'+title+'" data-filter="'+key+'"><option value="">'+title+'</option>'+values.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('')+'</select>'
 const choices=k=>[...new Set(rows.flatMap(r=>r[k]))].sort((a,b)=>a.localeCompare(b)).map(x=>[x,x])
 el.innerHTML='<small>THE EPOCH COLLECTION</small><h2>History by time and place</h2><input type=search aria-label="Search the catalogue" placeholder="Try Maya, climate, 1947 or Tagore"><div class=facets>'+options('continents','All continents',Object.entries(continents))+options('countries','All places',choices('countries'))+options('groups','Civilizations & themes',choices('groups'))+options('period','All periods',periods.map(([,p])=>[p,p]))+options('type','All formats',choices('type'))+'</div><div class=catTools><span role=status></span><button class=outline id=resetCat>Clear filters</button><button class=primary id=useDates>Use timeline</button></div><small>Periods are navigation guides. Places use present-day names. Approximate dates and lives are sorted by a representative year.</small><div class=catResults></div><button class=outline id=moreDates>Show more</button>'
 const input=el.querySelector('input'),selects=[...el.querySelectorAll('select')],more=el.querySelector('#moreDates'),time=el.querySelector('#useDates')
 let result=[],limit=20
 if(initial)selects.at(-1).value=initial
 function render(){
  el.querySelector('[role=status]').textContent=result.length+' of '+rows.length+' entries'
  time.disabled=!result.length
  more.hidden=result.length<=limit
  el.querySelector('.catResults').innerHTML=result.slice(0,limit).map(r=>'<button data-do="'+r.action+'"><small>'+esc(r.date)+'</small><span>'+esc(r.name)+'<small>'+esc([r.type,r.countries.join(' · ')||'International',r.groups[0]].join(' · '))+'</small></span><b>›</b></button>').join('')||'<p>No entries match these filters.</p>'
 }
 function filter(){
  limit=20
  result=matches(rows,input.value).filter(r=>selects.every(s=>!s.value||[r[s.dataset.filter]].flat().includes(s.value)))
  render()
 }
 el.oninput=filter
 el.addEventListener('change',e=>{if(e.target.tagName==='SELECT')e.target.title=e.target.selectedOptions[0].textContent})
 more.onclick=()=>{limit+=20;render()}
 el.querySelector('#resetCat').onclick=()=>{input.value='';selects.forEach(s=>s.selectedIndex=0);filter()}
 time.onclick=()=>useTimeline(result)
 filter()
}
