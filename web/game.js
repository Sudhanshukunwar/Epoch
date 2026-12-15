export function game({panel,api,esc,btn,me}){
 const wrap=document.createElement('section');wrap.className='desk historyTools';panel.append(wrap)
 if(!me.user){wrap.innerHTML='<h2>Quiz rooms</h2>'+btn('gameLogin','Log in to play');return}
 wrap.innerHTML='<h2>Quiz rooms</h2><p>Five questions · 15 seconds each. Share your code before starting. Rooms expire after one hour. Players appear on the seven-day scoreboard under their display name.</p><div class=row><select aria-label="Challenge region"><option>World</option><option>India</option><option>Asia</option><option>Europe</option></select><button class=primary>Create private quiz</button></div><label>Join with a code<input maxlength=8 placeholder="Room code"></label><button class=outline>Join quiz</button><h3>Last seven days</h3><ol></ol>'
 const live=()=>wrap.isConnected&&panel.closest('dialog').open
 const message=e=>{if(live())panel.querySelector('#error').textContent=e.message}
 const ranking=rows=>rows.map(p=>'<li>'+esc(p.player)+' · '+Number(p.score)+' pts</li>').join('')||'No scores yet.'
 const board=wrap.querySelector('ol')
 api('ranking').then(rows=>board.innerHTML=ranking(rows)).catch(message)
 wrap.querySelectorAll('button').forEach((b,i)=>b.onclick=async()=>{
  try{
   const payload={choice:i?'join':'create',title:wrap.querySelector('select').value,code:wrap.querySelector('input').value.trim().toUpperCase()}
   wrap.querySelectorAll('button').forEach(b=>b.disabled=true)
   const {code}=await api('game',payload)
   if(!live())return
   panel.querySelector('#error').textContent=''
   wrap.innerHTML='<small>ROOM CODE</small><h2>'+code+'</h2><strong></strong><div></div><ol></ol>'
   const box=wrap.querySelector('div'),clock=wrap.querySelector('strong')
   let last=null
   async function poll(){
    if(!live())return
    try{
     const state=await api('game?code='+code)
     if(!live())return
     const {turn,players,question,options,left,host,category}=state
     wrap.querySelector('ol').innerHTML=ranking(players)
     clock.textContent=category+' · '+(turn<0?'Waiting for host':turn>=5?'Final scores':'Question '+(turn+1)+' of 5 · '+Math.ceil(left/1000)+'s')
     if(last!==turn){
      last=turn
      box.innerHTML=turn<0?(host===me.user?'<button class=primary>Start quiz</button>':''):turn>=5?'<h3>'+players.filter(p=>+p.score===+players[0].score).map(p=>esc(p.player)).join(' & ')+' · '+players[0].score+'/5</h3>'+btn('explore:games','Play again'):'<h3>'+esc(question)+'</h3><div class=row>'+options.map(t=>'<button class=outline>'+esc(t)+'</button>').join('')+'</div>'
      if(turn<5)box.querySelectorAll('button').forEach((b,n)=>{
       b.disabled=!!state.answered
       b.onclick=async()=>{
        box.querySelectorAll('button').forEach(x=>x.disabled=true)
        try{await api('game',{code,id:turn,choice:turn<0?'start':n});b.textContent+=' ✓'}
        catch(e){message(e);last=null}
       }
      })
     }
     if(turn<5)setTimeout(poll,turn<0?2000:1000)
    }catch(e){message(e)}
   }
   poll()
  }catch(e){message(e);wrap.querySelectorAll('button').forEach(b=>b.disabled=false)}
 })
}