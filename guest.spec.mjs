import {test,expect} from '@playwright/test'
test.use({viewport:{width:375,height:800}})
const base=process.env.TEST_URL||'http://127.0.0.1:48126'
test('public sample is read-only',async({page})=>{
 await page.goto(base)
 const {enabled}=await (await page.request.get(base+'/account')).json()
 if(enabled){
 await expect(page.getByText('Continue with Google')).toHaveAttribute('href','/google')
 await expect(page.getByText('Create account')).toHaveAttribute('href','/signup')
 }else await expect(page.getByText(/Account creation is unavailable/)).toBeVisible()
 await expect(page.getByText('React Hooks',{exact:true})).toBeVisible()
 await expect(page.locator('form,textarea')).toHaveCount(0)
 await page.getByText('React Hooks',{exact:true}).click()
 await expect(page.getByText('Ready to practice?')).toBeVisible()
 await expect(page.getByText(/Start mock exam|Start quiz|Mark complete|Listen in Hinglish|Plan my exam/)).toHaveCount(0)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375)
})
test('lesson bookmarks survive reload, back and forward',async({page})=>{
 await page.goto(base)
 await page.getByText('React Hooks',{exact:true}).click()
 const picker=page.getByLabel('Jump to lesson')
 await picker.selectOption('4')
 await expect(page).toHaveURL(/#\/courses\/1\/module\/2\/lesson\/2$/)
 await page.reload()
 await expect(picker).toHaveValue('4')
 await page.goBack()
 await expect(picker).toHaveValue('0')
 await page.goForward()
 await expect(picker).toHaveValue('4')
})
test('guest creation is rejected before provider calls',async({request})=>{
 for(const method of ['PATCH','DELETE']){
 const r=await request.fetch(base+'/courses/1',{method,data:{topic:'sample'}})
 expect(r.status(),method).toBe(401)
 }
 for(const path of ['certificates/1','videos/1/0','pdf','study/1','courses','progress','teach/1/0','quiz/1/0','listen/1/0','coach']){
 const r=await request.post(base+'/'+path,{data:{topic:'sample'}})
 expect(r.status(),path).toBe(401)
 }
})
test('Auth0 redirects use signup and Google',async({request})=>{
 if(!(await (await request.get(base+'/account')).json()).enabled){
  expect(process.env.TEST_URL).toBeFalsy()
  return
 }
 for(const [path,key,value] of [['signup','screen_hint','signup'],['google','connection','google-oauth2']]){
 const r=await request.get(base+'/'+path,{maxRedirects:0})
 expect(r.status()).toBe(302)
 const u=new URL(r.headers().location)
 expect(u.searchParams.get(key)).toBe(value)
 expect(u.searchParams.get('redirect_uri')).toBe(base+'/callback')
 }
})

test('unknown public certificate has no private data',async({page,request})=>{
 const id='00000000-0000-4000-8000-000000000000'
 const result=await request.get(base+'/verify/'+id)
 expect(result.status()).toBe(404)
 expect(result.headers()['x-robots-tag']).toBe('noindex')
 await page.goto(base+'/?verify='+id)
 await expect(page.getByText('Certificate not found or revoked.')).toBeVisible()
 await expect(page.getByText('My courses')).toHaveCount(0)
})
