import {demonstration} from './storage.js'
let url,revision=0
export function release(){
  revision++
  document.querySelector('video')?.pause()
  if(url) URL.revokeObjectURL(url)
  url=null
}
const diagrams={
 lemons:['Backward • open and close together','M141 25C98 50 98 70 141 95C98 120 98 140 141 165','M159 25C202 50 202 70 159 95C202 120 202 140 159 165'],
 circle:['Circle path only • repeat the other way','M150 25a70 70 0 1 1 -1 0'],
 forward:['Forward • hold a straight glide','M150 162V25'],
 back:['Backward • hold a straight glide','M150 25V162'],
 curve:['Glide along a shallow arc','M64 144Q150 20 236 144'],
 turn:['Facing direction • half turn','M93 100a57 57 0 1 1 114 0'],
 hop:['Side view • small rise and soft return','M45 124Q150 56 255 124']
}
export function illustration(skill){
  const diagram=diagrams[skill.illustration]
  if(!diagram)return '<figure><img alt="" src="./skate.svg"><figcaption>No demonstration yet · Follow the cues below</figcaption></figure>'
  const [caption,...paths]=diagram
  return `<figure><svg viewBox="0 0 300 190" role="img" aria-label="${caption}">
  <defs><marker id="arrow" orient="auto" markerWidth="5" markerHeight="5" refX="4" refY="2.5"><path d="M0 0L5 2.5 0 5Z" fill="#087f98"/></marker></defs>
  ${paths.map(d=>`<path d="${d}" stroke="#087f98" stroke-width="3" fill="none" stroke-dasharray="6 4" marker-end="url(#arrow)"/><circle r="8" fill="#153b66"><animateMotion dur="4s" repeatCount="indefinite" path="${d}"/></circle>`).join('')}</svg>
  <figcaption>Illustration · ${caption}</figcaption></figure>`
}
export async function showMedia(container,id,skill,file){
  release()
  const token=revision
  container.innerHTML=''
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let blob=file,warning=''
  try{
    if(!blob)blob=await demonstration(id)
  }catch{warning='Private storage unavailable. Showing default.'}
  const personal=!!blob
  if(!blob && skill.media){
    try{
      const response=await fetch(skill.media)
      if(response.status!==200)throw Error()
      blob=await response.blob()
    }catch{warning='Clip unavailable. Retry in Settings.'}
  }
  if(token!==revision)return
  function control(label,action){
    const button=document.createElement('button')
    button.textContent=label
    button.onclick=()=>action(button)
    container.append(button)
    return button
  }
  if(!blob){
    container.innerHTML=illustration(skill)
    const svg=container.querySelector('svg')
    if(svg){
      if(reduced)svg.pauseAnimations()
      control(reduced?'Play illustration':'Pause illustration',b=>{
        if(svg.animationsPaused())svg.unpauseAnimations()
        else svg.pauseAnimations()
        b.textContent=svg.animationsPaused()?'Play illustration':'Pause illustration'
      })
    }
    container.append(warning)
    return
  }
  const gif=blob.type==='image/gif'
  const player=document.createElement(gif?'img':'video')
  const box=document.createElement('figure')
  box.append(player,file?'Preview':personal?'Personal demonstration':'Demonstration')
  container.append(box)
  const save=()=>document.querySelector('#save')
  player.onerror=()=>{
    if(token!==revision)return
    if(save())save().disabled=true
    container.textContent='Cannot play this file. Try H.264 MP4 or GIF.'
  }
  if(gif){
    player.alt=skill.name
    player.onload=()=>{if(token===revision && save())save().disabled=false}
    player.hidden=reduced
    control(reduced?'Show GIF':'Stop GIF',b=>{
      player.hidden=!player.hidden
      b.textContent=player.hidden?'Show GIF':'Stop GIF'
    })
  }else{
    player.muted=player.controls=player.loop=player.playsInline=true
    player.preload='auto'
    player.onloadeddata=()=>{if(token===revision && player.videoWidth && save())save().disabled=false}
    control('Slow motion · 0.5×',b=>{
      player.playbackRate=player.playbackRate===1?.5:1
      b.textContent=player.playbackRate===1?'Slow motion · 0.5×':'Normal speed · 1×'
    })
  }
  player.src=url=URL.createObjectURL(blob)
  if(!gif&&!reduced)player.play().catch(()=>{})
}
