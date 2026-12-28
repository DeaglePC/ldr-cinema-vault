import { $, icon, ui } from '../ui.js'
import { transport } from './transport.js'
import { cuePoints } from './cue-points.js'
import { splicePlan } from './splice-plan.js'

export function spliceLab(host) {
  const t=ui()
  host.innerHTML=`<div class="splice-preview">
    <video muted preload="none" playsinline disablepictureinpicture></video>
    <div class="row"><button class="text-btn" type="button"></button><span dir="ltr" class="number"></span></div>
  </div>`
  const video=$('video',host), button=$('button',host), timer=$('.number',host)
  let mode,frame,replay
  function progress(seconds) {
    timer.textContent=seconds?('F'+String(Math.min(cuePoints[mode].frameCount-1,Math.floor(seconds*24))).padStart(3,'0')):''
  }
  function status(state) {
    const active=state==='playing'||state==='loading'
    button.setAttribute('aria-busy',String(state==='loading'))
    button.innerHTML=icon(active?'stop':'play',15)+(active?t.stop:state==='failed'?t.retry:t.audition)
    video.hidden=!active
  }
  const clock=transport(progress,status,video)
  function play() {
    const plan=splicePlan(cuePoints[mode],frame)
    clock.play([0,1],plan.from,plan.end,0,plan)
  }
  function set(next,position) {
    if (mode!==next) {
      replay=false
      clock.stop()
      mode=next
      video.setAttribute('aria-label',t.edits[next])
    } else if (clock.active) {
      replay=true
      clock.stop()
    }
    frame=position
  }
  button.onclick=()=>{ if (clock.active) clock.stop(); else play() }
  return { set, dispose:clock.dispose, commit(){ if (replay) { replay=false;play() } } }
}
