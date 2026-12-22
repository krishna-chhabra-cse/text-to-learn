import {Button,GoogleMark} from './Button'
import React,{useState,useEffect} from 'react'
let account
export const videoSearchEnabled=()=>Boolean(account?.videoSearch)
export const signedIn=()=>Boolean(account?.owner)
export function Join(){
 if(!account.enabled)return <p>Account creation is unavailable until Auth0 is configured.</p>
 return <div className="mt-5">
 <p>Turn a topic or PDF into nine lessons. Explain what you learned, hear it in Hinglish and practice what you missed.</p>
 <div className="join-actions">
 <Button asChild variant="google"><a href="/google"><GoogleMark/>Continue with Google</a></Button>
 <Button asChild variant="outline"><a href="/signup">Create account <span aria-hidden="true">→</span></a></Button>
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
 if(!account.owner)return <Button asChild><a href="/login">Sign in</a></Button>
 return <div className="identity"><b>{account.name||'My account'}</b>
 {pending?'Saving…':changes.size?<button onClick={()=>changes.forEach((v,k)=>send(k,v))}>Unsaved · Retry</button>:<><span>{account.cloud?'Cloud saved':'Saved on this PC'}</span><a className="text-violet-700" href="/logout">Sign out</a></>}</div>
}
