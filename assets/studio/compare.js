import { $, $$, html, icon, join, notify, pack, ui, unload } from '../ui.js'
import { openPanel, panel } from '../panels.js'

// Both cameras share the same opening frame. Only this muted pair may play together.
export function compareLenses() {
  const t = ui(), s = pack().screening
  const listeners = new AbortController()
  openPanel('compare',t.pair.join(' / '),`<div class="duet" data-duet>
    <div class="duet-clips">${join(t.pair,(name,i)=>`<figure>
      <video src="media/demos/camera/camera-0${i+1}.mp4" preload="metadata" playsinline muted
        disablepictureinpicture poster="assets/stills/dolly.webp" aria-label="${html(name)}"></video>
      <figcaption>${name}</figcaption>
    </figure>`)}</div>
    <div class="duet-controls" dir="ltr">
      <button class="icon-btn" id="duet-toggle"></button>
      <input type="range" min="0" max="144" step="1" value="0" aria-label="${html(t.seek)}">
      <output class="number"></output>
      <button class="text-btn" id="duet-mark">2.4 s</button>
    </div>
    <p>${t.parallax}</p>
  </div>`,dispose)
  const films=$$('video',panel)
  const [lead,follow]=films
  const track=$('.duet-controls input')
  const label=$('.duet-controls output')
  const toggle=$('#duet-toggle')
  let playing=false, ended=false, frame, generation=0
  function refresh() {
    const count = ended ? 144 : Math.round(lead.currentTime*24)
    track.value=count
    label.textContent=`${(count/24).toFixed(2)} / 6 s`
    track.setAttribute('aria-valuetext',label.textContent)
    toggle.setAttribute('aria-label',playing?s.pause:s.play)
    toggle.innerHTML=icon(playing?'pause':'play')
  }
  function sync() {
    if (!playing) return
    // Let the editing timeline control both views, including after a stall.
    const drift=follow.currentTime-lead.currentTime
    if (Math.abs(drift)>.08 && !follow.seeking) follow.currentTime=lead.currentTime
    follow.playbackRate=Math.abs(drift)>1/48 ? 1-Math.sign(drift)*.12 : 1
    track.value=Math.round(lead.currentTime*24)
    label.textContent=`${lead.currentTime.toFixed(2)} / 6 s`
    frame=requestAnimationFrame(sync)
  }
  function stop() {
    generation++
    playing=false
    cancelAnimationFrame(frame)
    films.forEach(video=>video.pause())
    ended=lead.ended || lead.currentTime>=5.99
    if (!ended && Math.abs(follow.currentTime-lead.currentTime)>.01) follow.currentTime=lead.currentTime
    follow.playbackRate=1
    refresh()
  }
  function seek(time) {
    if (playing) stop()
    ended=time>=6
    for(const video of films) video.currentTime=time
    refresh()
  }
  async function start() {
    if (playing) return stop()
    if (ended) seek(0)
    playing=true
    const run=++generation
    try {
      await Promise.all(films.map(video=>video.play()))
      if (run!==generation) return
      refresh()
      sync()
    } catch {
      if (run!==generation) return
      stop()
      notify(t.problem)
    }
  }
  function dispose() {
    listeners.abort()
    stop()
    films.forEach(unload)
  }
  for(const video of films) {
    video.addEventListener('pause',()=>{ if (playing && !video.ended && video.paused) stop() },{signal:listeners.signal})
    video.onclick=start
  }
  lead.onended=stop
  toggle.onclick=start
  track.oninput=()=>seek(track.valueAsNumber/24)
  $('#duet-mark').onclick=()=>seek(58/24)
  panel.addEventListener('keydown',e=>{
    if(e.key===' ' && !e.target.closest('button')) { e.preventDefault(); start() }
  },{signal:listeners.signal})
  refresh()
  start()
}
