import {test,expect} from '@playwright/test'
test.use({channel:'msedge',viewport:{width:375,height:800}})
test.beforeEach(async({page})=>{
 const data={'quiz-42-0':JSON.stringify({score:1,missed:['Overfitting']})}
 await page.route('**/account',r=>r.fulfill({json:{enabled:true,owner:'test-user',values:data}}))
 await page.route('**/progress',r=>{
  const {key,value}=r.request().postDataJSON()
  data[key]=value
  return r.fulfill({status:204})
 })
})
test('review preserves XP',async({page})=>{
 const lessons=Array.from({length:3},(_,i)=>({title:'Lesson '+i,text:'Test notes',keys:['test','notes']}))
 await page.route('**/courses',r=>r.fulfill({json:[{id:123,topic:'Practice',mode:'Sample',modules:[1,2,3].map(i=>({title:'Module '+i,lessons}))}]}))
 await page.goto('http://127.0.0.1:48126')
 await page.getByText('Practice',{exact:true}).click()
 await page.locator('textarea').fill('test notes')
 await page.getByText('Check keywords').click()
 await expect(page.getByText(/Both keywords/)).toBeVisible()
 await page.getByText('Mark complete').click()
 await page.locator('aside button').first().click()
 await page.getByText('Continue',{exact:true}).click()
 await page.reload()
 await expect(page.getByText('20 XP')).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375)
})

test('exam priorities, capacity and persistence',async({page})=>{
 const lesson={title:'Patterns',text:'notes',keys:['one','two']}
 await page.route('**/courses',r=>r.fulfill({json:[{id:42,topic:'ML',mode:'Sample',modules:[{title:'Intro',lessons:[lesson]}]}]}))
 await page.goto('http://127.0.0.1:48126')
 await page.getByText('Plan my exam').click()
 await page.getByLabel(/Syllabus/).fill('Trees')
 await page.getByText('+ Add missed concepts').click()
 const tomorrow=await page.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+1);return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)})
 await page.getByLabel('Exam date').fill(tomorrow)
 await page.getByLabel('Hours per day').fill('0.25')
 await page.getByText('Create timetable').click()
 await expect(page.getByRole('alert')).toContainText('Unscheduled topics: Trees')
 await page.getByRole('checkbox',{name:/Overfitting/}).check()
 await page.reload()
 await expect(page.getByRole('checkbox')).toBeChecked()
 await page.getByText('Edit plan').click()
 await page.getByLabel('Hours per day').fill('1.5')
 await page.getByText(/Replace plan/).click()
 await expect(page.getByRole('checkbox')).toHaveCount(6)
 await expect(page.getByRole('alert')).toHaveCount(0)
})
test('boss reward only once and daily streak',async({page})=>{
 const lessons=['A','B','C'].map(title=>({title,text:'Study',keys:['a','b']}))
 await page.route('**/courses',r=>r.fulfill({json:[{id:34,topic:'Biology',mode:'Demo',modules:[1,2,3].map(i=>({title:'Unit '+i,lessons}))}]}))
 await page.route('**/quiz/**',r=>r.fulfill({json:{questions:[{question:'Choose',options:['Right','Wrong','Other'],answer:0,explanation:'Good'}]}}))
 await page.goto('http://127.0.0.1:48126')
 await page.getByText('Biology',{exact:true}).click()
 await expect(page.getByText('Complete 3 lessons').first()).toBeDisabled()
 for(let i=0;i<3;i++)await page.getByText('Mark complete').click()
 for(const name of ['Boss battle','Replay boss']){
 await page.getByText(name,{exact:false}).first().click()
 for(let i=0;i<3;i++){
 await page.getByText('Right',{exact:true}).click()
 if(i<2)await page.getByText('Next challenge').click()
 }
 await expect(page.getByText('120 XP',{exact:true})).toBeVisible()
 await page.getByText('Back to skill tree').click()
 }
 await page.reload()
 await expect(page.getByText('1 day in a row')).toBeVisible()
 await expect(page.getByText('120 XP',{exact:true})).toBeVisible()
})
