import {getDocumentProxy} from 'unpdf'

export async function pagesFromPdf(encoded){
 if(typeof encoded!=='string'||encoded.length>2800000)throw Error('Select a PDF up to 2 MB.')
 const bytes=Buffer.from(encoded,'base64')
 if(bytes.length>2097152||bytes.toString('ascii',0,5)!=='%PDF-')throw Error('Select a valid PDF up to 2 MB.')
 const doc=await getDocumentProxy(new Uint8Array(bytes),{isEvalSupported:false}).catch(()=>null)
 if(!doc)throw Error('Could not open the PDF. Check for damage or a password.')
 try{
  if(doc.numPages>150)throw Error('Split the PDF into sections of 150 pages or fewer.')
  const pages=[]
  let size=0
  for(let i=1;i<=doc.numPages;i++){
   const page=await doc.getPage(i)
   const {items}=await page.getTextContent()
   const text=items.map(x=>x.str||'').join(' ').replace(/\s+/g,' ').trim()
   page.cleanup()
   size+=text.length
   if(size>180000)throw Error('Too much text. Upload a shorter chapter (180,000 characters max).')
   if(text)pages.push({page:i,text})
  }
  if(size<80)throw Error('Too little selectable text. Run OCR on scanned pages first.')
  return {pages,total:doc.numPages}
 }finally{await doc.loadingTask.destroy()}
}
export function summary({sourcePages,...course}){return course}

export function evidence(pages,quotes){
 if(!Array.isArray(quotes))return []
 return quotes.slice(0,3).flatMap(q=>{
  if(typeof q!=='string')return []
  const quote=q.replace(/\s+/g,' ').trim()
  const page=quote.length>=10&&quote.length<=500&&pages.find(p=>p.text.includes(quote))
  return page?[{page:page.page,quote}]:[]
 })
}
