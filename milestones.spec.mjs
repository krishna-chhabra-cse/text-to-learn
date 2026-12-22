import {test,expect} from '@playwright/test'
import {DatabaseSync} from 'node:sqlite'
import {localRepository,issue,lookup} from './accounts.mjs'
import {readFileSync} from 'node:fs'
import {extractText} from 'unpdf'
const base=process.env.TEST_URL||'http://127.0.0.1:48126'
test.use({viewport:{width:375,height:800}})
test('analytics to rich lessons, export, certification and revocation',async({page,context},info)=>{
 const db=new DatabaseSync(':memory:'),store=localRepository(db,'learner')
 const modules=['Values','Flow','Functions'].map((title,m)=>({title,lessons:[1,2,3].map(n=>({title:'Unit '+(m*3+n),text:'Keep a local value.',keys:['let','value']}))}))
 const id=store.add({topic:'JavaScript Essentials',modules})
 store.save('done-'+id,'[0,1,2,3,4,5,6,7]')
 store.save('quiz-'+id+'-8',JSON.stringify({score:1,missed:['Variables']}))
 store.save('mock-'+id,JSON.stringify({finished:true,history:[{score:7,date:Date.now()}],questions:Array.from({length:9},(_,i)=>({lesson:i+1,concept:'Values',options:['a','b','c'],answer:0})),answers:[0,0,0,0,0,0,0,1,1]}))
 await page.route('**/account',r=>r.fulfill({json:{enabled:true,owner:'learner',values:store.load()}}))
 await page.route('**/quiz/'+id+'/8',r=>r.fulfill({json:{questions:Array(4).fill({question:'Declare a value?',options:['let','for','if'],answer:0,explanation:'let declares a variable.'})}}))
 await page.route('**/courses',r=>r.fulfill({json:store.list()}))
 await page.route('**/progress',r=>{
  const {key,value}=r.request().postDataJSON();store.save(key,value)
  return r.fulfill({status:204})
 })
 await page.route('**/study/'+id,r=>{
  const rich={objective:'Declare a variable',example:'Count unread messages.',code:'let unread = 3;',language:'JavaScript',takeaway:'Use let to reassign a value.'}
  store.updateCourse(id,'modules.2.lessons.2.rich',rich)
  return r.fulfill({json:rich})
 })
 await page.route('**/certificates/'+id,async r=>{
  if(r.request().method()==='DELETE'){store.updateCourse(id,'certificate',null);return r.fulfill({status:204})}
  return r.fulfill({json:await issue(store,id,r.request().postDataJSON().name)})
 })
 await page.route('**/verify/*',async r=>{
  const cert=await lookup(db,null,r.request().url().split('/').pop())
  return cert?r.fulfill({json:cert}):r.fulfill({status:404})
 })
 const click=t=>page.getByText(t,{exact:true}).click()
 await page.goto(base)
 await expect(page.getByText('7/9',{exact:true})).toBeVisible()
 await expect(page.getByText('20%',{exact:true})).toBeVisible()
 await page.getByText('JavaScript Essentials',{exact:true}).click()
 await expect(page.getByLabel('Certificate name')).toHaveCount(0)
 await click('Add AI example and takeaway')
 await expect(page.locator('code')).toHaveText('let unread = 3;')
 await context.grantPermissions(['clipboard-write','clipboard-read'],{origin:base})
 await click('Copy code')
 await expect(page.getByText('Copied',{exact:true})).toBeVisible()
 await click('Recall the main idea, then reveal it')
 await expect(page.getByText('Use let to reassign a value.')).toBeVisible()
 async function pdf(button,name){
  const wait=page.waitForEvent('download')
  await click(button)
  const path=info.outputPath(name+'.pdf')
  await (await wait).saveAs(path)
  return (await extractText(new Uint8Array(readFileSync(path)),{mergePages:true})).text
 }
 const exported=await pdf('Download lesson PDF','rich')
 expect(exported).toContain('let unread = 3;')
 expect(exported).toContain('4. Declare a value?')
 expect(exported).toContain('let declares a variable.')
 await click('Mark complete')
 await click('JavaScript Essentials')
 await page.getByLabel('Certificate name').fill('Avery Patel')
 await click('Issue public certificate')
 const publicUrl=await page.getByText('Public verification link',{exact:false}).getAttribute('href')
 expect(publicUrl).toContain('?verify=')
 expect(await pdf('Download certificate PDF','certificate')).toContain('Avery Patel')
 await page.goto(publicUrl)
 await expect(page.getByText('Verified completion record')).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375)
 await page.goto(base)
 await click('JavaScript Essentials')
 await click('Revoke certificate')
 await click('Confirm revocation')
 await expect(page.getByLabel('Certificate name')).toBeVisible()
 await page.goto(publicUrl)
 await expect(page.getByText(/not found or revoked/)).toBeVisible()
 db.close()
})
