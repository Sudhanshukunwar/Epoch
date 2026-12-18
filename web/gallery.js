import {media} from './media.js'
import {artwork} from './artwork.js'
import {shelves,records,picture} from './archive.js'
import {stories} from './stories.js'
import {miniature} from './miniatures.js'

const covers=new Map()
for(const [i,s] of stories.entries()){
 const n=({4:5,6:7})[s.id*2]??s.id*2
 covers.set('film-'+i,['/'+n+'.webp',...media[n]])
}
for(const key of ['world','lives']){
 shelves[key].split('\n').forEach((line,i)=>{
  const n=line.split('|')[2]
  covers.set(key+'-'+i,[picture(n),...(n==='alexander'?artwork.alexander:n.startsWith('x')?records[n.slice(1)]:media[n])])
 })
}
for(const [id,data] of Object.entries(artwork))covers.set(id,['/art-'+id+'.webp',...data])
export const cover=id=>covers.get(id)
export function credit(id,esc){
 const [,file,artist,license]=cover(id)
 const href='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file)
 const cc=/^CC (BY(?:-SA)?) ([\d.]+)( igo)?$/i.exec(license)
 const url=cc?'https://creativecommons.org/licenses/'+cc[1].toLowerCase()+'/'+cc[2]+'/'+(cc[3]?'igo/':''):href
 return '<a href="'+href+'" target=_blank rel=noopener>'+esc(artist)+' ↗</a> · <a href="'+url+'" target=_blank rel=noopener>'+esc(license)+'</a> · WebP'
}

let pending,sequence=0,active
export function backdrop(rows,index,esc){
 const stage=document.querySelector('#historyArt')
 const row=rows?.[index]
 if(active===row)return
 active=row
 clearTimeout(pending)
 const key=++sequence
 if(!row){stage.replaceChildren();return}
 const [src]=cover(row.id)
 document.querySelector('#artCredit').innerHTML=credit(row.id,esc)
 // An embedded miniature stays visible until the exact selection decodes.
 stage.style.backgroundImage='url("'+miniature[src]+'")'
 const previous=stage.lastElementChild
 if(previous){
  stage.replaceChildren(previous)
  previous.classList.add('departing')
  setTimeout(()=>previous.remove(),190)
 }
 pending=setTimeout(async()=>{
  const img=new Image()
  img.alt=''
  img.decoding='async'
  img.fetchPriority='high'
  img.src=src
  try{await img.decode()}catch{return}
  if(sequence!==key)return
  if(stage.childElementCount>1)stage.firstElementChild.remove()
  stage.append(img)
  if(navigator.connection?.saveData)return
  pending=setTimeout(()=>{
   for(const next of [rows[index+1],rows[index-1]]){
    if(!next)continue
    const asset=new Image()
    asset.fetchPriority='low'
    asset.src=cover(next.id)[0]
   }
  },350)
 },document.querySelector('.scrubbing')?85:0)
}
