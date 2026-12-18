import { createServer } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import pg from 'pg'
import { api } from './api.js'

const derive=promisify(scrypt)
const digest=value=>createHash('sha256').update(value).digest('hex')
const random=()=>randomBytes(24).toString('hex')
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',png:'image/png',svg:'image/svg+xml',webmanifest:'application/manifest+json',wav:'audio/wav',webp:'image/webp'}

const schema=`
CREATE TABLE IF NOT EXISTS quiz_games(code TEXT PRIMARY KEY,host TEXT,category TEXT,rounds TEXT,created BIGINT,begins BIGINT);
CREATE TABLE IF NOT EXISTS quiz_players(code TEXT,player TEXT,PRIMARY KEY(code,player));
CREATE TABLE IF NOT EXISTS quiz_answers(code TEXT,player TEXT,turn INTEGER,points INTEGER,marked BIGINT,PRIMARY KEY(code,player,turn));
CREATE TABLE IF NOT EXISTS reader_profiles(reader TEXT PRIMARY KEY,bio TEXT NOT NULL,photo TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS reader_likes(reader TEXT,person INTEGER,PRIMARY KEY(reader,person));
CREATE TABLE IF NOT EXISTS reader_days(reader TEXT,day TEXT,PRIMARY KEY(reader,day));
CREATE TABLE IF NOT EXISTS post_actions(reader TEXT,post INTEGER,kind TEXT,PRIMARY KEY(reader,post,kind));
CREATE TABLE IF NOT EXISTS hidden_posts(post INTEGER PRIMARY KEY);
CREATE TABLE IF NOT EXISTS epoch_votes(topic INTEGER NOT NULL, voter TEXT NOT NULL, choice INTEGER NOT NULL, PRIMARY KEY(topic,voter));
CREATE TABLE IF NOT EXISTS epoch_stamps(reader TEXT NOT NULL, story INTEGER NOT NULL, earned BIGINT NOT NULL, PRIMARY KEY(reader,story));
CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,name TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,hash TEXT NOT NULL,code TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,email TEXT REFERENCES users(email),expires BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS rooms(id SERIAL PRIMARY KEY,title TEXT,story TEXT,owner TEXT);
CREATE TABLE IF NOT EXISTS messages(id SERIAL PRIMARY KEY,room INTEGER REFERENCES rooms(id),author TEXT,body TEXT,created DOUBLE PRECISION);
CREATE INDEX IF NOT EXISTS thread ON messages(room,id);
`
export function makeServer(pool) {
 const assets=new Map(readdirSync('web').map(file=>['/'+file,[types[file.split('.').pop()],readFileSync('web/'+file)]]))
 return createServer(createHandler(pool,assets))
}
export function createHandler(pool,assets=new Map()) {
 let ready
 const q=(sql,params=[])=>pool.query(sql,params)
 const db={prepare(sql){
   let n=0
   const statement=sql.replaceAll('?',()=>'$'+(++n))
   return {args:[],bind(...values){this.args=values;return this},
    async all(){return {results:(await q(statement,this.args)).rows}},
    async first(){return (await q(statement,this.args)).rows[0]},
    run(){return q(statement,this.args)}}
 }}
 const limits=new Map()
 return async(req,res)=>{
  const json=(obj,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','same-origin')
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
  try{
   const origin='https://'+req.headers.host
   const url=new URL(req.url,origin),path=url.pathname
   if(url.origin!==origin)return json({error:'Invalid host'},400)
   if(path==='/healthz'||path==='/api/healthz')return json({ok:true})
   if(!path.startsWith('/api/')){
    const item=assets.get(path==='/'?'/index.html':path)
    if(!item)return json({error:'Not found'},404)
    res.writeHead(200,{'Content-Type':item[0],'Cache-Control':path.endsWith('.webp')?'public, max-age=86400':'no-cache'})
    return res.end(item[1])
   }
   if(req.method!=='GET'&&req.method!=='POST')return json({error:'Unsupported method'},405)
   let raw=''
   if(req.method==='POST'){
    if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return json({error:'Invalid origin'},403)
    const ip=req.headers['x-forwarded-for']?.split(',').at(-1).trim()||req.socket.remoteAddress
    const key=ip+':'+path
    if(limits.size>4000)for(const [k,v] of limits)if(v.until<Date.now())limits.delete(k)
    if(!limits.has(key)||limits.get(key).until<Date.now())limits.set(key,{count:0,until:Date.now()+60000})
    if(++limits.get(key).count>(path==='/api/auth'?12:40))return json({error:'Please wait a minute.'},429)
    if(req.body!==undefined){
     raw=Buffer.isBuffer(req.body)?req.body.toString():typeof req.body==='string'?req.body:JSON.stringify(req.body)
     if(raw.length>(path==='/api/profile'?96000:8192))return json({error:'Request too large'},413)
    }else{
    req.setEncoding('utf8')
    for await(const chunk of req){raw+=chunk;if(raw.length>(path==='/api/profile'?96000:8192))return json({error:'Request too large'},413)}
    }
    try{JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
   }
   const token=digest(req.headers.cookie?.match(/(?:^|; )__Host-epoch=([a-f0-9]+)/)?.[1]||'')
   if((path==='/api/library'||path==='/api/entry')&&token===digest(''))return json({error:'Sign in to read full stories.'},401)
   if(path==='/api/me'&&token===digest(''))return json({local:true,user:null})
   if(!pool)return json({error:'Database not configured.'},503)
   ready??=pool.query(schema).catch(err=>{ready=null;throw err})
   await ready
   if(path==='/api/auth'){
    if(req.method!=='POST')return json({error:'POST required'},405)
    const {mode,email='',name='',password='',code=''}=JSON.parse(raw)
    if(mode==='logout'){
     await q('DELETE FROM sessions WHERE token IN ($1,$2)',[token,'v2:'+token])
     res.setHeader('Set-Cookie','__Host-epoch=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0')
     return json({})
    }
    if(![email,name,password,code].every(x=>typeof x==='string'))return json({error:'Invalid input'},400)
    const mail=email.trim().toLowerCase()
    if(!/^\S+@\S+\.\S+$/.test(mail)||mail.length>254||password.length<8||password.length>256)return json({error:'Use a valid email and 8–256 password characters.'},400)
    const existing=(await q('SELECT * FROM users WHERE email=$1',[mail])).rows[0]
    const salt=mode==='login'&&existing?existing.salt:random()
    const hash=await derive(password,salt,64)
    let recovery
    if(mode==='signup'){
     if(!name.trim()||name.length>32)return json({error:'Choose a display name.'},400)
     recovery=random()
     const result=await q('INSERT INTO users VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING email',[mail,name.trim(),salt,hash.toString('hex'),digest(recovery)])
     if(!result.rows.length)return json({error:'Choose an unused name and email.'},409)
    }else if(mode==='reset'){
     recovery=random()
     const result=await q('WITH changed AS (UPDATE users SET salt=$1,hash=$2,code=$3 WHERE email=$4 AND code=$5 RETURNING email), revoked AS (DELETE FROM sessions WHERE email IN (SELECT email FROM changed)) SELECT email FROM changed',[salt,hash.toString('hex'),digest(recovery),mail,digest(code.trim())])
     if(!result.rows.length)return json({error:'Check your email and recovery key.'},403)
    }else if(mode!=='login'||!existing||!timingSafeEqual(hash,Buffer.from(existing.hash,'hex')))return json({error:'Incorrect email or password.'},403)
    const key=random()
    await q('DELETE FROM sessions WHERE expires<$1',[Date.now()])
    const added=await q('INSERT INTO sessions SELECT $1,email,$2 FROM users WHERE email=$3 AND salt=$4 RETURNING email',['v2:'+digest(key),Date.now()+432000000,mail,salt])
    if(!added.rows.length)return json({error:'Please sign in again.'},403)
    res.setHeader('Set-Cookie','__Host-epoch='+key+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=432000')
    return json({recovery})
   }
   // Legacy sessions were issued for seven days. Apply the same five-day limit.
   const session=(await q("SELECT name, expires - CASE WHEN token LIKE 'v2:%' THEN 0 ELSE 172800000 END AS deadline FROM sessions JOIN users USING(email) WHERE token IN ($1,$2)",[token,'v2:'+token])).rows[0]
   const deadline=Number(session?.deadline)||0
   const user=deadline>Date.now()?session.name:null
   const out=await api(new Request(url,{headers:req.headers,method:req.method,body:raw||undefined}),db,user,true,!!user&&user===process.env.EPOCH_ADMIN,deadline)
   res.writeHead(out.status,Object.fromEntries(out.headers));res.end(await out.text())
  }catch(err){
   console.error('Request failed',err.code||err.name)
   if(!res.headersSent)json({error:'The account and discussion service is temporarily unavailable.'},503)
   else res.end()
  }
 }
}
if(!process.env.VERCEL&&process.env.NODE_ENV!=='test'){
 const pool=process.env.DATABASE_URL?new pg.Pool({connectionString:process.env.DATABASE_URL,max:5,connectionTimeoutMillis:5000}):null
 pool?.on('error',err=>console.error('Database connection interrupted',err.code))
 await import('./score.mjs')
 makeServer(pool).listen(Number(process.env.PORT||10000),'0.0.0.0')
}
