import {load,save,change,day,demonstration} from './storage.js'
import {showMedia,release} from './media.js'
import {files,version,cacheName} from './assets.js'

const $=s=>document.querySelector(s)
const modal=$('dialog'), body=$('article'), state=load()
const program=await fetch('./training.json').then(r=>r.json()).catch(()=>{
  $('#list').textContent='Training unavailable. Reconnect and reload.'
})
if(!program) throw new Error('Training unavailable')
const {sessions,exercises}=program
let current=sessions.find(s=>s.id===state.session)||sessions[0]
function persist(){
  $('#notice').textContent=save(state)?'':'Storage unavailable. Progress may be lost on close.'
}
function progress(){
  let count=0, minutes=0
  for(const a of current.activities){
    const checked=state.done.includes(a.id)
    document.getElementById(a.id).checked=checked
    if(checked){minutes+=a.minutes;count++}
  }
  $('#progress').innerHTML=`${count} / ${current.activities.length} exercises ${minutes===30?'· Great work!':''}<span>${minutes} / 30 min</span>`
  $('progress').value=minutes
}
function rollover(){
  const today=day()
  if(today!==state.day){
    state.day=today
    state.done=[]
    persist()
    progress()
  }
}
function select(index){
  current=sessions[(index+sessions.length)%sessions.length]
  state.session=current.id
  persist()
  $('nav').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',sessions[i]===current))
  $('#hero h2').textContent=current.title
  $('#hero p').textContent=current.goal
  $('#list').replaceChildren()
  for(const a of current.activities){
    const skill=exercises[a.exerciseId]
    const row=document.createElement('div')
    row.className='row'
    row.innerHTML=`<label><input id="${a.id}" type="checkbox" aria-label="Complete ${skill.name}"></label><button>${skill.name}<span>${a.minutes} min</span></button>`
    row.querySelector('input').onchange=e=>{
      const checked=e.target.checked
      rollover()
      change(state,{eventType:checked?'activity.completed':'activity.uncompleted',trainingDay:state.day,
        programId:program.id,programVersion:program.version,sessionId:current.id,activityId:a.id,
        exerciseId:a.exerciseId,durationMinutes:a.minutes,timestamp:new Date().toISOString()})
      persist()
      progress()
    }
    row.querySelector('button').onclick=()=>{
      openPanel(skill.name,`<div lang="fi">${skill.fi}</div><div id="media"></div>
        <b>${a.minutes} min · ${skill.target}</b><p>${a.description||skill.description}</p>
        <ul>${skill.cues.map(c=>'<li>'+c+'</li>').join('')}</ul>
        <p><b>Before you start</b> · ${skill.readiness}</p><p><b>Avoid</b> · ${skill.mistake}</p>`)
      showMedia($('#media'),a.exerciseId,skill)
    }
    $('#list').append(row)
  }
  progress()
}
sessions.forEach((s,i)=>{
  const button=document.createElement('button')
  button.textContent=s.label
  button.onclick=()=>select(i)
  $('nav').append(button)
})
select(sessions.indexOf(current))
rollover()
for(const event of ['focus','pageshow','visibilitychange','click'])window.addEventListener(event,rollover,true)
setInterval(rollover,10000)
$('#prev').onclick=()=>select(sessions.indexOf(current)-1)
$('#next').onclick=()=>select(sessions.indexOf(current)+1)
let start
$('main').ontouchstart=e=>{
  const t=e.touches[0]
  start=e.touches.length===1&&t.clientX>28&&t.clientX<innerWidth-28?t:null
}
$('main').ontouchend=e=>{
  if(!start)return
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
  start=null
  if(Math.abs(dx)>Math.max(60,2*Math.abs(dy)))select(sessions.indexOf(current)+(dx<0?1:-1))
}

