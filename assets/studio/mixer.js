import { $, $$, html, icon, join, pack, ui } from '../ui.js'
import { transport } from './transport.js'
import { waveforms } from './waveforms.js'

const tracks=['shore','footsteps','voice','projector']
const roles=[
  { start:.385,end:2.38,en:"There's only one person out there." },
  { start:2.72,end:4.35,en:'Then we have an audience.' },
]

function waveform(index,from=0,end=10) {
  const bars=waveforms[index].slice(Math.floor(from*24),Math.ceil(end*24))
  return `<svg class="peaks" aria-hidden="true" viewBox="0 0 ${bars.length} 100" preserveAspectRatio="none">
    <path d="${join(bars,(height,i)=>`M${i+.5} ${(100-height)/2}v${Math.max(2,height)}`)}" stroke="currentColor" stroke-width=".76"/>
    </svg>`
}

function controls() {
  return `<div class="sound-controls"><button class="text-btn" data-listen></button>
    <span class="number" dir="ltr" data-timer></span></div>`
}
function connect(host, trigger,start=0,end=10) {
  const t=ui(), listen=$('[data-listen]',host), elapsed=$('[data-timer]',host)
  const slider=$('.sound-track',host)
  let low=start,high=end, moment=0
  function paint(s) {
    moment=s
    const readout=Math.max(0,s-low)
    elapsed.textContent=readout.toFixed(1)+' / '+(high-low).toFixed(1)+' s'
    slider.style.setProperty('--head',((100*readout)/(high-low)).toFixed(2)+'%')
  }
  function state(next) {
    const ready=next==='ready'||next==='failed'
    listen.innerHTML=`${icon(ready?'play':'stop',16)} <span>${ready?t.listen:t.stop}</span>`
    listen.setAttribute('aria-busy',String(next==='loading'))
    slider.classList.toggle('sounding',!ready)
  }
  state('ready')
  paint(0)
  listen.onclick=trigger
  const audio=transport(paint,state,$('.monitor-video',host),tracks.map(name=>'assets/sound/'+name+'.mp3'))
  return {audio,trigger,dispose:audio.dispose,position:()=>moment,
    excerpt(a,b) { low=a;high=b;paint(a) } }
}

export function voiceBooth(host,initial,update) {
  const t=ui()
  let selected=initial
  host.innerHTML=`<div class="demo-options">${join(t.cast,name=>`<button>${html(name)}</button>`)}</div>
    <div class="line"></div>
    <div class="sound-track"><div class="meter" dir="ltr"></div>${controls()}</div>
    <p class="minor">VoxCPM2-4bit MLX · 48 kHz · 1×</p>`
  const buttons=$$('.demo-options button',host)
  const desk=connect(host,()=>{
    const r=roles[selected]
    if (desk.audio.active) desk.audio.stop()
    else desk.audio.play([2],r.start,r.end)
  })
  function choose(index) {
    const r=roles[index]
    desk.audio.stop()
    selected=index
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)))
    $('.meter',host).innerHTML=waveform(2,r.start,r.end)
    $('.line',host).innerHTML=`<p lang="en" dir="ltr">“${r.en}”</p>${pack().meta.code==='en'?'':`<p>${html(t.take[index])}</p>`}`
    desk.excerpt(r.start,r.end)
    update(index)
  }
  buttons.forEach((button,index)=>button.onclick=()=>{choose(index);desk.trigger()})
  choose(initial)
  return desk
}
export function mixDesk(host,foley,initial,update) {
  const t=ui()
  const volume=tracks.map(()=>1), enabled=tracks.map(()=>true)
  let solo=-1, shift=foley?initial:0
  const row=(name,i)=>`<div class="stem">
    <button type="button" class="track-on" aria-pressed="true">${icon('sound',15)}<span>${html(name)}</span></button>
    <label class="stem-fader" dir="ltr">
      <span class="meter">${waveform(i)}</span>
      <input type="range" min="0" step="1" max="100" value="100" aria-label="${html(t.volume+' · '+name)}">
    </label>
    <button type="button" class="isolate" aria-label="${html(t.solo+' · '+name)}" aria-pressed="false">${t.solo}</button>
  </div>`
  host.innerHTML=`<div class="sound-track">
    ${!foley ? `<video class="monitor-video" muted playsinline disablepictureinpicture preload="none"
      aria-label="${html(t.monitor)}" poster="media/demos/camera/camera-09.webp"></video>` : ''}
    ${controls()}
    ${join(t.layers,row)}
    <p class="cue minor">${t.layers[3]} · <bdi>4.7 s</bdi></p>
    ${foley ? `<label class="slider" for="room-slider"><span>${t.layers[1]} · ±1 ${t.frames}</span>
       <output></output><input type="range" id="room-slider" aria-label="${html(t.layers[1])} · ±1 ${t.frames}" min="-4" max="4" step="1" value="${shift}" dir="ltr"></label>` : ''}
  </div>`
  if (!foley) {
    const screen=$('.monitor-video',host)
    const button=document.createElement('button')
    button.className='text-btn monitor-toggle'
    button.innerHTML=icon('fit',15)+t.monitor
    button.setAttribute('aria-pressed','false')
    button.onclick=()=>button.setAttribute('aria-pressed',String(screen.classList.toggle('large')))
    $('.sound-controls',host).append(button)
  }
  const channels=$$('.stem',host)
  const play=(at=solo===3?4.43:0)=>desk.audio.play([0,1,2,3],at,10,shift)
  const desk=connect(host,()=>desk.audio.active ? desk.audio.stop() : play())
  function refresh() {
    const levels=volume.map((v,i)=>enabled[i] && (solo<0 || solo===i)?v:0)
    channels.forEach((el,i)=>{
      const on=$('.track-on',el)
      on.setAttribute('aria-pressed',String(enabled[i]))
      on.innerHTML=icon(enabled[i]?'sound':'mute',15)+`<span>${html(t.layers[i])}</span>`
      $('.isolate',el).setAttribute('aria-pressed',String(i===solo))
      $('.stem-fader input',el).setAttribute('aria-valuetext',Math.round(volume[i]*100)+'%')
      el.classList.toggle('dim',levels[i]===0)
    })
    desk.audio.setLevels(levels)
    if (foley) {
      $('output',host).textContent=(shift>0?'+':'')+shift+' '+t.frames+(Math.abs(shift)<=1?' ✓':' ×')
      $('.slider input',host).setAttribute('aria-valuetext',$('output',host).textContent)
      update(shift)
    } else update(levels)
  }
  channels.forEach((el,i)=>{
    $('.track-on',el).onclick=()=>{
      enabled[i]=!enabled[i]
      if (!enabled[i] && i===solo) solo=-1
      refresh()
    }
    $('.isolate',el).onclick=()=>{
      solo=i===solo?-1:i
      if (solo>=0) enabled[solo]=true
      refresh()
      // Cue past silent lead-ins or an already finished part when listening solo.
      const at=desk.position()
      if (desk.audio.active && ((solo===3 && at<4.43) || ([1,2].includes(solo) && at>4.2))) play()
    }
    $('.stem-fader input',el).oninput=e=>{ volume[i]=e.target.valueAsNumber/100;refresh() }
  })
  if (foley) $('.slider input',host).oninput=e=>{
    shift=e.target.valueAsNumber
    refresh()
    if (desk.audio.active) play()
  }
  refresh()
  return desk
}
