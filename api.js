export async function api(req,db,user,local=false){
 const url=new URL(req.url),path=url.pathname
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
 const fail=error=>reply({error},400)
 if(path==='/api/me')return reply({user,local})
 if(path==='/api/rooms'&&req.method==='GET')return reply((await db.prepare('SELECT rooms.*,(SELECT count(*) FROM messages WHERE room=rooms.id) AS total FROM rooms ORDER BY id DESC LIMIT 200').all()).results)
 if(path==='/api/chat'&&req.method==='GET')return reply((await db.prepare('SELECT * FROM messages WHERE room=? ORDER BY id DESC LIMIT 100').bind(+url.searchParams.get('id')).all()).results.reverse())
 if(!user)return fail('Please log in to post.')
 if(req.method!=='POST'||req.headers.get('content-type')!=='application/json'||req.headers.get('origin')!==url.origin)return fail('Invalid request')
 const {title,story,body,id}=await req.json()
 if(path==='/api/rooms'&&title?.trim()&&title.length<=80&&story?.length<=80)return reply(await db.prepare('INSERT INTO rooms(title,story,owner) VALUES (?,?,?) RETURNING *').bind(title.trim(),story,user).first())
 if(path==='/api/chat'&&body?.trim()&&body.length<=1000&&Number.isInteger(id)){
 await db.prepare('INSERT INTO messages(room,author,body,created) VALUES (?,?,?,?)').bind(id,user,body.trim(),Date.now()).run()
 return reply({ok:true})}
 return fail('Check your entry and try again.')
}
