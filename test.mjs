import assert from 'node:assert/strict'
import {Server} from 'node:http'
import {Readable} from 'node:stream'
import {existsSync} from 'node:fs'
import {stories} from './web/stories.js'
import worker from './dist/server/index.js'
let handle
Server.prototype.listen=function(){handle=this.listeners('request')[0]}
process.env.EPOCH_TEST='1'
await import('./local.mjs')
async function call(url,data,cookie){
 const req=Readable.from(data?[JSON.stringify(data)]:[])
 Object.assign(req,{url,method:data?'POST':'GET',headers:{cookie:cookie||'',host:'localhost',origin:'http://localhost','content-type':'application/json'}})
 const out={}
 await handle(req,{setHeader(k,v){if(k==='Set-Cookie')out.cookie=v.split(';')[0]},writeHead(code){out.status=code;return this},end(value){out.data=JSON.parse(value)}})
 return out
}
for(let i=0;i<54;i++){assert(existsSync('web/'+i+'.webp'));assert((await worker.fetch(new Request('https://example.org/'+i+'.webp'),{})).ok)}
const auth=data=>call('/api/auth',{email:'test@example.org',password:'test-pass',...data})
const first=await auth({name:'Reader',mode:'signup'})
assert(first.data.recovery)
const second=await auth({mode:'login'})
assert(second.cookie)
const room=await call('/api/rooms',{title:'Discussion',story:'Lascaux'},first.cookie)
assert(room.data.id)
assert((await call('/api/chat',{id:room.data.id,body:'no'})).data.error)
await call('/api/chat',{id:room.data.id,body:'hello'},second.cookie)
assert.equal((await call('/api/chat?id='+room.data.id,null,first.cookie)).data[0].body,'hello')
assert((await auth({mode:'reset',code:'wrong'})).data.error)
assert((await auth({mode:'reset',code:first.data.recovery,password:'new-password'})).data.recovery)
assert((await auth({mode:'login'})).data.error)
assert.equal((await call('/api/me',null,first.cookie)).data.user,null)
console.log('Passed assets, signup, login, room creation, two-session messaging, anonymous rejection, recovery and session revocation')
