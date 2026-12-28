import { $, $$, html, icon, join, two, ui } from '../ui.js'

import { spliceLab } from './splice.js'
import { cuePoints } from './cue-points.js'

const mark=n=>'F'+String(n).padStart(3,'0')
const seconds=n=>(n/24).toFixed(2)+' s'
const code=n=>`00:00:${two(Math.floor(n/24))}:${two(n%24)}`
const range=(name)=>`<label class="slider" for="room-slider"><span>${html(name)}</span><output dir="ltr"></output>
  <input type="range" id="room-slider" aria-label="${html(name)}" step="1" dir="ltr"></label>`
const choices=names=>`<div class="demo-options">${join(names,label=>`<button>${html(label)}</button>`)}</div>`
const media=(id,title)=>`<a href="#${id}" class="text-btn">${icon('play',15)}${html(title)}</a>`
const monitor=()=>`<div class="grading-preview"><img src="media/demos/camera/camera-09.webp" alt="">
  <div class="guides"></div><span class="overlay" dir="auto"></span></div>`

function tracks(frame,offset,total,pause) {
  const t=ui()
  return `<div class="splice" dir="ltr">${join([t.picture,t.audio],(name,i)=>{
    const gap=pause && i===1
    const cursor=gap?102+offset:frame+(i?offset:0)
    return `<span dir="auto">${html(name)}</span>
      <div class="lane${gap?' pause-gap':''}" style="--cut:${100*cursor/total}%;--gap-start:${100*102/total}%"></div>
      <bdi class="number">${gap?'F102–':''}${mark(cursor)}</bdi>`
  })}</div>`
}

export function timeline(host,index,initial,update) {
  const t=ui()
  const options=[
    { labels:t.drama, title:t.rhythm, bounds:[[48,120,75],[18,48,32],[120,240,168]] },
    { labels:['J · '+t.edits[0],'L · '+t.edits[1],t.edits[2]], title:t.offset, bounds:cuePoints.map(p=>p.direction<0
      ? [-p.maxFrames,-p.minFrames,-p.defaultFrames]
      : [p.minFrames,p.maxFrames,p.defaultFrames]) },
  ][index-12]
  let mode=initial.mode
  const split=index===13
  host.innerHTML=`${choices(options.labels)}<div class="example"></div>${range(options.title)}${split?'<div class="splice-lab"></div>':''}<div class="connection"></div>`
  const buttons=$$('button',host), input=$('input',host)
  const lab=split ? spliceLab($('.splice-lab',host)) : null
  function paint() {
    const frame=input.valueAsNumber
    lab?.set(mode,frame)
    update({mode,frame})
    const label=(frame>0 && split && mode!==2 ? '+':'')+frame+' '+t.frames+' · '+seconds(frame)
    $('output',host).textContent=label
    input.setAttribute('aria-valuetext',label)
    if (split) {
      const cue=cuePoints[mode]
      $('.example',host).innerHTML=tracks(cue.cutFrame,frame,cue.frameCount,mode===2)
    } else {
      $('.example',host).innerHTML=`<div class="edl" dir="ltr">
        <span>24 fps</span><bdi>00:00:00:00 → ${code(frame)}</bdi>
        <div style="--width:${frame/2.4}%"></div></div>`
    }
  }
  function select(next,preset) {
    mode=next
    const [min,max,defaultFrame]=options.bounds[mode]
    const label=split && mode===2 ? t.performance : options.title
    $('.slider span',host).textContent=label
    input.setAttribute('aria-label',label)
    input.min=min
    input.max=max
    input.value=preset??defaultFrame
    buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===mode)))
    const clip=split?[1,2,6][mode]:5
    $('.connection',host).innerHTML=`${split && mode>0 ? `<p class="minor">${mode===1?t.actual:t.draftTiming}</p>` : ''}
      ${media('cut-0'+clip,(split?t.fixed+' · ':'')+t.cutTitles[clip-1])}`
    paint()
  }
  buttons.forEach((btn,i)=>btn.onclick=()=>select(i))
  input.oninput=paint
  input.onchange=()=>lab?.commit()
  select(mode,initial.frame)
  return {trigger:()=>select((mode+1)%3), dispose:lab?.dispose}
}

export function grading(host,initial,update) {
  const t=ui()
  host.innerHTML=`${monitor()}${range(t.hold)}
    <div class="duration-bar" dir="ltr"></div>
    <p class="minor" dir="ltr">BT.709 · 24 fps</p>
    ${media('shot-04',t.shots[3])}`
  const input=$('input',host)
  Object.assign(input,{min:24,max:36,value:initial})
  function paint(){
    const frames=input.valueAsNumber
    const label=frames+' '+t.frames+' · '+seconds(frames)
    input.setAttribute('aria-valuetext',label)
    $('output',host).textContent=label
    $('.overlay',host).textContent=t.stageClip
    $('.guides',host).style.transform=`translateX(${(frames-30)*.45}%)`
    $('.duration-bar',host).style.setProperty('--width',frames/36*100+'%')
    update(frames)
  }
  input.oninput=paint
  paint()
  return ()=>{ input.value=input.valueAsNumber>=36?24:input.valueAsNumber+3;paint() }
}

export function review(host,initial,update){
  const t=ui()
  let current=initial.mode
  host.innerHTML=`<p class="minor">${t.simulation}</p>
    ${choices(t.deliveries)}${monitor()}<p class="minor choice-check"></p>
    ${range(t.sync)}<p role="status" class="minor sync-status"></p>
    ${media('camera-09',t.finishedMix)}`
  const buttons=$$('button',host), input=$('input',host)
  Object.assign(input,{min:-3,max:3,value:initial.drift})
  function check() {
    const drift=input.valueAsNumber
    const label=(drift>0?'+':'')+drift+' '+t.frames
    input.setAttribute('aria-valuetext',label)
    $('output',host).textContent=label
    $('.sync-status',host).textContent=Math.abs(drift)<=1?'✓ '+t.syncOK:'× '+t.syncBad
    $('.grading-preview',host).classList.toggle('unsynced',Math.abs(drift)>1)
    update({mode:current,drift})
  }
  function switchTo(i){
    current=i
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    $('.grading-preview',host).dataset.delivery=i
    $('.overlay',host).innerHTML=i===1?'<span lang="zh">那我们就有观众了。</span><br><span lang="en">Then we have an audience.</span>':
      i===2?icon('sound',18):i===3?html(t.deliveries[3]):''
    $('.choice-check',host).textContent=t.release[i]
    check()
  }
  buttons.forEach((button,i)=>button.onclick=()=>switchTo(i))
  input.oninput=check
  switchTo(initial.mode)
  return ()=>switchTo((current+1)%4)
}
