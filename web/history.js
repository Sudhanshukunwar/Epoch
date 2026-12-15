import {times} from './atlas.js'
const snapshots={...times,1526:['India|Babur defeats Ibrahim Lodi at Panipat and establishes Mughal rule in northern India.','Europe|The Ottoman army defeats the Hungarian kingdom at Mohács. Louis II dies.','East Asia|The Jiajing emperor rules Ming China. Joseon Korea is under Jungjong.'],1945:['Europe|Germany surrenders in May.','Asia|Japan announces surrender in August and signs the instrument in September.','North America|Delegates sign the United Nations Charter in San Francisco.']}
const families=[
 ['Mughal','Mughal_dynasty',['Babur',['Humayun',['Akbar',['Jahangir',['Shah Jahan','Dara Shikoh','Aurangzeb']]]]]],
 ['Mauryan','Maurya_Empire',['Chandragupta Maurya',['Bindusara','Ashoka']]],
 ['Maratha','House_of_Bhonsle',['Shahaji',['Chhatrapati Shivaji Maharaj',['Sambhaji','Shahu I'],'Rajaram I']]],
 ['Roman','Julio-Claudian_dynasty',['Augustus',['Julia the Elder',['Agrippina the Elder','Caligula',['Agrippina the Younger','Nero']]]]],
 ['British','British_royal_family',['George VI',['Elizabeth II',['Charles III',['William','George','Charlotte','Louis'],'Harry'],'Anne','Andrew','Edward'],'Margaret']],
 ['Japanese','Imperial_House_of_Japan',['Meiji',['Taishō',['Emperor Hirohito',['Akihito',['Naruhito','Aiko'],'Fumihito','Sayako']]]]]
]
const branch=node=>typeof node==='string'?'<li>'+node+'</li>':'<li><details open><summary>'+node[0]+'</summary><ul>'+node.slice(1).map(branch).join('')+'</ul></details></li>'
export function historyTools({panel,btn,api,esc},view){
 const wrap=document.createElement('section')
 wrap.className='desk historyTools';panel.append(wrap)
 if(view==='families'){
  wrap.innerHTML='<h2>Family trees</h2><p>Selected parent–child relationships. Choose a name with an arrow to fold its branch.</p><select aria-label="Dynasty">'+families.map(([name])=>'<option>'+name+'</option>').join('')+'</select><div></div>'
  const select=wrap.querySelector('select')
  select.onchange=()=>{
   const [,link,root]=families[select.selectedIndex]
   wrap.querySelector('div').innerHTML='<ul>'+branch(root)+'</ul><a href="https://en.wikipedia.org/wiki/'+link+'" target=_blank rel=noopener>Dynasty & further reading ↗</a>'
  };select.onchange();return
 }
 if(view==='today'){
  const date=new Date(),m=date.getMonth()+1,n=date.getDate()
  wrap.innerHTML='<small>ON THIS DAY</small><h2>'+date.toLocaleDateString('en',{day:'numeric',month:'long'})+'</h2><div aria-live=polite>Finding anniversaries…</div><a target=_blank rel=noopener href="https://en.wikipedia.org/wiki/'+date.toLocaleDateString('en-US',{month:'long'})+'_'+n+'">See this date on Wikipedia ↗</a>'
  const box=wrap.querySelector('div')
  api('today?m='+m+'&d='+n).then(rows=>{
   if(!rows.length)throw Error()
   box.innerHTML=rows.map(r=>'<h3>'+r.year+'</h3><p>'+esc(r.text)+'</p>').join('')+'<p>Wikipedia contributors · <a target=_blank rel=noopener href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>'
  }).catch(()=>{box.textContent='Anniversaries unavailable. Open the date below for the full list.'})
  return
 }
 wrap.innerHTML='<h2>Time machine</h2><label>Year CE<input type=number min=1 max=2100 value=1526></label><div class=row>'+Object.keys(snapshots).map(y=>'<button class=outline>'+y+'</button>').join('')+'</div><div class=yearResult aria-live=polite></div>'+btn('explore:eras','Explore the globe')
 const input=wrap.querySelector('input'),out=wrap.querySelector('.yearResult')
 input.oninput=()=>{
  const y=input.valueAsNumber
  if(!Number.isInteger(y)||y<1||y>2100){out.textContent='Enter a year from 1 to 2100 CE.';return}
  const near=Object.keys(snapshots).sort((a,b)=>Math.abs(+a-y)-Math.abs(+b-y))[0]
  out.innerHTML='<h3>'+(+near===y?'Around the world in ':'Nearest curated snapshot · ')+near+'</h3>'+snapshots[near].map(s=>{const [region,body]=s.split('|');return '<p><b>'+region+'</b> · '+body+'</p>'}).join('')
 }
 wrap.querySelectorAll('.row button').forEach(b=>b.onclick=()=>{input.value=b.textContent;input.oninput()});input.oninput()
}