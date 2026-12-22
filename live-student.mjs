import {existsSync,readFileSync} from 'node:fs'
import {parseEnv} from 'node:util'
import {DatabaseSync} from 'node:sqlite'

// Keep live provider tests independent of real student accounts and saved courses.
export async function liveStudent({page}){
 // The in-memory server emulates Vercel but must use the project's local narration key.
 if(!process.env.VERCEL&&existsSync('.env')){
  const key=parseEnv(readFileSync('.env','utf8')).ELEVENLABS_API_KEY
  if(key)process.env.ELEVENLABS_API_KEY=key
 }
 process.env.VERCEL='1'
 const {handler}=await import('./server.mjs')
 const {localRepository}=await import('./accounts.mjs')
 const db=new DatabaseSync(':memory:')
 const store=localRepository(db,'test')
 const texts=['Machine learning uses data to learn patterns and predict outcomes on unseen examples. Models can make mistakes, especially on new data.','Supervised learning uses labeled examples with known answers.','Unsupervised learning finds patterns without labels, such as clusters.','Regression predicts numbers such as prices.','Classification predicts categories like spam or legitimate mail.','Training data fits model parameters.','Validation data helps select model settings.','Overfitting occurs when a model memorizes training data and performs poorly on new data.','Test data estimates final performance and should be held out until the end.']
 const modules=['Basics','Tasks','Evaluation'].map((title,i)=>({title,lessons:texts.slice(3*i,3*i+3).map(text=>({title:text.split(' ').slice(0,2).join(' '),text,keys:['data','patterns']}))}))
 const course={topic:'Machine Learning',modules}
 const id=store.add(course)
 await page.route('**/account',r=>r.fulfill({json:{enabled:true,owner:'test',values:store.load()}}))
 await page.route('**/courses',r=>r.fulfill({json:store.list()}))
 await page.route('**/progress',r=>{
  const {key,value}=r.request().postDataJSON()
  store.save(key,value)
  return r.fulfill({status:204})
 })
 await page.route(/\/(listen|quiz|teach|study)\/\d+(\/\d+)?$/,async r=>{
  const request=r.request(),path=new URL(request.url()).pathname
  const req={method:'POST',url:path,path,store,course:store.get(id),headers:request.headers(),body:request.postDataJSON()}
  let status=200
  const res={setHeader(){},status(n){status=n;return this},writeHead(n){return this.status(n)},
   end(body){return r.fulfill({status,body,contentType:'application/json'})},json(data){return this.end(JSON.stringify(data))}}
  await handler(req,res)
 })
 page.on('close',()=>db.close())
}
