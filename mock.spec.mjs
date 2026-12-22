import {test,expect} from '@playwright/test'
test.use({channel:'msedge',viewport:{width:375,height:800}})
const base=process.env.TEST_URL||'http://127.0.0.1:48126'
const course={id:234,topic:'Ecology',modules:['Forests','Rivers','Deserts'].map((title,m)=>({
 title,lessons:[1,2,3].map(i=>({title:'Topic '+(m*3+i),keys:['life','water'],text:'Lesson text'}))
}))}
const questions=Array.from({length:9},(_,i)=>({lesson:i+1,question:'Prompt '+i,concept:'Concept '+i,
 options:['Right','Wrong','Other'],answer:0,explanation:'Reason '+i,practice:'Draw example '+i}))
test('mock exam resumes, scores, directs revision, retries and expires',async({page})=>{
 const values={}
 let fail=false
 await page.clock.install()
 await page.route('**/account',r=>r.fulfill({json:{enabled:true,owner:'student',values}}))
 await page.route('**/courses',r=>r.fulfill({json:[course]}))
 await page.route('**/progress',r=>{
  const {key,value}=r.request().postDataJSON()
  values[key]=value
  return r.fulfill({status:204})
 })
 await page.route('**/study/234',r=>{
  expect(r.request().postDataJSON()).toEqual({action:'mock'})
  return r.fulfill(fail?{status:502,json:{error:'Retry later'}}:{json:{questions}})
 })
 const click=t=>page.getByText(t,{exact:true}).click()
 const exam=page.getByRole('region',{name:'AI mock exam'})
 await page.goto(base)
 await click('Ecology')
 await page.getByLabel('Exam duration').selectOption('5')
 await click('Start mock exam')
 await click('Right')
 await click('Next question')
 await click('Wrong')
 await expect(page.getByText('Saved on this PC')).toBeVisible()
 await page.clock.fastForward(65000)
 await page.reload()
 await click('Ecology')
 await expect(exam.getByRole('timer')).toHaveText(/^3:/)
 await expect(exam.getByRole('radio',{name:'Wrong'})).toBeChecked()
 await expect(exam.getByText('Reason 1')).toHaveCount(0)
 await click('Submit exam')
 await expect(exam.getByText('7 unanswered. Submit now?')).toBeVisible()
 await click('Keep working')
 await click('Submit exam')
 await click('Confirm submission')
 await expect(exam.getByText('1/9 · 11%')).toBeVisible()
 await expect(exam.getByRole('progressbar').first()).toHaveAccessibleName('Rivers')
 await expect(exam.getByText('Draw example 0')).toHaveCount(0)
 await expect(exam.getByText('Draw example 1')).toBeVisible()
 await click('Review all answers')
 await expect(exam.getByText('Reason 1')).toBeVisible()
 await exam.getByText(/Review lesson 2 /).click()
 await expect(page.locator('#lesson-content h2')).toHaveText('Topic 2')
 fail=true
 await click('Start new exam')
 await expect(exam.getByRole('alert')).toHaveText('Retry later')
 await expect(exam.getByText('1/9 · 11%')).toBeVisible()
 fail=false
 await click('Start new exam')
 await expect(exam.getByRole('timer')).toBeVisible()
 await page.clock.fastForward(610000)
 await expect(exam.getByText(/Auto-submitted/)).toBeVisible()
 await expect(exam.getByText('0/9 · 0%')).toBeVisible()
 await expect(exam.getByRole('radio')).toHaveCount(0)
 await expect(page.getByText('Saved on this PC')).toBeVisible()
 await page.reload()
 await click('Ecology')
 await expect(exam.getByText(/Auto-submitted/)).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375)
 await click('Start new exam')
 for(let i=0;i<9;i++){
  await click('Right')
  if(i<8)await click('Next question')
 }
 await click('Submit exam')
 await click('Confirm submission')
 await expect(exam.getByText('9/9 · 100%')).toBeVisible()
 await expect(exam.getByText(/Full marks/)).toBeVisible()
})
