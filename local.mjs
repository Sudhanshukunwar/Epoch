import './score.mjs'
import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'
import {randomBytes,scryptSync,createHash} from 'node:crypto'
import {api} from './api.js'
const sql=new DatabaseSync(process.env.EPOCH_TEST==='1'?':memory:':'epoch.sqlite')
sql.exec(readFileSync('drizzle/0000.sql','utf8'))
sql.exec('CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,name TEXT UNIQUE,salt TEXT,hash TEXT,code TEXT);CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,email TEXT,expires INTEGER)')
sql.exec(`CREATE TABLE IF NOT EXISTS epoch_votes(topic INTEGER NOT NULL, voter TEXT NOT NULL, choice INTEGER NOT NULL, PRIMARY KEY(topic,voter));
CREATE TABLE IF NOT EXISTS epoch_stamps(reader TEXT NOT NULL, story INTEGER NOT NULL, earned BIGINT NOT NULL, PRIMARY KEY(reader,story));`)
const query=s=>sql.prepare(s)
const db={prepare(s){const q=query(s);return {args:[],bind(...a){this.args=a;return this},all(){return {results:q.all(...this.args)}},first(){return q.get(...this.args)},run(){q.run(...this.args)}}}}
const random=()=>randomBytes(20).toString('hex'),digest=x=>createHash('sha256').update(x).digest('hex')
const port=Number(process.env.PORT||4173)
createServer(async(req,res)=>{
 try{
 const origin='http://'+req.headers.host
 const url=new URL(req.url,origin),p=url.pathname
 if(!['127.0.0.1','localhost'].includes(url.hostname))throw Error()
 if(!p.startsWith('/api/')){
 const file=p==='/'?'index.html':p.slice(1)
 if(!readdirSync('web').includes(file)){res.writeHead(404).end();return}
 res.setHeader('Content-Type',({'html':'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',png:'image/png',svg:'image/svg+xml',webmanifest:'application/manifest+json',wav:'audio/wav',webp:'image/webp'})[file.split('.').pop()])
 res.end(readFileSync('web/'+file));return}
 let data=''
 for await(const chunk of req){data+=chunk;if(data.length>(p==='/api/profile'?96000:8192))throw Error()}
 const token=digest(req.headers.cookie?.match(/(?:^|; )epoch=([a-f0-9]+)/)?.[1]||'')
 if(p==='/api/auth'){
 if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')throw Error()
 const {mode,email='',password='',name='',code=''}=JSON.parse(data),mail=email.trim().toLowerCase()
 res.setHeader('Content-Type','application/json')
 res.setHeader('Cache-Control','no-store')
 const end=o=>res.end(JSON.stringify(o))
 if(mode==='logout'){query('DELETE FROM sessions WHERE token IN (?,?)').run(token,'v2:'+token);return end({})}
 if(!/^\S+@\S+\.\S+$/.test(mail)||password.length<8)return end({error:'Enter an email and at least 8 password characters.'})
 const u=query('SELECT * FROM users WHERE email=?').get(mail)
 const salt=random(),hash=s=>scryptSync(password,s,64).toString('hex')
 let recovery
 if(mode==='signup'||mode==='reset'){
 recovery=random()
 if(mode==='signup'){
 if(u||!name.trim()||name.length>32||query('SELECT name FROM users WHERE name=?').get(name.trim()))return end({error:'Choose an unused name and email.'})
 query('INSERT INTO users VALUES(?,?,?,?,?)').run(mail,name.trim(),salt,hash(salt),digest(recovery))
 }else{
 if(!u||u.code!==digest(code.trim()))return end({error:'Check your email and recovery key.'})
 query('UPDATE users SET salt=?,hash=?,code=? WHERE email=?').run(salt,hash(salt),digest(recovery),mail)
 query('DELETE FROM sessions WHERE email=?').run(mail)
 }
 }else if(!u||hash(u.salt)!==u.hash)return end({error:'Incorrect email or password.'})
 const key=random()
 query('INSERT INTO sessions VALUES (?,?,?)').run('v2:'+digest(key),mail,Date.now()+432000000)
 res.setHeader('Set-Cookie','epoch='+key+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=432000')
 return end({recovery})
 }
 // Legacy sessions were issued for seven days. Apply the same five-day limit.
   const session=query("SELECT name, expires - CASE WHEN token LIKE 'v2:%' THEN 0 ELSE 172800000 END AS deadline FROM sessions JOIN users USING(email) WHERE token IN (?,?)").get(token,'v2:'+token)
   const deadline=Number(session?.deadline)||0
   const user=deadline>Date.now()?session.name:null
 const out=await api(new Request(url,{headers:req.headers,method:req.method,body:data||undefined}),db,user,true,false,deadline)
 res.writeHead(out.status,Object.fromEntries(out.headers));res.end(await out.text())
 }catch(e){console.error(e.message);res.writeHead(400).end('{"error":"Request failed"}')}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
