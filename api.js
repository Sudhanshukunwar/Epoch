import {articles} from './history-data.js'
const index=articles.map(({body,sources,...record})=>record)
const entries=new Map(articles.map(row=>[row.id,row]))
import {books} from './private-books.js'
import {shelves,hindi,es,fr} from './private-extras.js'
export async function api(req,db,user,local=false,admin=false,deadline=0){
 const url=new URL(req.url),path=url.pathname
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
 const fail=error=>reply({error},400)
 if(path==='/api/catalogue'&&req.method==='GET')return Response.json(index,{headers:{'Cache-Control':'public, max-age=300, s-maxage=600'}})
 if(path==='/api/entry'&&req.method==='GET'){
  if(!user)return reply({error:'Log in to read this entry.'},401)
  const entry=entries.get(url.searchParams.get('id'))
  return entry?reply(entry):reply({error:'Entry unavailable.'},404)
 }
 if(path==='/api/today'){
  const m=Number(url.searchParams.get('m')),d=Number(url.searchParams.get('d'))
  if(!Number.isInteger(m)||!Number.isInteger(d)||m<1||m>12||d<1||d>31)return fail('Invalid date')
  try{
   const response=await fetch('https://en.wikipedia.org/api/rest_v1/feed/onthisday/selected/'+[m,d].map(n=>String(n).padStart(2,'0')).join('/'),{headers:{'User-Agent':'EpochHistory/1.0 (https://epoch-history.vercel.app)'},signal:AbortSignal.timeout(6000)})
   const {selected}=await response.json()
   return Response.json(selected.slice(0,6).map(({text,year})=>({text,year:Number(year)})),{headers:{'Cache-Control':'public,max-age=3600,s-maxage=86400'}})
  }catch{return reply([])}
 }
 if(path==='/api/library'){
  if(!user)return reply({error:'Sign in to read full stories.'},401)
  if(req.method!=='GET')return reply({error:'GET required'},405)
  return reply({articles,books,shelves,es,fr,hindi:Array.from({length:27},(_,id)=>hindi(id))})
 }
 if(path==='/api/me'&&url.searchParams.has('session'))return reply({user})
 if(path==='/api/me')return reply({user,local,admin,remainingMs:user?Math.max(0,deadline-Date.now()):0,profile:user?await db.prepare('SELECT bio,photo FROM reader_profiles WHERE reader=?').bind(user).first():null,likes:user?(await db.prepare('SELECT person FROM reader_likes WHERE reader=?').bind(user).all()).results.map(r=>r.person):[]})
 if(user&&path==='/api/dashboard'){
  const rooms=(await db.prepare('SELECT * FROM rooms WHERE owner=? OR id IN (SELECT room FROM messages WHERE author=?) ORDER BY id DESC LIMIT 30').bind(user,user).all()).results
  const days=(await db.prepare('SELECT day FROM reader_days WHERE reader=? ORDER BY day DESC LIMIT 366').bind(user).all()).results.map(r=>r.day)
  return reply({rooms,days})
 }
 if(admin&&path==='/api/reports')return reply((await db.prepare("SELECT messages.*, (SELECT count(*) FROM post_actions WHERE post=messages.id AND kind='report') AS reports FROM messages WHERE id IN (SELECT post FROM post_actions WHERE kind='report') AND id NOT IN (SELECT post FROM hidden_posts) LIMIT 100").all()).results)
 if(path==='/api/rooms'&&req.method==='GET')return reply((await db.prepare('SELECT rooms.*,(SELECT count(*) FROM messages WHERE room=rooms.id) AS total FROM rooms ORDER BY id DESC LIMIT 200').all()).results)
 if(path==='/api/chat'&&req.method==='GET')return reply((await db.prepare('SELECT messages.*, (SELECT count(*) FROM post_actions WHERE post=messages.id AND kind=\'like\') AS likes FROM messages WHERE room=? AND id NOT IN (SELECT post FROM hidden_posts) ORDER BY id DESC LIMIT 100').bind(+url.searchParams.get('id')).all()).results.reverse())
 if(path==='/api/vote'&&req.method==='GET'){
  const topic=Number(url.searchParams.get('id'))
  if(!Number.isInteger(topic)||topic<0||topic>26)return fail('Invalid topic')
  const totals=(await db.prepare('SELECT choice,COUNT(*) AS total FROM epoch_votes WHERE topic=? GROUP BY choice').bind(topic).all()).results
  const vote=user?await db.prepare('SELECT choice FROM epoch_votes WHERE topic=? AND voter=?').bind(topic,user).first():null
  return reply({totals,choice:vote?.choice??null})
 }
 if(path==='/api/passport'&&req.method==='GET')return reply(user?(await db.prepare('SELECT story,earned FROM epoch_stamps WHERE reader=? ORDER BY earned DESC').bind(user).all()).results:[])
 if(!user)return fail('Please log in to post.')
 if(path==='/api/ranking')return reply((await db.prepare('SELECT player,SUM(points) AS score FROM quiz_answers WHERE marked>=? GROUP BY player ORDER BY score DESC, player LIMIT 10').bind(Date.now()-604800000).all()).results)
 if(path==='/api/game'&&req.method==='GET'){
  const code=url.searchParams.get('code')
  const game=await db.prepare('SELECT * FROM quiz_games WHERE code=? AND created>?').bind(code,Date.now()-3600000).first()
  if(!game||!await db.prepare('SELECT player FROM quiz_players WHERE code=? AND player=?').bind(code,user).first())return fail('Join an active room first.')
  const now=Date.now(),turn=Number(game.begins)?Math.floor((now-Number(game.begins))/15000):-1
  const players=(await db.prepare('SELECT p.player,COALESCE(SUM(a.points),0) AS score FROM quiz_players p LEFT JOIN quiz_answers a ON p.code=a.code AND p.player=a.player WHERE p.code=? GROUP BY p.player ORDER BY score DESC,p.player').bind(code).all()).results
  const round=JSON.parse(game.rounds)[turn]
  const answered=round&&!!await db.prepare('SELECT points FROM quiz_answers WHERE code=? AND player=? AND turn=?').bind(code,user,turn).first()
  return reply({host:game.host,category:game.category,turn,players,answered,left:15000-(now-Number(game.begins))%15000,question:round&&questions[round[0]][0],options:round&&round[1].map(i=>questions[round[0]][i])})
 }
 if(req.method!=='POST'||req.headers.get('content-type')!=='application/json'||req.headers.get('origin')!==url.origin)return fail('Invalid request')
 const {title,story,body,id,choice,photo,bio,code}=await req.json()
 if(path==='/api/game'){
  if(choice==='create'&&Object.hasOwn(sets,title)){
   const key=crypto.randomUUID().replaceAll('-','').slice(0,8).toUpperCase()
   const rounds=shuffle(sets[title]).slice(0,5).map(i=>[i,shuffle([1,2,3])])
   await db.prepare('INSERT INTO quiz_games(code,host,category,rounds,created,begins) VALUES(?,?,?,?,?,0)').bind(key,user,title,JSON.stringify(rounds),Date.now()).run()
   await db.prepare('INSERT INTO quiz_players(code,player) VALUES(?,?)').bind(key,user).run()
   return reply({code:key})
  }
  if(typeof code!=='string'||!/^[A-F0-9]{8}$/.test(code))return fail('Enter the eight-character room code.')
  const game=await db.prepare('SELECT * FROM quiz_games WHERE code=? AND created>?').bind(code,Date.now()-3600000).first()
  if(!game)return fail('Unknown or expired game.')
  if(choice==='join'){
   if(Number(game.begins)&&!await db.prepare('SELECT player FROM quiz_players WHERE code=? AND player=?').bind(code,user).first())return fail('Already started.')
   await db.prepare('INSERT INTO quiz_players(code,player) VALUES(?,?) ON CONFLICT(code,player) DO NOTHING').bind(code,user).run()
   return reply({code})
  }
  if(choice==='start'&&game.host===user){
   await db.prepare('UPDATE quiz_games SET begins=? WHERE code=? AND begins=0').bind(Date.now(),code).run()
   return reply({ok:true})
  }
  const now=Date.now()
  if(Number(game.begins)&&Number.isInteger(id)&&id>=0&&id<5&&id===Math.floor((now-Number(game.begins))/15000)&&[0,1,2].includes(choice)&&await db.prepare('SELECT player FROM quiz_players WHERE code=? AND player=?').bind(code,user).first()){
   const points=JSON.parse(game.rounds)[id][1][choice]===1?1:0
   await db.prepare('INSERT INTO quiz_answers(code,player,turn,points,marked) VALUES(?,?,?,?,?) ON CONFLICT(code,player,turn) DO NOTHING').bind(code,user,id,points,now).run()
   return reply({ok:true})
  }
  return fail('Round closed.')
 }
 if(path==='/api/profile'){
  if(typeof bio!=='string'||bio.length>240||typeof photo!=='string'||photo.length>90000||(photo&&!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(photo)))return fail('Check the picture and bio.')
  await db.prepare('INSERT INTO reader_profiles(reader,bio,photo) VALUES(?,?,?) ON CONFLICT(reader) DO UPDATE SET bio=excluded.bio,photo=excluded.photo').bind(user,bio.trim(),photo).run()
  return reply({ok:true})
 }
 if(path==='/api/activity'){
  await db.prepare('INSERT INTO reader_days(reader,day) VALUES(?,?) ON CONFLICT(reader,day) DO NOTHING').bind(user,new Date().toISOString().slice(0,10)).run()
  return reply({ok:true})
 }
 if(path==='/api/person'&&Number.isInteger(id)&&id>=0&&id<shelves.lives.split('\n').length){
  if(choice)await db.prepare('INSERT INTO reader_likes(reader,person) VALUES(?,?) ON CONFLICT(reader,person) DO NOTHING').bind(user,id).run()
  else await db.prepare('DELETE FROM reader_likes WHERE reader=? AND person=?').bind(user,id).run()
  return reply({ok:true})
 }
 if(path==='/api/post'&&Number.isInteger(id)&&await db.prepare('SELECT id FROM messages WHERE id=?').bind(id).first()){
  if(admin&&choice==='hide')await db.prepare('INSERT INTO hidden_posts(post) VALUES(?) ON CONFLICT(post) DO NOTHING').bind(id).run()
  else if(['like','report'].includes(choice))await db.prepare('INSERT INTO post_actions(reader,post,kind) VALUES(?,?,?) ON CONFLICT(reader,post,kind) DO NOTHING').bind(user,id,choice).run()
  else return fail('Unavailable action.')
  return reply({ok:true})
 }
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


const questions=[["Which landmark was built for Khufu?","The Great Pyramid","The Great Bath","The Taj Mahal"],["At which river did Alexander face Porus?","Hydaspes","Hyphasis","Nile"],["Which ruler described remorse after Kalinga?","Ashoka","Akbar","Chandragupta II"],["What day is associated with Caesar’s assassination?","The Ides of March","The winter solstice","The Kalends of May"],["What best describes the Silk Roads?","A network of routes","One paved road","A single voyage"],["Which monastery was raided in 793?","Lindisfarne","Cluny","Monte Cassino"],["Where is the Great Bath?","Mohenjo-daro","Sarnath","Agra"],["Where does tradition place the Buddha’s first sermon?","Sarnath","Rome","Hastinapura"],["Who does Mulan replace in the ballad?","Her father","Her sister","The emperor"],["Which writer composed a history featuring Arthur around 1136?","Geoffrey of Monmouth","Homer","Herodotus"],["What was Genghis Khan’s earlier name?","Temüjin","Kublai","Timur"],["Which city was the destination of Mansa Musa’s pilgrimage?","Mecca","Carthage","Lisbon"],["Where did Gutenberg work on the printed Bible?","Mainz","Delhi","Kyoto"],["Which court sent Zheng He on his voyages?","Ming","Tokugawa","Achaemenid"],["In which city is the Taj Mahal?","Agra","Jaipur","Lahore"],["Which Paris fortress fell on 14 July 1789?","The Bastille","The Tower of London","Versailles"],["Which year saw the partition of British India?","1947","1919","1956"],["Which mission first landed humans on the Moon?","Apollo 11","Apollo 8","Gemini 4"],["Which of these was a Maya city?","Tikal","Memphis","Ur"],["What is Lascaux known for?","Cave paintings","Clay tablets","An observatory"],["Which dynasty founded the Round City of Baghdad?","Abbasid","Ming","Tudor"],["Which city is closely associated with Lakshmibai?","Jhansi","Mumbai","Madurai"],["Which government gave way during the Meiji Restoration?","Tokugawa shogunate","Han dynasty","Mughal court"],["Which year saw the Western Front armistice?","1918","1914","1929"],["Which invasion triggered war in Europe in September 1939?","Poland","France","Greece"],["When did the Berlin Wall open?","1989","1961","1999"],["Which clues helped Pacific navigators locate islands?","Birds and swells","Rail maps","Printed timetables"]]
const sets={World:questions.map((_,i)=>i),India:[1,2,6,7,14,16,21],Asia:[4,8,10,13,20,22,26],Europe:[3,5,9,12,15,19,23,24,25]}
function shuffle(items){
 const a=[...items]
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