function openPanel(title,html){
  release()
  $('#heading').textContent=title
  body.innerHTML=html
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  $('#close').focus()
}
$('#close').onclick=()=>modal.close()
modal.onclose=()=>{release();body.replaceChildren()}
function reset(single){
  openPanel('Start fresh',`Clear all exercise checkmarks for ${single?current.label:"today's training"} and start again?
    <button id="cancel">Cancel</button><button class="primary" id="confirm">Start fresh</button>`)
  $('#cancel').onclick=()=>modal.close()
  $('#confirm').onclick=()=>{
    state.done=single?state.done.filter(id=>!current.activities.some(a=>a.id===id)):[]
    persist()
    progress()
    modal.close()
  }
}
$('#reset').onclick=()=>reset(false)
$('#settings').onclick=()=>{
  openPanel('Settings',`<div id="offline">${$('#status').textContent}</div>
    <button id="retry">Retry offline preparation</button>
    <button id="manage">Manage demonstrations</button>
    <button id="single">Reset ${current.label}</button>
    <details><summary>Install on iPhone</summary>Open in Safari → Share → Add to Home Screen. Enable Open as Web App if offered. Launch from the Home Screen and wait for offline preparation to finish.</details>
    <details><summary>About & credits · v${version}</summary>Alli on Ice · Original path illustrations, no third-party footage. Diagrams show direction only. Ask a qualified coach to check technique. iOS may reclaim local data. Keep originals in Files.</details>`)
  $('#retry').onclick=()=>prepare(true)
  $('#manage').onclick=()=>manage(current.activities[0].exerciseId)
  $('#single').onclick=()=>reset(true)
}
function manage(id,message=''){
  openPanel('Demonstrations',`<select aria-label="Exercise">${Object.entries(exercises).map(([key,s])=>`<option value="${key}">${s.name}</option>`).join('')}</select>
    <div id="media"></div><div role="alert" id="feedback"></div>
    <label for="file">Choose MP4 or GIF · up to 25 MB</label><input type="file" id="file" accept=".mp4,.gif,video/mp4,image/gif">
    <button hidden disabled id="save" class="primary">Save preview</button>
    <button id="restore">Remove personal clip & restore default</button>
    Stored only on this device. Keep a backup in Files.`)
  const select=$('select'), feedback=$('#feedback'), input=$('#file'), submit=$('#save')
  feedback.textContent=message
  select.value=id
  select.onchange=()=>{manage(select.value);$('select').focus()}
  showMedia($('#media'),id,exercises[id])
  async function store(blob){
    try{
      await demonstration(id,blob)
      if(select.isConnected)manage(id,blob?'Saved on this device.':'Default restored.')
    }catch{feedback.textContent='Cannot change local media. Check free space and storage permissions.'}
  }
  $('#restore').onclick=()=>store(null)
  input.onchange=async()=>{
    const file=input.files[0]
    submit.hidden=submit.disabled=true
    if(!file)return
    if(!file.size||file.size>25000000||!['video/mp4','image/gif'].includes(file.type)){
      feedback.textContent='Choose a non-empty MP4 or GIF up to 25 MB.'
      showMedia($('#media'),id,exercises[id])
      return
    }
    feedback.textContent=''
    submit.hidden=false
    submit.onclick=()=>store(file.slice(0,file.size,file.type))
    showMedia($('#media'),id,exercises[id],file)
  }
}
function status(text){
  $('#status').textContent=text
  if($('#offline'))$('#offline').textContent=text
}
async function prepare(retry=false){
  status('Preparing offline training…')
  try{
    const registration=await navigator.serviceWorker.register('./service-worker.js',{type:'module',updateViaCache:'none'})
    function update(){
      if(!registration.waiting||!navigator.serviceWorker.controller)return
      $('#update').hidden=false
      $('#update').onclick=()=>{
        navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
        registration.waiting.postMessage('activate')
      }
    }
    update()
    registration.onupdatefound=()=>{
      const worker=registration.installing
      worker.onstatechange=()=>{if(worker.state==='installed')update()}
    }
    await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(reject,30000))])
    const cache=await caches.open(cacheName)
    const estimate=await navigator.storage?.estimate?.().catch(()=>null)
    if(estimate && estimate.usage>=estimate.quota && estimate.quota) $('#notice').textContent='Storage is full. Keep a backup of private clips.'
    for(const path of files){
      if(!await cache.match(path)){
        if(!retry)throw Error()
        await cache.add(new Request(new URL(path,location.href),{cache:'reload'}))
        if(!await cache.match(path))throw Error()
      }
    }
    const clips=[...new Set(Object.values(exercises).map(s=>s.media).filter(Boolean))]
    let failures=0
    for(const [i,path] of clips.entries()){
      status(`Downloading demonstrations · ${i+1} of ${clips.length}`)
      try{
        if(!await cache.match(path)){
          const response=await fetch(path)
          if(response.status!==200)throw Error()
          await cache.put(path,response)
          if(!await cache.match(path))throw Error()
        }
      }catch{failures++}
    }
    if(failures) return status('Offline setup incomplete · Some clips unavailable. Retry in Settings.')
    status('Ready for offline training')
    navigator.storage?.persist?.().catch(()=>{})
  }catch{status('Offline setup incomplete · Retry in Settings')}
}
prepare()
