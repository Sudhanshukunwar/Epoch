import {books} from './private-books.js'
import {shelves,hindi} from './private-extras.js'
export async function api(req,db,user,local=false){
 const url=new URL(req.url),path=url.pathname
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
 const fail=error=>reply({error},400)
 if(path==='/api/library'){
  if(!user)return reply({error:'Sign in to read full stories.'},401)
  if(req.method!=='GET')return reply({error:'GET required'},405)
  return reply({books,shelves,hindi:Array.from({length:27},(_,id)=>hindi(id))})
 }
 if(path==='/api/me')return reply({user,local})
 if(path==='/api/rooms'&&req.method==='GET')return reply((await db.prepare('SELECT rooms.*,(SELECT count(*) FROM messages WHERE room=rooms.id) AS total FROM rooms ORDER BY id DESC LIMIT 200').all()).results)
 if(path==='/api/chat'&&req.method==='GET')return reply((await db.prepare('SELECT * FROM messages WHERE room=? ORDER BY id DESC LIMIT 100').bind(+url.searchParams.get('id')).all()).results.reverse())
 if(path==='/api/vote'&&req.method==='GET'){
  const topic=Number(url.searchParams.get('id'))
  if(!Number.isInteger(topic)||topic<0||topic>26)return fail('Invalid topic')
  const totals=(await db.prepare('SELECT choice,COUNT(*) AS total FROM epoch_votes WHERE topic=? GROUP BY choice').bind(topic).all()).results
  const vote=user?await db.prepare('SELECT choice FROM epoch_votes WHERE topic=? AND voter=?').bind(topic,user).first():null
  return reply({totals,choice:vote?.choice??null})
 }
 if(path==='/api/passport'&&req.method==='GET')return reply(user?(await db.prepare('SELECT story,earned FROM epoch_stamps WHERE reader=? ORDER BY earned DESC').bind(user).all()).results:[])
 if(!user)return fail('Please log in to post.')
 if(req.method!=='POST'||req.headers.get('content-type')!=='application/json'||req.headers.get('origin')!==url.origin)return fail('Invalid request')
 const {title,story,body,id,choice}=await req.json()
 if(path==='/api/vote'&&Number.isInteger(id)&&id>=0&&id<27&&[0,1,2].includes(choice)){
  await db.prepare('INSERT INTO epoch_votes (topic,voter,choice) VALUES (?,?,?) ON CONFLICT(topic,voter) DO UPDATE SET choice=excluded.choice').bind(id,user,choice).run()
  return reply({ok:true})
 }
 if(path==='/api/passport'&&Number.isInteger(id)&&id>=0&&id<27){
  await db.prepare('INSERT INTO epoch_stamps (reader,story,earned) VALUES (?,?,?) ON CONFLICT(reader,story) DO NOTHING').bind(user,id,Date.now()).run()
  return reply({ok:true})
 }
 if(path==='/api/rooms'&&title?.trim()&&title.length<=80&&story?.length<=80)return reply(await db.prepare('INSERT INTO rooms(title,story,owner) VALUES (?,?,?) RETURNING *').bind(title.trim(),story,user).first())
 if(path==='/api/chat'&&body?.trim()&&body.length<=1000&&Number.isInteger(id)){
 await db.prepare('INSERT INTO messages(room,author,body,created) VALUES (?,?,?,?)').bind(id,user,body.trim(),Date.now()).run()
 return reply({ok:true})}
 return fail('Check your entry and try again.')
}

