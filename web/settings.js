import {currentTrack,changeTrack} from './music.js'
const supported='serviceWorker' in window.navigator&&window.isSecureContext
const cacheName='epoch-read-v1'
let install
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();install=e})
if(supported)window.navigator.serviceWorker.register('/sw.js').catch(()=>{})
export function settings(ctx,setMotion){
 const {panel,btn,byId,saved}=ctx
 const wrap=document.createElement('section')
 wrap.className='preferences'
 panel.append(wrap)
 const mixes={'epoch-v1':'Dawn · original score',river:'River courts · South Asia',steppe:'Steppe · Central Asia',harbor:'Harbor · Mediterranean',rain:'Gentle rain',sea:'Ocean surf',wind:'Evening wind'}
 wrap.innerHTML='<h2>Experience</h2><div class=preferencesGrid><div><label>Soundscape<select id=mix>'+Object.entries(mixes).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select></label><small>Original interpretations and ambient sounds. Choosing a track starts playback.</small><label>Motion<select id=motion><option value=system>Follow device</option><option value=reduce>Reduce motion</option><option value=full>Full animation</option></select></label><label>Artwork loading<select id=dataUse><option value=auto>Preload nearby stories</option><option value=light>Save data · current story only</option></select></label><label>Reader language<select id=language><option value=en>English · Full story</option><option value=hi>हिन्दी · सारांश</option><option value=es>Español · Resumen</option><option value=fr>Français · Résumé</option></select></label><small>Applies when opening a story. You can also change language inside the reader.</small></div><div><h3>Reading access</h3><p>Sign up or log in to read full stories. Opening a story requires an internet connection.</p><h3>Open as an app</h3><p>Use your browser’s Install app or Add to Home Screen command.</p>'+(install?'<button id=install class=primary>Install Epoch</button>':'')+'<div class=row>'+btn('fullscreen','Toggle fullscreen')+'</div></div></div>'
 const input=(id,key,init,change)=>{
  const el=wrap.querySelector('#'+id)
  el.value=localStorage.getItem('epoch:'+key)||init
  el.onchange=()=>{localStorage.setItem('epoch:'+key,el.value);change?.(el.value)}
 }
 input('motion','motion','system',setMotion)
 input('language','language','en')
 input('dataUse','data','auto')
 const mix=wrap.querySelector('#mix')
 mix.value=currentTrack()
 mix.onchange=()=>changeTrack(mix.value)
 if(install)wrap.querySelector('#install').onclick=async e=>{await install.prompt();install=null;e.target.hidden=true}
}
