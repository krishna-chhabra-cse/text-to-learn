import {jsPDF} from 'jspdf'
import '@fontsource/inter/latin-400.css'

export async function downloadNotes(course,index,questions){
 await document.fonts.load('16px Inter')
 const pdf=new jsPDF({unit:'pt',format:'a4',compress:true})
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const purple='#6041ce',ink='#211e41'
 let y=0
 function page(){
  if(y)pdf.addPage()
  pdf.setFillColor(purple).rect(0,0,596,7,'F')
  pdf.setFont('helvetica','bold').setTextColor(purple).setFontSize(16).text('Learnova',44,44)
  pdf.setFontSize(10).text('STUDY NOTES',550,44,{align:'right'})
  pdf.setDrawColor('#ddd7f1').line(44,60,550,60).line(44,793,550,793)
  pdf.setFont('helvetica','normal').setTextColor(ink).text('Learnova   /   Personal study copy',44,813)
  pdf.text(String(pdf.getNumberOfPages()),550,813,{align:'right'})
  y=90
 }
 function write(value,size=12,bold=false,color=ink,keep=0,mono=false){
  const height=size*1.5
  if(y+keep+height>780)page()
  pdf.setFont(mono?'courier':'helvetica',bold?'bold':'normal').setFontSize(size).setTextColor(color)
  for(const para of value.split('\n')){
   const image=/[^\u0020-\u007e\u00a0-\u00ff]/.test(para)
   let lines
   if(image){
    ctx.font=(bold?'bold ':'')+size+'px Inter, sans-serif'
    lines=['']
    for(const {segment} of new Intl.Segmenter(undefined,{granularity:'word'}).segment(para)){
     if(ctx.measureText(lines.at(-1)+segment).width>500)lines.push('')
     lines[lines.length-1]+=segment
    }
   }else lines=pdf.splitTextToSize(para||' ',500)
   for(const line of lines){
    if(y+height>780){page();pdf.setFont(mono?'courier':'helvetica',bold?'bold':'normal').setFontSize(size).setTextColor(color)}
    if(image){
     canvas.width=1530;canvas.height=Math.ceil(height*3)
     ctx.scale(3,3);ctx.fillStyle=color;ctx.font=(bold?'bold ':'')+size+'px Inter, sans-serif'
     ctx.fillText(line,0,size*1.1,504)
     pdf.addImage(canvas.toDataURL(),'PNG',44,y-size*1.1,510,height)
    }else pdf.text(line,44,y)
    y+=height
   }
  }
  y+=8
 }
 const lessons=course.modules.flatMap(m=>m.lessons)
 for(const [i,l] of lessons.entries()){
  if(index!==null&&i!==index)continue
  page()
  write(course.topic,12,true,purple)
  write('MODULE '+(Math.floor(i/3)+1)+'   /   LESSON '+(i+1),10,true,purple)
  write(l.title,23,true)
  write('Key concepts',13,true,purple,28)
  write(l.keys.join('  /  '))
  if(l.rich)write('Objective: '+l.rich.objective,12,true,ink,40)
  write(l.text)
  if(l.rich){
   write('Worked example',14,true,purple,42)
   write(l.rich.example)
   if(l.rich.code){
    write(l.rich.language||'Code',11,true,purple,35)
    write(l.rich.code,10,false,ink,0,true)
   }
   write('Takeaway: '+l.rich.takeaway,12,true)
  }
  write('Recall practice',14,true,purple,48)
  write('Explain the lesson from memory and give a new example using '+l.keys.join(' and ')+'.')
  if(questions?.length){
   write('Self-check',16,true,purple,70)
   questions.forEach((q,j)=>{
    write((j+1)+'. '+q.question,12,true,ink,70)
    write(q.options.map((o,k)=>'ABC'[k]+'. '+o).join('\n'))
   })
   write('Answer key',16,true,purple,50)
   questions.forEach((q,j)=>write((j+1)+'. '+'ABC'[q.answer]+'  '+q.explanation))
  }
 }
 const filename=course.topic.replace(/[^\p{L}\p{N}-]+/gu,'-').slice(0,65)
 pdf.save('Learnova-'+filename+(index===null?'-course':'-lesson-'+(index+1))+'.pdf')
}
