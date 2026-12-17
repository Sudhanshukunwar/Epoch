import './score.mjs'
import {existsSync,readFileSync as read,writeFileSync,mkdirSync,cpSync,readdirSync} from 'node:fs'
mkdirSync('dist/server',{recursive:true})
for(const d of ['.openai','drizzle'])if(existsSync(d))cpSync(d,'dist/'+d,{recursive:true})
const assets=Object.fromEntries(readdirSync('web').map(f=>[f==='index.html'?'/':'/'+f,[{html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript; charset=utf-8',png:'image/png',svg:'image/svg+xml',webmanifest:'application/manifest+json',wav:'audio/wav',webp:'image/webp'}[f.split('.').pop()],read('web/'+f,'base64')]]))
for(const file of ['history-data.js','private-books.js','private-extras.js'])cpSync(file,'dist/server/'+file)
writeFileSync('dist/server/index.js',read('api.js','utf8').replace('export async','async')+'\nconst assets='+JSON.stringify(assets)+'\n'+read('worker.js','utf8'))
