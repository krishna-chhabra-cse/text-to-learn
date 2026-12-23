import {test,expect} from '@playwright/test'
test.use({viewport:{width:375,height:800}})
const base=process.env.TEST_URL||'http://127.0.0.1:48126'
const course={id:345,topic:'Searching',mode:'AI course',modules:['Search','Sort','Trees'].map((title,m)=>({
 title,lessons:[1,2,3].map(i=>({title:'Topic '+(m*3+i),keys:['sorted','middle'],text:'Lesson text'}))
}))}
const feedback={strength:'You halve the range.',correction:'No clear misconception.',gap:'The list must be sorted.',challenge:'Try it on five numbers.'}
const clue={concept:'Sorted input',mistake:'You left out that the list must be sorted.',question:'What must be true of the list first?'}
test('a teach-back mistake returns days later, resets on failure and counts once fixed',async({page})=>{
 const values={},sent=[]
 let reply={...feedback,clue,clear:false}
 await page.clock.install({time:new Date(2026,11,24,10)})
 await page.route('**/account',r=>r.fulfill({json:{enabled:true,owner:'student',values}}))
 await page.route('**/courses',r=>r.fulfill({json:[course]}))
 await page.route('**/progress',r=>{
  const {key,value}=r.request().postDataJSON()
  values[key]=value
  return r.fulfill({status:204})
 })
 await page.route('**/teach/345/0',r=>{
  sent.push(r.request().postDataJSON())
  return r.fulfill(reply?{json:reply}:{status:502,json:{error:'Retry in a moment.'}})
 })
 const clues=page.getByRole('region',{name:'Clues to fix'})
 const mastery=page.getByRole('button',{name:/^1\. Topic 1/})
 async function teach(){
  await page.getByText('Searching',{exact:true}).first().click()
  await page.getByLabel('Your explanation').fill('Cut the range in half each time')
  await page.getByText('Get AI feedback',{exact:true}).click()
 }
 async function later(days){
  await page.clock.fastForward(days*86400000)
  await page.goto(base)
 }
 async function answer(text){
  await clues.getByLabel('Your answer from memory').fill(text)
  await clues.getByText('Check my answer',{exact:true}).click()
 }
 await page.goto(base)
 await expect(clues).toHaveCount(0)
 await teach()
 await expect(page.getByText('Clue saved · Sorted input')).toBeVisible()
 await expect(page.getByText(/ask you about this again on Sat,? (Dec 26|26 Dec)/)).toBeVisible()
 await page.getByText('That’s not right, remove it').click()
 await expect(page.getByText(/won’t affect your mastery/)).toBeVisible()
 expect(JSON.parse(values['gaps-345']).items).toEqual([])
 await page.getByText('Get AI feedback',{exact:true}).click()
 await expect(page.getByText('Clue saved · Sorted input')).toBeVisible()
 if(process.env.SHOTS)await page.locator('#lesson-content [aria-live=polite]').last().screenshot({path:process.env.SHOTS+'/saved.png'})
 expect(sent.at(-1).known).toEqual([])
 await page.getByText('Dashboard',{exact:true}).click()
 await expect(clues.getByText('Nothing to check today')).toBeVisible()
 await expect(mastery).toContainText('0%')
 await later(2)
 await expect(clues.getByRole('heading',{name:clue.question})).toBeVisible()
 // The earlier mistake would give the answer away.
 await expect(clues.getByText(clue.mistake)).toHaveCount(0)
 if(process.env.SHOTS)await clues.screenshot({path:process.env.SHOTS+'/due.png'})
 reply=null
 await answer('Any list')
 await expect(clues.getByRole('alert')).toHaveText('Retry in a moment.')
 await expect(clues.getByLabel('Your answer from memory')).toHaveValue('Any list')
 reply={fixed:false,feedback:'It must be sorted.'}
 await answer('Any list')
 await expect(clues.getByText('Not fixed yet')).toBeVisible()
 if(process.env.SHOTS)await clues.screenshot({path:process.env.SHOTS+'/notfixed.png'})
 await expect(clues.getByText(clue.mistake)).toBeVisible()
 expect(sent.at(-1).check).toEqual({mistake:clue.mistake,question:clue.question})
 await clues.getByText('Done',{exact:true}).click()
 await expect(clues.getByText('Nothing to check today')).toBeVisible()
 reply={fixed:true,feedback:'Yes, sorted.'}
 await later(1)
 await answer('It must be sorted')
 await expect(clues.getByText('You’ve got it now')).toBeVisible()
 await later(7)
 await answer('Sorted order')
 await expect(clues.getByText('Fixed · You got this right twice')).toBeVisible()
 await clues.getByText('Done',{exact:true}).click()
 await expect(clues.getByText('Every misunderstanding fixed')).toBeVisible()
 await expect(mastery).toContainText('100%')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375)
})
