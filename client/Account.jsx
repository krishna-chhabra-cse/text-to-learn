import React,{useState,useEffect} from 'react'
let account
export const videoSearchEnabled=()=>Boolean(account?.videoSearch)
export const signedIn=()=>Boolean(account?.owner)
export function Join(){
 if(!account.enabled)return <p>Account creation is unavailable until Auth0 is configured.</p>
 return <div className="mt-5">
 <p>Sign in to create courses, quizzes and exam plans, and save your progress.</p>
 <div className="flex flex-wrap gap-3 items-center font-semibold">
 <a className="rounded-xl bg-white px-4 py-3 text-indigo-950 hover:bg-indigo-50" href="/google">Continue with Google</a>
 <a className="rounded-xl border border-white/60 px-4 py-3 hover:bg-white/10" href="/signup">Create account</a>
 <a className="underline underline-offset-4" href="/login">Sign in</a>
 </div></div>
}
export async function initialize(){
 const response=await fetch('/account')
 if(!response.ok)throw Error()
 account=await response.json()
}
export function api(url,options={}){
 return fetch(url,{...options,headers:{...options.headers,...(account.owner?{'x-account':account.owner}:{})}})
}
let queue=Promise.resolve(),pending=0
const changes=new Map()
function notify(){window.dispatchEvent(new Event('sync-status'))}
function send(key,value){
 pending++;notify()
 queue=queue.then(async()=>{
  try{
   const r=await api('/progress',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,value})})
   if(r.ok&&changes.get(key)===value)changes.delete(key)
  }catch{}finally{pending--;notify()}
 })
}
export const storageAPI={
 getItem:key=>account.owner?(account.values[key]??null):null,
 setItem(key,value){
  if(!account.owner)return
  account.values[key]=value
  changes.set(key,value)
  send(key,value)
 }
}
window.addEventListener('beforeunload',e=>{if(changes.size){e.preventDefault();e.returnValue=true}})
export function Account(){
 const [,update]=useState(0)
 useEffect(()=>{
 const listener=()=>update(v=>v+1)
 window.addEventListener('sync-status',listener)
 return ()=>window.removeEventListener('sync-status',listener)
 },[])
 if(!account.enabled)return <details className="text-sm"><summary className="cursor-pointer">Local mode</summary><p>Cloud sign-in needs Auth0 and MongoDB Atlas. See the README setup guide.</p></details>
 if(!account.owner)return <a href="/login" className="primary">Sign in</a>
 return <div className="flex items-center gap-3 text-sm flex-wrap"><b>{account.name||'My account'}</b>
 {pending?'Saving…':changes.size?<button onClick={()=>changes.forEach((v,k)=>send(k,v))}>Unsaved · Retry</button>:<><span>{account.cloud?'Cloud saved':'Saved on this PC'}</span><a className="text-violet-700" href="/logout">Sign out</a></>}</div>
}
