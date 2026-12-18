import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {cover} from './web/gallery.js'
import {miniature} from './web/miniatures.js'
import {metadata} from './web/entry-index.js'
import assert from 'node:assert/strict'
import {articles} from './history-data.js'
import {assemble,continents,matches} from './web/catalogue.js'
import {api} from './api.js'
const rows=assemble(articles)
const get=(path,user=null)=>api(new Request('https://epoch.test/api/'+path),null,user)
assert.equal(new Set(rows.map(x=>x.id)).size,rows.length)
assert(rows.every((x,i)=>Number.isInteger(x.year)&&x.year!==0&&(!i||rows[i-1].year<=x.year)))
for(const code of Object.keys(continents))assert(rows.some(x=>x.continents.includes(code)))
const index=await (await get('catalogue')).json()
assert.deepEqual(metadata,index,'Regenerate the public catalogue with node generate-index.mjs')
const images=new Set()
for(const row of rows){
 const [src,file,artist,license]=cover(row.id)
 assert(file&&artist&&license&&miniature[src],row.id)
 const bytes=readFileSync('web'+src)
 assert.equal(bytes.toString('ascii',8,12),'WEBP')
 images.add(createHash('sha256').update(bytes).digest('hex'))
}
assert.equal(images.size,rows.length)
assert.equal((await get('library')).status,401)
assert.deepEqual((await (await get('library','Reader')).json()).articles,articles)
assert.equal(index.length,articles.length)
assert(index.every(r=>!('body' in r)&&!('sources' in r)))
for(const row of articles){
 assert.match(row.id,/^[a-z][a-z0-9-]*$/)
 assert(row.name&&row.date&&row.groups.length&&row.continents.length)
 assert(row.continents.every(k=>continents[k]))
 assert(['Biography','Event'].includes(row.type))
 assert(row.sources.length&&row.sources.every(s=>new URL(s).protocol==='https:'))
 assert(row.body.length===3&&row.body.every(p=>p.trim().length>50),row.id)
 const path='entry?id='+row.id
 assert.equal((await get(path)).status,401)
 const full=await get(path,'Reader')
 assert.equal(full.headers.get('cache-control'),'no-store')
 assert.deepEqual(await full.json(),row)
}
assert.equal((await get('entry?id=unknown','Reader')).status,404)
for(const [term,id] of [['sklodowska','curie'],['AI','ai'],['ozone','ozone'],['India Tagore','tagore'],['covid 19','covid']])assert(matches(rows,term).some(r=>r.id===id))
console.log(rows.length+' timeline entries, '+articles.length+' article records, filters, sources and authorization passed.')
