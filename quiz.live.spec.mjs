import {liveStudent} from './live-student.mjs'
import {test,expect} from '@playwright/test'
test.beforeEach(liveStudent)
test.use({channel:'msedge',viewport:{width:375,height:800}})
test.skip(!process.env.LIVE_QUIZ, 'Requires Gemini')
test('live quiz and targeted review',async({page})=>{
 test.setTimeout(90000)
 const base='http://127.0.0.1:48126'
 const course={topic:'Machine Learning'}
 const responsePromise=page.waitForResponse(r=>r.url().includes('/quiz/'),{timeout:70000})
 await page.goto(base)
 await page.getByRole('button').filter({hasText:course.topic}).first().click()
 await page.getByText('Start quiz',{exact:true}).click()
 const response=await responsePromise
 expect(response.status()).toBe(200)
 const {questions}=await response.json()
 expect(questions).toHaveLength(4)
 for(const miss of [true,false]){
 for(const [i,q] of questions.entries()){
 await page.getByText(q.question,{exact:false}).first().waitFor()
 await page.locator('article section').filter({hasText:'Lesson quiz'}).locator('button').nth((q.answer+Number(miss&&i===0))%3).click()
 if(i<3)await page.getByText('Next question').click()
 }
 await expect(page.getByText(miss?'Score 3/4':'Score 4/4')).toBeVisible()
 await page.getByText('Dashboard',{exact:true}).click()
 await page.reload()
 await page.getByText('My courses',{exact:true}).first().waitFor()
 if(miss){
 await page.getByText('Review next',{exact:true}).waitFor()
 await page.locator('section button').filter({hasText:'3/4'}).first().click()
 await page.getByText('Retry quiz').click()
 }else{
 await page.getByText(course.topic,{exact:true}).first().waitFor()
 await expect(page.getByText('Review next',{exact:true})).toHaveCount(0)
 }
 }
})
test('tutor feedback and revision',async({page})=>{
 test.setTimeout(90000)
 await page.goto('http://127.0.0.1:48126')
 await page.getByRole('button').filter({hasText:/machine learning/i}).first().click()
 await page.locator('aside button').first().click()
 const draft=page.getByLabel('Your explanation')
 await draft.fill('Machine learning uses data to find patterns, but it always predicts new examples perfectly.')
 const response=page.waitForResponse(r=>r.url().includes('/teach/'),{timeout:70000})
 await page.getByText('Get AI feedback').click()
 const r=await response
 expect(r.status()).toBe(200)
 console.log((await r.json()).correction)
 await page.getByText('Try this next').waitFor()
 await page.getByText(/Revise my explanation/).click()
 await expect(draft).toBeFocused()
 await draft.fill('Models can make mistakes on unseen examples.')
 await expect(page.getByText('Accuracy check')).toHaveCount(0)
})

test('live Gemini exam and revision tasks',async({page})=>{
 test.setTimeout(145000)
 await page.goto('http://127.0.0.1:48126')
 await page.getByRole('heading',{name:'Machine Learning',exact:true}).click({timeout:8000})
 const response=page.waitForResponse(r=>r.url().includes('/study/'),{timeout:130000})
 await page.getByText('Start mock exam').click()
 const {questions}=await (await response).json()
 expect(questions).toHaveLength(9)
 await page.getByText('Submit exam').click()
 await page.getByText('Confirm submission').click()
 await expect(page.getByText(questions[0].practice,{exact:true})).toBeVisible()
})
