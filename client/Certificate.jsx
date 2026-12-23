import React,{useState,useEffect} from 'react'
import {jsPDF} from 'jspdf'
import {api} from './Account'
import {Award} from 'lucide-react'

const link=c=>location.origin+'/?verify='+c.id
function download(c){
 const pdf=new jsPDF({orientation:'landscape',unit:'pt',format:'a4'})
 const w=pdf.internal.pageSize.getWidth(),h=pdf.internal.pageSize.getHeight()
 pdf.setFillColor('#fffaf5').rect(0,0,w,h,'F')
 pdf.setDrawColor('#b01426').setLineWidth(2).rect(24,24,w-48,h-48)
 pdf.setLineWidth(.5).rect(31,31,w-62,h-62)
 function line(text,y,size,color='#201c1b'){
  pdf.setFont('helvetica','bold').setTextColor(color).setFontSize(size)
  if(/[^ -~]/.test(text)||pdf.getTextWidth(text)>680){
   const canvas=document.createElement('canvas')
   canvas.width=2100;canvas.height=size*5
   const ctx=canvas.getContext('2d')
   ctx.font='bold '+size*3+'px Inter, sans-serif';ctx.textAlign='center';ctx.fillStyle=color
   ctx.fillText(text,1050,size*3,2040)
   pdf.addImage(canvas.toDataURL(),'PNG',w/2-350,y-size,700,size*5/3)
  }else pdf.text(text,w/2,y,{align:'center'})
 }
 line('RED MIND',90,20,'#b01426')
 line('Certificate of completion',162,40)
 line('AWARDED TO',218,11,'#b01426')
 line(c.name,273,36)
 line('For completing all nine lessons of the self-paced course',326,15)
 line(c.topic,371,25,'#b01426')
 line('Issued '+c.date,428,13)
 line('Credential ID   '+c.id,465,11)
 line(link(c),508,12,'#b01426')
 pdf.link(50,489,w-100,30,{url:link(c)})
 pdf.save('Red Mind-certificate-'+c.id+'.pdf')
}
function Credential({cert}){
 return <div className="p-6 rounded-2xl bg-violet-50 text-center border border-violet-200 my-4">
 <Award className="mx-auto text-violet-700 mb-3" size={40}/>
 <small>Red Mind · Certificate of completion</small>
 <h2>{cert.name}</h2>
 <p>Completed all nine lessons in <b>{cert.topic}</b></p>
 <div className="text-sm">Issued {cert.date} · Self-paced study</div>
 <p className="font-mono text-xs">{cert.id}</p>
 <button className="primary mx-auto" onClick={()=>download(cert)}>Download certificate PDF</button>
 </div>
}
export function Verify({id}){
 const [cert,set]=useState(),[error,warn]=useState('')
 useEffect(()=>{fetch('/verify/'+encodeURIComponent(id)).then(async r=>{
  if(r.status===404)return warn('Certificate not found or revoked.')
  if(!r.ok)throw Error()
  set(await r.json())
 }).catch(()=>warn('Verification unavailable. Please retry.'))},[id])
 return <main className="mx-auto max-w-2xl p-6"><a className="font-bold text-violet-700" href="/">Red Mind</a>
 {cert?<><h2>Verified completion record</h2><Credential cert={cert}/><p>This record confirms self-reported lesson completion. It does not certify identity or a proctored exam.</p></>:<p>{error||'Checking certificate…'}</p>}</main>
}
export function Certificate({course,update,completed}){
 const [name,type]=useState(''),[error,warn]=useState(''),[busy,wait]=useState(false)
 const cert=course.certificate
 async function submit(e){
  e.preventDefault()
  wait(true);warn('')
  try{
   const r=await api('/certificates/'+course.id,{method:cert?'DELETE':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name})})
   if(!r.ok)throw Error()
   update(cert?null:await r.json())
  }catch{warn('Could not update your certificate. Wait for your progress to save and try again.')}finally{wait(false)}
 }
 return <section className="panel my-5"><h3>Course certificate</h3>
 {cert?<><Credential cert={cert}/>
 <div className="flex gap-4 flex-wrap text-violet-700 font-semibold">
 <a target="_blank" rel="noreferrer" href={link(cert)}>Public verification link ↗</a>
 <a target="_blank" rel="noreferrer" href={'https://www.linkedin.com/sharing/share-offsite/?url='+encodeURIComponent(link(cert))}>Share on LinkedIn ↗</a></div>
 <details className="mt-4"><summary>Revoke certificate</summary><p>This permanently disables this public link.</p><button disabled={busy} onClick={submit}>Confirm revocation</button></details></>:
 completed===9?<form onSubmit={submit}>
 <p>Anyone with the link can see your chosen name, course title, date and certificate ID. You can revoke the link later.</p>
 <label>Certificate name<input className="w-full rounded-xl p-3 border my-3" required maxLength={70} value={name} onChange={e=>type(e.target.value)}/></label>
 <button className="primary" disabled={busy||!name.trim()}>Issue public certificate</button></form>:
 <p>Complete all 9 lessons to unlock your certificate. {completed} complete.</p>}
 {error&&<p role="alert">{error}</p>}</section>
}
