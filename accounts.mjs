import {summary} from './materials.mjs'
import express from 'express'
import oidc from 'express-openid-connect'
import {MongoClient} from 'mongodb'
import {randomInt,createHash,randomUUID} from 'node:crypto'
import {existsSync} from 'node:fs'
if(existsSync('.env'))process.loadEnvFile('.env')
const {AUTH0_DOMAIN,AUTH0_CLIENT_ID,AUTH0_CLIENT_SECRET,SESSION_SECRET,MONGODB_URI}=process.env
const enabled=!!(AUTH0_DOMAIN&&AUTH0_CLIENT_ID&&AUTH0_CLIENT_SECRET&&SESSION_SECRET)
const hosted=!!process.env.VERCEL
const origin=process.env.APP_ORIGIN||'http://127.0.0.1:48126'
const cloud=enabled&&MONGODB_URI?new MongoClient(MONGODB_URI,{serverSelectionTimeoutMS:7000}).db('learnova'):null

// Daily limits. Each can be changed with an environment variable; 0 switches that AI feature off.
export function cap(name,fallback){
 const value=process.env[name]
 return value&&Number(value)>=0?Number(value):fallback
}

// Reserve before calling providers. Failed attempts only consume the retry budget.
export async function meteredAudio(usage,owner,generate){
 const day=new Date().toISOString().slice(0,10)
 const held=[]
 let completed=false
 try{
  for(const [kind,who,limit] of [['attempt',owner,cap('AUDIO_TRIES_PER_USER',6)],['attempt','total',cap('AUDIO_TRIES_TOTAL',180)],['clip',owner,cap('AUDIO_CLIPS_PER_USER',2)],['clip','total',cap('AUDIO_CLIPS_TOTAL',60)]]){
   const _id=day+':narration:'+kind+':'+who
   const row=await usage.findOneAndUpdate({_id},{$inc:{count:1}},{upsert:true,returnDocument:'after'})
   if(kind==='clip')held.push(_id)
   if(row.count>limit)return {limited:true,error:'Daily narration limit reached. Replay a saved clip or try after 00:00 UTC.'}
  }
  const result=await generate()
  completed=Boolean(result.audio)
  return result
 }finally{
  if(!completed&&held.length)await usage.updateMany({_id:{$in:held}},{$inc:{count:-1}})
 }
}

