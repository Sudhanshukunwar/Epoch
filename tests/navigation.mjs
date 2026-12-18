// Run from the project root with playwright-core and Chromium available.
// Only connects to the local in-memory test server.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
const url='http://127.0.0.1:4193'
const server=spawn(process.execPath,['local.mjs'],{env:{...process.env,PORT:4193,EPOCH_TEST:'1'}})
if(server)await new Promise(ok=>server.stdout.once('data',ok))
const b=await chromium.launch({headless:true})
try{
 const errors=[]
 const page=await b.newPage({viewport:{width:375,height:800},isMobile:true,hasTouch:true})
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(25000)
 const click=s=>page.locator(s).click()
 const wait=s=>page.waitForSelector(s)
 assert.equal((await page.request.get(url+'/api/library')).status(),401)
 await page.goto(url,{waitUntil:'domcontentloaded'})
 await wait('.welcome #tagline')
 assert.equal((await page.request.get(url+'/api/entry?id=ai')).status(),401)

 const atlas='.exploreTabs [data-do="explore:atlas"][aria-pressed=true]'
 const cat='.exploreTabs [data-do="explore:catalogue"]'
 const open=async()=>{await click('nav [data-do="explore:atlas"]');await wait(atlas);await click(cat);await wait('.catalogue')}
 const home=async()=>{await page.waitForSelector('dialog',{state:'hidden'});assert.equal(page.url(),url.replace(/\/?$/,'/'))}
 const back=async selector=>{await page.goBack();await wait(selector)}
 await open()
 await page.fill('.catalogue input','ozone')
 await click('[data-do="entry:ozone"]')
 await back('dialog .catalogue')
 assert.equal(await page.inputValue('.catalogue input'),'ozone')
 await back(atlas)
 await page.goBack();await home()
 await page.goForward();await wait(atlas)
 await page.goForward();await wait('.catalogue')
 await click('#useDates');await wait('#eraCard')
 await click('#eraOpen');await wait('dialog form')
 await click('#panelBack');await home();await wait('#eraCard')
 await back('.catalogue');await click('#panelBack');await wait(atlas)
 await page.keyboard.press('Escape');await home()
 console.log('Guest Back, Forward, timeline, Escape passed',page.url())
 {
 await open()
 await click('[data-do="entry:irhoud"]')
 await click('dialog [data-do=signup]')
 await page.fill('[name=name]','GuestTester')
 await page.fill('[name=email]','gate@example.org')
 await page.fill('[name=password]','testingpass123')
 await click('form button')
 await click('[data-do=finish]')

 await wait('.chronicle')

 await back('.catalogue')
 for(const width of [360,1280]){
 await page.setViewportSize({width,height:780})
 for(const [id,target] of [['entry:irhoud','.chronicle'],['worldItem:0','.essay'],['full:19','.part']]){
 const button=page.locator('.catResults [data-do="'+id+'"]')
 await button.scrollIntoViewIfNeeded()
 const y=await page.locator('dialog').evaluate(d=>d.scrollTop)
 await button.click();await wait(target)
 if(width===360)await back('.catalogue')
 else{await click(target==='.part'?'[data-do=return]':'#panelBack');await wait('.catalogue')}
 const y2=await page.locator('dialog').evaluate(d=>d.scrollTop)
 console.log(width,id,y,y2)
 assert(Math.abs(y-y2)<5)
 }
 }
 await page.fill('.catalogue input','ozone')
 await click('#useDates')
 await wait('#eraCard')
 await click('#eraOpen')
 await wait('.chronicle')
 await page.goBack()
 await home()
 await wait('#eraCard')
 await back('.catalogue')
 assert.equal(await page.inputValue('.catalogue input'),'ozone')
 await back(atlas);await page.goBack();await home()
 assert.deepEqual(errors,[])
 console.log('Signed-in mobile and desktop navigation passed')
 }
}finally{await b.close();if(server)server.kill()}
