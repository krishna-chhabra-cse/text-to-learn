// Pure rules for remembered misunderstandings. Stored per course as {clear:[lesson],items:[clue]}.
const WAITS=[2,7] // Days before the first and second check. Passing both marks a clue fixed.
const LIMIT=30
export const PASSES=WAITS.length
export function after(days,now=Date.now()){
 const d=new Date(now)
 d.setHours(0,0,0,0)
 d.setDate(d.getDate()+days)
 return d.getTime()
}
export const fixed=x=>x.stage>=PASSES
const same=(x,lesson,concept)=>x.lesson===lesson&&x.concept.trim().toLowerCase()===concept.trim().toLowerCase()
export function record(saved,lesson,{clue,clear},now=Date.now()){
 const rest=saved.clear.filter(n=>n!==lesson)
 if(!clue)return clear?{...saved,clear:[...rest,lesson]}:saved
 const item={id:now+'-'+lesson,lesson,...clue,stage:0,due:after(WAITS[0],now)}
 const items=[...saved.items.filter(x=>!same(x,lesson,clue.concept)),item]
 while(items.length>LIMIT){
  const done=items.findIndex(fixed)
  items.splice(Math.max(0,done),1)
 }
 return {clear:rest,items}
}
export function grade(saved,id,passed,now=Date.now()){
 return {...saved,items:saved.items.map(x=>{
  if(x.id!==id)return x
  const stage=passed?x.stage+1:0
  return {...x,stage,due:stage>=PASSES?null:after(passed?WAITS[stage]:1,now)}
 })}
}
export const forget=(saved,id)=>({...saved,items:saved.items.filter(x=>x.id!==id)})
export function score(saved,lesson){
 const items=saved.items.filter(x=>x.lesson===lesson)
 const clear=Number(saved.clear.includes(lesson))
 return {total:items.length+clear,correct:items.filter(fixed).length+clear,concept:items.find(x=>!fixed(x))?.concept}
}