export function courseKeys(id){
 return ['done-'+id,'wins-'+id,'deck-'+id,'mock-'+id,'gaps-'+id,...Array.from({length:9},(_,i)=>'quiz-'+id+'-'+i)]
}
export function repository(database,owner){
 const courses=database.collection('courses')
 const progress=database.collection('progress')
 return {
  async list(){return (await courses.find({owner},{projection:{data:1}}).sort({created:-1}).toArray()).map(x=>({...summary(x.data),id:x._id}))},
  async get(id){return (await courses.findOne({_id:id,owner},{projection:{data:1}}))?.data},
  // Kept beside the course, like audio clips, so a quiz is generated once and removed with its course.
  async quiz(id,n,generate){
   const field='quizzes.'+n
   const saved=(await courses.findOne({_id:id,owner},{projection:{[field]:1}}))?.quizzes?.[n]
   if(saved)return saved
   const data=await generate()
   await courses.updateOne({_id:id,owner},{$set:{[field]:data}})
   return data
  },
  async narration(id,n,voice,generate,language='en'){
   // Preserve existing English clips. Keep translations outside the course document's size limit.
   const translated=language!=='en'
   const translations=translated?database.collection('translatedClips'):null
   const clipId={owner,id,n,language}
   const field='clips.'+n
   const cached=translated?await translations.findOne({_id:clipId}):(await courses.findOne({_id:id,owner},{projection:{[field]:1}}))?.clips?.[n]
   if(cached?.voice===voice)return {script:cached.script,audio:Buffer.from(cached.mp3,'base64')}
   const result=hosted?await meteredAudio(database.collection('dailyUsage'),owner,generate):await generate()
   if(result.audio){
    const clip={voice,script:result.script,mp3:Buffer.from(result.audio).toString('base64')}
    if(translated)await translations.updateOne({_id:clipId},{$set:clip},{upsert:true})
    else await courses.updateOne({_id:id,owner},{$set:{[field]:clip}})
   }
   return result
  },
  async add(data){
   const id=randomInt(10000000000,100000000000000)
   await courses.insertOne({_id:id,owner,created:new Date(),data})
   return id
  },
  async updateCourse(id,field,value){
   const query={_id:id,owner}
   if(field==='certificate'&&value)query['data.certificate']=null
   return (await courses.updateOne(query,{$set:{['data.'+field]:value}})).matchedCount===1
  },
  async rename(id,topic){
   return (await courses.updateOne({_id:id,owner},{$set:{'data.topic':topic}})).matchedCount===1
  },
  async remove(id){
   const removed=await courses.deleteOne({_id:id,owner})
   if(!removed.deletedCount)return false
   await database.collection('translatedClips').deleteMany({'_id.owner':owner,'_id.id':id})
   await progress.updateOne({_id:owner},{$unset:Object.fromEntries(courseKeys(id).map(k=>['values.'+k,'']))})
   return true
  },
  async load(){return (await progress.findOne({_id:owner}))?.values||{}},
  async save(key,value){
   if(!/^(study-days|learnova-exam-v1|(?:wins|done|deck|mock|gaps)-\d+|quiz-\d+-[0-8])$/.test(key)||typeof value!=='string')throw Error()
   JSON.parse(value)
   await progress.updateOne({_id:owner},{$set:{['values.'+key]:value}},{upsert:true})
  }
 }
}
export function localRepository(db,owner){
 db.exec('CREATE TABLE IF NOT EXISTS personal(id INTEGER PRIMARY KEY,owner TEXT,data TEXT);CREATE TABLE IF NOT EXISTS activity(owner TEXT,k TEXT,v TEXT,PRIMARY KEY(owner,k))')
 return {
  list:()=>db.prepare('SELECT id,data FROM personal WHERE owner=? ORDER BY rowid DESC').all(owner).map(x=>({...summary(JSON.parse(x.data)),id:x.id})),
  get:id=>JSON.parse(db.prepare('SELECT data FROM personal WHERE id=? AND owner=?').get(id,owner)?.data||'null'),
  add(data){
   const id=randomInt(10000000000,100000000000000)
   db.prepare('INSERT INTO personal VALUES(?,?,?)').run(id,owner,JSON.stringify(data))
   return id
  },
  updateCourse(id,field,value){
   const data=this.get(id)
   if(!data||(field==='certificate'&&value&&data.certificate))return false
   const parts=field.split('.'),last=parts.pop()
   parts.reduce((obj,k)=>obj[k],data)[last]=value
   return !!db.prepare('UPDATE personal SET data=? WHERE id=? AND owner=?').run(JSON.stringify(data),id,owner).changes
  },
  rename(id,topic){
   const data=this.get(id)
   if(!data)return false
   return !!db.prepare('UPDATE personal SET data=? WHERE id=? AND owner=?').run(JSON.stringify({...data,topic}),id,owner).changes
  },
  remove(id){
   if(!db.prepare('DELETE FROM personal WHERE id=? AND owner=?').run(id,owner).changes)return false
   const remove=db.prepare('DELETE FROM activity WHERE owner=? AND k=?')
   for(const k of courseKeys(id))remove.run(owner,k)
   return true
  },
  load:()=>Object.fromEntries(db.prepare('SELECT k,v FROM activity WHERE owner=?').all(owner).map(x=>[x.k,x.v])),
  save(k,v){
   if(!/^(study-days|learnova-exam-v1|(?:wins|done|deck|mock|gaps)-\d+|quiz-\d+-[0-8])$/.test(k)||typeof v!=='string')throw Error()
   JSON.parse(v)
   db.prepare('INSERT OR REPLACE INTO activity VALUES(?,?,?)').run(owner,k,v)
  }
 }
}
export async function issue(store,id,name){
 const course=await store.get(id)
 if(!course)return null
 if(course.certificate)return course.certificate
 if(typeof name!=='string'||!name.trim()||name.length>70||/[\x00-\x1f]/.test(name))return null
 const done=JSON.parse((await store.load())['done-'+id]||'[]')
 if(!Array.isArray(done)||!Array.from({length:9},(_,i)=>i).every(i=>done.includes(i)))return null
 const certificate={id:randomUUID(),name:name.trim(),topic:course.topic,date:new Date().toISOString().slice(0,10)}
 if(await store.updateCourse(id,'certificate',certificate))return certificate
 return (await store.get(id))?.certificate
}
export async function lookup(db,database,id){
 if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id))return null
 if(database)return (await database.collection('courses').findOne({'data.certificate.id':id},{projection:{'data.certificate':1}}))?.data.certificate
 localRepository(db,'')
 const row=db.prepare("SELECT json_extract(data,'$.certificate') AS cert FROM personal WHERE json_extract(data,'$.certificate.id')=?").get(id)
 return row&&JSON.parse(row.cert)
}
export function application(db,handler){
 const app=express()
 if(hosted)app.set('trust proxy',1)
 app.disable('x-powered-by')
 app.use((req,res,next)=>{
  res.set('Cache-Control','no-store')
  if(!hosted&&req.headers.host!=='127.0.0.1:48126'&&req.headers.host!=='localhost:48126')return res.sendStatus(403)
  if(['POST','DELETE','PATCH'].includes(req.method)&&req.path!=='/callback'&&req.headers.origin&&req.headers.origin!==origin&&(hosted||req.headers.origin!=='http://localhost:48126'))return res.sendStatus(403)
  next()
 })
 app.use('/pdf',express.json({limit:'3mb'}))
 app.use(express.json({limit:'256kb'}))
 app.get('/verify/:id',async(req,res)=>{
  const cert=await lookup(db,cloud,req.params.id)
  res.set('X-Robots-Tag','noindex')
  if(!cert)return res.sendStatus(404)
  res.json(cert)
 })
 if(enabled)app.use(oidc.auth({
  authRequired:false,auth0Logout:true,baseURL:origin,secret:SESSION_SECRET,
  issuerBaseURL:'https://'+AUTH0_DOMAIN,clientID:AUTH0_CLIENT_ID,clientSecret:AUTH0_CLIENT_SECRET,
  authorizationParams:{response_type:'code',response_mode:'query',scope:'openid profile email'}
 }))
 if(enabled){
  app.get('/signup',(req,res)=>res.oidc.login({returnTo:'/',authorizationParams:{screen_hint:'signup',prompt:'login'}}))
  app.get('/google',(req,res)=>res.oidc.login({returnTo:'/',authorizationParams:{connection:'google-oauth2',prompt:'login'}}))
 }
 app.use(async(req,res,next)=>{
  if(req.path==='/'&&req.method==='GET')return next()
  const user=req.oidc?.user
  const owner=user?createHash('sha256').update(user.iss+'|'+user.sub).digest('hex'):null
  if(owner)req.store=cloud?repository(cloud,owner):localRepository(db,owner)
  if(req.path==='/account')return res.json({enabled,videoSearch:Boolean(process.env.YOUTUBE_API_KEY),cloud:!!cloud,owner,name:user?.name||user?.email,values:owner?await req.store.load():{}})
  if((req.headers['x-account']||null)!==owner)return res.status(401).json({error:'Account changed. Refresh the page.'})
  if(!owner&&!(req.method==='GET'&&['/courses','/status'].includes(req.path)))return res.status(401).json({error:'Sign in to create study materials.'})
  if(hosted&&owner&&req.method==='POST'&&req.path!=='/progress'&&!req.path.startsWith('/certificates/')&&!req.path.startsWith('/listen/')){
   const day=new Date().toISOString().slice(0,10)
   const usage=cloud.collection('dailyUsage')
   for(const [who,max] of [[owner,cap('AI_REQUESTS_PER_USER',30)],['total',cap('AI_REQUESTS_TOTAL',800)]]){
    const row=await usage.findOneAndUpdate({_id:day+':'+who+':false'},{$inc:{count:1}},{upsert:true,returnDocument:'after'})
    if(row.count>max)return res.status(429).json({error:'Daily request limit reached. Try again tomorrow.'})
   }
  }
  const match=req.path.match(/^\/(?:listen|teach|quiz|videos)\/(\d+)\//)
  if(match&&!owner&&Number(match[1])>=10000000000)return res.sendStatus(404)
  if(match&&owner){
   req.course=await req.store.get(Number(match[1]))
   if(!req.course)return res.sendStatus(404)
  }
  next()
 })
 app.post('/progress',express.json({limit:'256kb'}),async(req,res)=>{
  if(!req.store)return res.sendStatus(401)
  await req.store.save(req.body.key,req.body.value)
  res.sendStatus(204)
 })
 app.post('/certificates/:id',async(req,res)=>{
  const cert=await issue(req.store,Number(req.params.id),req.body?.name)
  if(!cert)return res.status(409).json({error:'Check the name and wait for all nine lessons to save.'})
  res.json(cert)
 })
 app.delete('/certificates/:id',async(req,res)=>{
  res.sendStatus(await req.store.updateCourse(Number(req.params.id),'certificate',null)?204:404)
 })
 app.all('/courses/:id',async(req,res)=>{
  const id=Number(req.params.id)
  if(!req.store||!Number.isSafeInteger(id))return res.sendStatus(404)
  let changed
  if(req.method==='PATCH'){
   const title=req.body?.topic
   if(typeof title!=='string'||!title.trim()||title.length>120)return res.status(400).json({error:'Enter a title up to 120 characters.'})
   changed=await req.store.rename(id,title.trim())
  }else if(req.method==='DELETE'){
   changed=await req.store.remove(id)
   if(changed){
    db.prepare('DELETE FROM quizzes WHERE course=?').run(id)
    db.prepare('DELETE FROM narration WHERE course=?').run(id)
   }
  }else return res.sendStatus(405)
  return changed?res.sendStatus(204):res.status(404).json({error:'Course unavailable.'})
 })
 app.use(handler)
 app.use((err,req,res,next)=>res.status(503).json({error:'Account service unavailable. Check Auth0 and Atlas settings.'}))
 return app
}
