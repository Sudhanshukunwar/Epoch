import {shelves,picture} from './archive.js'
const people=shelves.lives.split('\n').map(v=>v.split('|'))
const recentKey=user=>'epoch.recent.'+user
function recent(user){try{return JSON.parse(localStorage.getItem(recentKey(user)))||[]}catch{return []}}
export function remember(user,id){
 try{localStorage.setItem(recentKey(user),JSON.stringify([id,...recent(user).filter(x=>x!==id)].slice(0,8)))}catch{}
}
async function compress(file){
 if(!file||file.size>12000000||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choose a JPG, PNG or WebP under 12 MB.')
 const image=await createImageBitmap(file)
 const canvas=document.createElement('canvas'),size=Math.min(image.width,image.height)
 canvas.width=canvas.height=224
 const context=canvas.getContext('2d')
 context.drawImage(image,(image.width-size)/2,(image.height-size)/2,size,size,0,0,224,224)
 image.close()
 return canvas.toDataURL('image/jpeg',.82)
}
export function dashboard({api,me,btn,show,esc,panel,stories,byId,saved,savedPosition},refresh,chat,returnTop=0){
 const avatar=photo=>photo?'<img src="'+esc(photo)+'" alt="Profile picture">':esc(Array.from(me.user)[0].toUpperCase())
 let photo=me.profile?.photo||''
 show('<section class="desk dashboard"><div class=identity><div class=portrait>'+avatar(photo)+'</div><div><small>PERSONAL ARCHIVE</small><h2>'+esc(me.user)+'</h2><p>'+esc(me.profile?.bio||'Add a portrait and a short introduction.')+'</p><button class=outline id=editProfile>Edit profile</button></div></div><div id=stats aria-live=polite><div class=loadingStats role=status>Loading your reading progress…</div></div><div class=row>'+btn('explore:lives','Find people')+btn('saved','Bookmarks')+btn('explore:passport','Passport')+btn('explore:settings','Settings')+btn('logout','Log out')+'</div></section>')
 panel.closest('dialog').classList.add('wide')
 const stats=panel.querySelector('#stats')
 panel.querySelector('#editProfile').onclick=()=>{
  show('<section class=desk><small>YOUR ACCOUNT</small><h2>Edit profile</h2><div class=portrait>'+avatar(photo)+'</div><label>Profile picture<input type=file id=filePhoto accept="image/jpeg,image/webp,image/png"></label><small>Square crop · JPG, PNG or WebP up to 12 MB</small><button id=removePhoto class=outline>Remove photo</button><label>Bio<textarea id=bio maxlength=240 rows=4 placeholder="Which part of history draws you in?">'+esc(me.profile?.bio||'')+'</textarea></label><div class=row><button class=primary id=saveProfile>Save changes</button>'+btn('profile','Cancel')+'</div></section>')
  const file=panel.querySelector('#filePhoto'),save=panel.querySelector('#saveProfile'),msg=panel.querySelector('#error'),remove=panel.querySelector('#removePhoto')
  const update=value=>{photo=value;panel.querySelector('.portrait').innerHTML=avatar(photo)}
  remove.onclick=()=>{file.value='';update('')}
  file.onchange=async()=>{
   if(!file.files.length)return
   save.disabled=remove.disabled=file.disabled=true;msg.textContent=''
   try{const result=await compress(file.files[0]);if(file.isConnected)update(result)}catch(e){msg.textContent=e.message}
   finally{save.disabled=remove.disabled=file.disabled=false}
  }
  save.onclick=async()=>{
   save.disabled=true
   try{await api('profile',{photo,bio:panel.querySelector('#bio').value});await refresh();if(save.isConnected)panel.querySelector('[data-do=profile]').click()}
   catch(e){msg.textContent=e.message;save.disabled=false}
  }
 }
 const list=(title,rows)=>rows.length?'<h3>'+title+'</h3><div class=deskList>'+rows.join('')+'</div>':''
 const card=(label,caption,image,attr)=>'<button '+attr+'>'+(image?'<img alt="" loading=lazy src="'+image+'">':'<span class=roomGlyph aria-hidden=true>↗</span>')+'<span>'+esc(label)+'<small>'+esc(caption)+'</small></span></button>'
 const story=s=>card(s.title,savedPosition(s)?Math.round(savedPosition(s)*100)+'% read':s.date,'/'+(2*s.id)+'.webp','data-do="full:'+s.id+'"')
 Promise.all([api('dashboard'),api('passport'),me.admin?api('reports'):[]]).then(([data,stamps,reports])=>{
  if(!stats.isConnected)return
  const history=recent(me.user).map(byId).filter(Boolean)
  const today=new Date().toISOString().slice(0,10)
  let streak=0,day=Date.parse(today)-(data.days.includes(today)?0:86400000)
  while(data.days.includes(new Date(day).toISOString().slice(0,10))){day-=86400000;streak++}
  const picks=stories.filter(s=>!history.includes(s)).sort((a,b)=>Number(b.region===history[0]?.region)-Number(a.region===history[0]?.region)).slice(0,3)
  stats.innerHTML='<div class=metrics>'+[[streak,'Day streak'],[stamps.length+'/'+stories.length,'Quiz stamps'],[saved.length,'Bookmarks']].map(([n,t])=>'<div><strong>'+n+'</strong><small>'+t+'</small></div>').join('')+'</div>'+
   list('Recent on this device',history.map(story))+
   list('Favourite people',me.likes.filter(i=>people[i]).map(i=>card(people[i][0],people[i][1],picture(people[i][2]),'data-do="person:'+i+'"')))+
   list('Your discussions',data.rooms.map((r,i)=>card(r.title,r.story,'','data-roomindex="'+i+'"')))+
   list('Explore next',picks.map(story))+
   list('Reported messages · select to hide',reports.map(m=>card(m.body,m.author+' · '+m.reports+' reports','','data-hide="'+m.id+'"')))
  if(returnTop)panel.closest('dialog').scrollTop=returnTop
  stats.querySelectorAll('[data-roomindex]').forEach(b=>b.onclick=()=>chat(data.rooms[b.dataset.roomindex]))
  stats.querySelectorAll('[data-hide]').forEach(b=>b.onclick=async()=>{if(confirm('Hide this message from the room?')){await api('post',{id:+b.dataset.hide,choice:'hide'});b.remove()}})
 }).catch(()=>{stats.textContent='Could not load your reading activity. Reopen your dashboard to retry.'})
}
