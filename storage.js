const key='alli:daily:v1'
export function day(date=new Date()){
  const d=new Date(date)
  if(d.getHours()<2) d.setDate(d.getDate()-1)
  return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')
}
export function load(){
  try{
    const s=JSON.parse(localStorage.getItem(key))
    if(s?.schema===1 && Array.isArray(s.done)) return s
  }catch{}
  return {schema:1,done:[]}
}
export function save(state){
  try{localStorage.setItem(key,JSON.stringify(state));return true}
  catch{return false}
}
export function change(state,event){
  const done=new Set(state.done)
  if(event.eventType==='activity.completed') done.add(event.activityId)
  else done.delete(event.activityId)
  state.done=[...done]
}
let connection
export async function demonstration(id,blob){
  if(!connection) connection=await new Promise((resolve,reject)=>{
    const request=indexedDB.open('alli-media',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('instructions')
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error)
  })
  return new Promise((resolve,reject)=>{
    const tx=connection.transaction('instructions',blob===undefined?'readonly':'readwrite')
    const store=tx.objectStore('instructions')
    const op=blob===undefined?store.get(id):blob===null?store.delete(id):store.put(blob,id)
    tx.oncomplete=()=>resolve(op.result)
    tx.onabort=()=>reject(tx.error)
  })
}
