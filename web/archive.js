const records=[["Chandragupt_maurya_Birla_mandir_6_dec_2009_(31)_(cropped).JPG","आशीष भटनागर","Public domain"],["Shivaji_British_Museum.jpg","Unknown artist","Public domain"],["Statue_of_Maharana_Pratap_of_Mewar,_commemorating_the_Battle_of_Haldighati,_City_Palace,_Udaipur.jpg","Ankur P","CC BY-SA 2.0"],["Jacques-Louis_David_-_The_Emperor_Napoleon_in_His_Study_at_the_Tuileries_-_Google_Art_Project.jpg","Jacques-Louis David","Public domain"],["Joan_of_Arc_miniature_graded.jpg","Anonymous miniature","Public domain"],["Odanobunaga.jpg","Kanō Sōshū","Public domain"],["Panchatantra_page.jpg","Johannes Hertel","Public domain"],["Matsuki_Heikichi(1899)-Urashima-p04.jpg","Matsuki Heikichi","Public domain"],["A_painting_by_Max_Friedrich_Koch_-_Donar-Thor.jpg","Max Koch","Public domain"],["John_Duncan_(1924)_Children_of_Lir.jpg","John Duncan","Public domain"],["Rama_exiled_to_Forest.jpg","Tej Kumar Book Depo","CC0"],["Voynich_Manuscript_(32).jpg","Unknown creator","Public domain"]]
const refs={"mystery":"https://news.yale.edu/2025/02/21/deciphering-mysterious-manuscript","roanoke":"https://www.nps.gov/fora/learn/historyculture/major-theories-of-the-lost-colony.htm","library":"https://www.open.edu/openlearn/mod/oucontent/view.php?id=19050&section=3","atlantis":"https://www.nationalgeographic.com/history/article/atlantis","greek":"https://www-current.chs.harvard.edu/primary-source/homeric-hymn-to-demeter-sb/","folklore":"https://www.gutenberg.org/files/73021/73021-h/73021-h.htm","folk":"https://ignca.gov.in/Asi_data/2332.pdf#page=95","japan":"https://www.gutenberg.org/files/25513/25513-h/25513-h.htm","irish":"https://www.mayo-ireland.ie/en/about-mayo/arts-culture/myths-legends/the-children-of-lir.html"}
export const shelves={"lives":"Ashoka|3rd century BCE|4|Ashoka|2\nChandragupta Maurya|Late 4th century BCE|x0|Chandragupta_Maurya|2\nChhatrapati Shivaji Maharaj|1630–1680|x1|Shivaji|–\nMaharana Pratap|1540–1597|x2|Maharana_Pratap|–\nJulius Caesar|100–44 BCE|6|Julius_Caesar|3\nNapoleon Bonaparte|1769–1821|x3|Napoleon|15\nGenghis Khan|c. 1162–1227|21|Genghis_Khan|10\nJoan of Arc|c. 1412–1431|x4|Joan_of_Arc|–\nOda Nobunaga|1534–1582|x5|Oda_Nobunaga|–\nAlexander the Great|356–323 BCE|2|Alexander_the_Great|1","tales":"The hare and the lion|Panchatantra · India|x6|folk|–\nUrashima Tarō|Japan · Folktale|x7|Urashima_Tarō|–\nThor’s fishing trip|Norse tradition · Myth|x8|folklore|–\nThe children of Lir|Ireland · Legend|x9|irish|–\nThe sandals on the throne|Ramayana · South Asia|x10|Bharata_(Ramayana)|–\nDemeter’s search|Ancient Greece · Myth|–|greek|–\nMulan returns home|Hua Mulan · Ballad|16|Hua_Mulan|8\nThe round table|Arthurian Britain · Legend|19|Round_Table|9","mystery":"The Voynich manuscript|Unresolved · Writing|x11|mystery|–\nA city without a script key|Unresolved · Archaeology|13|Indus_script|6\nWhere was Alexander buried?|Unresolved · Archaeology|–|Tomb_of_Alexander_the_Great|1\nRoanoke’s last message|Unresolved · Migration|–|roanoke|–\nWho burned the library?|Disputed · Alexandria|–|library|–\nAtlantis|Literary tradition · Greece|–|atlantis|–"}
export const picture=n=>n==='–'?'':n.startsWith('x')?'/exhibit-'+n.slice(1)+'.webp':'/'+n+'.webp'
export function archive(ctx,view){
 const {panel,media,esc,btn}=ctx
 const items=shelves[view].split('\n').map(s=>s.split('|'))
 const wrap=document.createElement('section')
 wrap.className='archive'
 panel.append(wrap)
 const filters={lives:'Lives in history',tales:'Folklore & mythology',mystery:'History’s mysteries'}
 let term=''
 const top=()=>panel.closest('dialog').scrollTop=0
 function list(){
  wrap.innerHTML='<h2>'+filters[view]+'</h2><input type=search placeholder="Search this collection" aria-label="Search this collection"><div class=archiveGrid></div>'
  const input=wrap.querySelector('input')
  input.value=term
  input.oninput=()=>{
   term=input.value
   wrap.querySelector('.archiveGrid').innerHTML=items.map(([name,era,n],i)=>items[i].join(' ').toLocaleLowerCase().includes(term.trim().toLocaleLowerCase())?'<button data-index="'+i+'">'+(picture(n)?'<img src="'+picture(n)+'" alt="" loading=lazy>':'<span class=roman>?</span>')+'<span>'+name+'<small>'+era+'</small></span></button>':'').join('')||'<p>No results. Try another name.</p>'
   wrap.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>detail(+b.dataset.index))
  }
  input.oninput();top()
 }
 function detail(i){
  ctx.requireReading(items[i][0],data=>{
   if(!wrap.isConnected){ctx.explore(view);panel.querySelector('[data-index="'+i+'"]').click();return}
   draw(i,data.shelves[view].split('\n')[i].split('|'))
  })
 }
 function draw(i,entry){
  const [name,era,n,ref,story,...parts]=entry
  const [file,artist,license]=n==='–'?[]:n.startsWith('x')?records[n.slice(1)]:media[n]
  const url=refs[ref]||'https://en.wikipedia.org/wiki/'+ref
  wrap.innerHTML='<button class=backShelf>← '+filters[view]+'</button><div class=essay>'+
   (file?'<figure><img src="'+picture(n)+'" alt="'+esc(file.replaceAll('_',' '))+'"><figcaption><a href="https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file)+'" rel=noopener target=_blank>'+esc(artist)+' · '+esc(license)+' ↗</a></figcaption></figure>':'')+
   '<article><small>'+era+'</small><h2>'+name+'</h2>'+parts.map((v,i)=>i%2?'<p>'+v+'</p>':'<h3>'+v+'</h3>').join('')+
   '<a target=_blank rel=noopener href="'+esc(url)+'">Source & further reading ↗</a><div class=row>'+(story==='–'?'':btn('full:'+story,'Related documentary','outline'))+'<button class=forwardShelf>Next →</button></div></article></div>'
  wrap.querySelector('.backShelf').onclick=list
  wrap.querySelector('.forwardShelf').onclick=()=>detail((i+1)%items.length)
  top()
 }
 list()
}

