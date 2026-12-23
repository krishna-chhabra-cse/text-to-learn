import {test,expect} from '@playwright/test'
const base=process.env.TEST_URL||'http://127.0.0.1:48126'
const units=['State and updates','Event handlers','Derived state','Effects and cleanup','Dependency arrays','Fetching data','Refs','Custom hooks','A focus timer']
const course={id:19,topic:'React Hooks',mode:'AI course',description:'Build a focus timer while learning how React tracks state, responds to events and cleans up effects.',
 modules:['The first render','Working with effects','Reusable behavior'].map((title,i)=>({title,lessons:units.slice(i*3,i*3+3).map(title=>({title,text:'React keeps state between renders. A setter queues a change, then React renders the component again with the updated value.',keys:['state','updater'],rich:{objective:'Update a counter using the previous state.',example:'A study timer counts each completed session. Use a functional update so two quick clicks both count.',language:'JavaScript',code:'const [sessions, setSessions] = useState(0)\nconst finish = () => setSessions(n => n + 1)',takeaway:'An updater receives the latest queued state.'}}))}))}
async function fixture(page){
 const values={'done-19':'[0,1,2,3]','mock-19':JSON.stringify({history:[3,5,6,8].map((score,i)=>({score,date:Date.UTC(2026,10,2+i*3)})),finished:true,questions:units.map((concept,i)=>({lesson:i+1,concept,question:concept,options:['One','Two','Three'],answer:0})),answers:[0,0,0,0,1,0,0,0,0]})}
 values['study-days']=JSON.stringify([0,1,2,4,6].map(n=>{const d=new Date();d.setDate(d.getDate()-n);return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}))
 await page.route('**/account',r=>r.fulfill({json:{enabled:true,owner:'demo',cloud:true,name:'Alex',values}}))
 await page.route('**/status',r=>r.fulfill({json:{configured:true}}))
 await page.route('**/courses',r=>r.fulfill({json:[course,{...course,id:20,topic:'Visual storytelling',mode:'PDF course'},{...course,id:21,topic:'Ocean currents'}]}))
}
async function fit(page){
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
}
async function capture(page,name){
 if(!process.env.SCREENSHOTS)return
 await page.evaluate(()=>document.fonts.ready)
 await page.screenshot({path:'docs/screenshots/'+name+'.png',animations:'disabled'})
}
for(const width of [320,390,768,1024,1440]){
 test('responsive learning flow '+width,async({page})=>{
  await page.setViewportSize({width,height:width<700?844:950})
  await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'})
  await page.route('**/account',r=>r.fulfill({json:{enabled:true,owner:null,values:{}}}))
  await page.goto(base)
  await expect(page.getByRole('heading',{name:'React Hooks'})).toBeVisible()
  await fit(page)
  await page.locator('link[rel=icon]').evaluate(async link=>{
   const img=new Image()
   img.src=link.href
   await img.decode()
  })
  await expect(page.getByRole('button',{name:'Red Mind',exact:true})).toBeVisible()
  await expect(page.getByLabel('Switch to light mode')).toBeVisible()
  if(width===1440||width===390)await capture(page,'home-'+width)
  await page.getByLabel('Switch to light mode').click()
  await fit(page)
  await page.getByLabel('Switch to dark mode').click()
  await expect(page.getByRole('link',{name:'Sign in',exact:true})).toHaveCount(1)
  const google=page.getByRole('link',{name:'Continue with Google'})
  await expect(google).toHaveCSS('background-color','rgb(255, 255, 255)')
  await expect(google).toHaveCSS('color','rgb(22, 25, 40)')
  await fixture(page)
  await page.reload()
  await expect(page.getByLabel('Switch to light mode')).toBeVisible()
  await expect(page.getByText('Cloud saved')).toBeVisible()
  await fit(page)
  if(width===1440||width===390)await capture(page,'dashboard-'+width)
  await page.getByRole('button',{name:'Progress',exact:true}).click()
  await expect(page.getByText('Learning analytics')).toBeInViewport()
  if(width===1440)await capture(page,'analytics')
  await page.getByRole('heading',{name:'React Hooks',exact:true}).click()
  await expect(page.locator('article code')).toBeVisible()
  await fit(page)
  if(width<761)await page.getByLabel('Jump to lesson').selectOption('0')
  else await page.locator('aside button').first().click()
  await expect(page.locator('article h2')).toHaveText(units[0])
  await page.getByLabel('Switch to light mode').click()
  await page.evaluate(()=>scrollTo(0,0))
  if(width===1440||width===390)await capture(page,'lesson-'+width)
  await page.getByRole('button',{name:'Practice',exact:true}).click()
  await expect(page.getByText('AI mock exam')).toBeInViewport()
  await fit(page)
 })
}
