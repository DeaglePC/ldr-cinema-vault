import { $, $$, displayPrompt, html, icon, iconButton, join, notify, pack, time, ui, unload } from './ui.js'
import { adjacent, chooseFilm } from './gallery.js'
import { localFilm, roomForFilm } from './films.js'
import { panel, body, openPanel, panelType, readSkill, copyText } from './panels.js'

let selected, video, wide = false, muted = false
let togglePlay, loadedTemplate, listener, callback, activePrompt

// The studio and the viewer use the exact same unmodified two-slot source.
export async function styleTemplate(index) {
  if (!loadedTemplate) {
    const doc = await readSkill('styles')
    const prompts = Array.from(doc.matchAll(/^- \*\*EN\*\*：`([^`]+)`/gm), match => match[1])
    if (prompts.length !== pack().styles.length || !prompts.every(p=>p.includes('{SUBJECT}') && p.includes('{LIGHTING_AND_CAMERA}'))) {
      throw Error('Incomplete style templates')
    }
    loadedTemplate = prompts
  }
  return loadedTemplate[index]
}
function selectPrompt(raw) {
  activePrompt = raw
  for (const button of $$('#copy-version, #copy-playing')) button.disabled = !raw
}
export const currentFilm = () => selected
export const copyFilm = (key, button) => {
  const f = localFilm(key, pack())
  if (!f) return
  const text = selected?.key === key ? activePrompt : f.lesson || f.promptEn
  if (text) return copyText(text, ui().copied, button)
}

function label(el, description, glyph) {
  el.setAttribute('aria-label', description)
  el.title = description
  el.innerHTML = icon(glyph)
}
function dispose() {
  listener?.abort()
  if (callback) video.cancelVideoFrameCallback?.(callback)
  callback = null
  video?.replaceChildren()
  unload(video)
}
function shut() {
  dispose()
  video = selected = activePrompt = undefined
  window.dispatchEvent(new Event('vault:close-film'))
}

export function playbackState() {
  const details = $('#details')
  return {
    at: video.currentTime,
    prompt: Number($('[data-prompt][aria-pressed="true"]', details)?.dataset.prompt || 0),
    scroll: panel.scrollTop,
    detailsScroll: details.scrollTop,
    notes: !!$('.production-notes[open]', details),
  }
}

export function openFilm(key, { inspect = false, autoplay = true, template = false, resume } = {}) {
  const t = ui()
  const f = localFilm(key, pack())
  if (!f) return
  const { screening: s, modals: m } = pack()
  const hasPrompt = !!f.promptEn
  const changing = panelType() === 'cinema'
  if (!changing) {
    openPanel('cinema', f.title, `<div class="cinema">
      <div class="screen">
        <button class="video-frame" id="video-frame" aria-label="${s.play}">
          <video playsinline preload="none" disablepictureinpicture></video>
          <span class="center-play">${icon('play', 36)}</span>
        </button>
        <div class="transport" dir="ltr">
          ${iconButton('play', s.play, 'id="play" aria-keyshortcuts="Space"')}
          ${iconButton('sound', s.soundOff, 'id="mute" aria-keyshortcuts="M"')}
          <span class="number" id="elapsed">00:00</span>
          <input type="range" min="0" max="1" step=".01" value="0" aria-label="${html(t.seek)}" id="progress">
          <span id="runtime" class="number">00:00</span>
          <button id="ratio" title="${html(t.ratio)}" aria-label="${html(t.ratio)}"></button>
          ${iconButton('full', t.fullscreen, 'id="fullscreen"')}
        </div>
      </div>
      <aside id="details" hidden></aside>
    </div>
    <div class="film-bar"></div>`, shut)
    video = $('video', panel)
    $('#play').onclick = $('#video-frame').onclick = () => togglePlay()
    $('#mute').onclick = () => { video.muted = muted = !video.muted }
    $('#ratio').onclick = () => { wide = !wide; syncRatio() }
    const screen = $('.screen')
    const full = $('#fullscreen')
    full.hidden = !screen.requestFullscreen && !video.webkitEnterFullscreen
    full.onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else if (screen.requestFullscreen) await screen.requestFullscreen()
        else video.webkitEnterFullscreen()
      } catch { notify(t.problem) }
    }
    screen.onfullscreenchange = () => label(full,
      document.fullscreenElement ? t.exitFullscreen : t.fullscreen,
      document.fullscreenElement ? 'fit' : 'full')
    syncRatio()
  } else dispose()

  selected = f
  chooseFilm(key)
  listener = new AbortController()
  const watch = (name, fn) => video.addEventListener(name, fn, { signal: listener.signal })
  const inner = $('.cinema')
  const details = $('#details')
  $('#mute').disabled = !!f.silent
  const number = f.number ? `<span class="number">${f.number}</span>` : ''
  $('#panel-title').innerHTML = number + html(f.title) + (f.silent ? ` <small class="minor"> · ${t.silent}</small>` : '')
  const bar = $('.film-bar')
  const prior = document.activeElement?.id
  bar.innerHTML = hasPrompt ? `<div class="step">
    <button id="previous" class="text-btn" aria-label="${html(s.prev)}">${icon('prev', 18)}<span>${s.prev}</span></button>
    <button id="following" class="text-btn" aria-label="${html(s.next)}"><span>${s.next}</span>${icon('next', 18)}</button></div>
    <button class="text-btn" aria-controls="details" id="inspect">${icon('book', 18)}${t.viewPrompt}</button>
    <button class="text-btn" id="copy-playing" aria-keyshortcuts="C">${icon('copy', 16)}${t.copy}</button>`
    : `<span class="minor">${html(f.note)}</span>`
  const panelToggle = $('#inspect')
  function toggleDetails(expanded) {
    inner.classList.toggle('with-details', expanded)
    details.hidden = !expanded
    panelToggle?.setAttribute('aria-expanded', String(expanded))
    if (expanded) showDetails(f, resume?.prompt ?? (template ? 2 : 0), resume)
    resume = undefined
    template = false
    if (!expanded) {
      details.replaceChildren()
      selectPrompt(f.lesson || f.promptEn)
    }
  }
  // Keep the absolute source time for trailer excerpts.
  const resumeAt = resume?.at
  toggleDetails(inspect && hasPrompt)
  if (hasPrompt) {
    $('.step').hidden = adjacent(key, 1) === key
    $('#previous').onclick = () => changeFilm(-1)
    $('#following').onclick = () => changeFilm(1)
    $('#copy-playing').onclick = e => copyFilm(f.key, e.currentTarget)
    let screenScroll = 0
    panelToggle.onclick = () => {
      const show = details.hidden
      if (show) screenScroll = panel.scrollTop
      toggleDetails(show)
      if (!show) {
        panel.scrollTop = screenScroll
        panelToggle.focus({ preventScroll: true })
        return
      }
      // Only an explicit request from the player moves focus. A tab change,
      // a direct detail link or returning from the studio keeps its position.
      const head = $('.panel-head', panel).getBoundingClientRect()
      const firstLine = $('p', details).getBoundingClientRect().top
      const short = matchMedia('(orientation: landscape) and (max-height: 530px)').matches
      if (short || firstLine + 22 > panel.getBoundingClientRect().bottom) {
        panel.scrollTop += details.getBoundingClientRect().top - head.bottom
      }
      $('#copy-version').focus({ preventScroll: true })
    }
  }
  if (changing) {
    if (prior && document.getElementById(prior)) document.getElementById(prior).focus({ preventScroll: true })
    else $('#play').focus({ preventScroll: true })
  } else $('#play').focus({ preventScroll: true })
  body.scrollTop = 0
  panel.scrollTop = 0

  const seek = $('#progress'), elapsed = $('#elapsed'), start = f.start || 0
  const end = f.end ?? Infinity
  const frame = $('#video-frame')
  const runtime = $('#runtime')
  let finished = false, positioned = !start, pendingTime = resumeAt > start ? resumeAt : null
  const preview = key === 'previz'
  const duration = () => f.end ? f.seconds : (video.duration || f.seconds)
  const progress = () => {
    const length = duration()
    const at = finished ? length : Math.min(length, Math.max(0, video.currentTime - start))
    seek.max = length
    seek.value = at
    seek.style.setProperty('--played', (at / length * 100) + '%')
    const now = time(finished || at >= length - .1 ? Math.round(length) : Math.floor(at))
    elapsed.textContent = now
    if (preview) {
      const frame=Math.min(239,Math.floor(at*24+.0001))
      const buttons=$$('[data-board]',bar)
      buttons.forEach((button,i)=>{
        const active = frame >= +button.dataset.board && (i===buttons.length-1 || frame < +buttons[i+1].dataset.board)
        button.setAttribute('aria-pressed',String(active))
      })
    }
    runtime.textContent = time(Math.round(length))
    seek.setAttribute('aria-valuetext', now + ' / ' + runtime.textContent)
  }
  const sound = () => label($('#mute'), f.silent ? t.silent : video.muted ? s.soundOn : s.soundOff, f.silent || video.muted ? 'mute' : 'sound')
  const update = () => {
    const action = video.paused ? s.play : s.pause
    frame.setAttribute('aria-label', action)
    frame.classList.toggle('paused', video.paused)
    label($('#play'), action, video.paused ? 'play' : 'pause')
  }
  function endClip() {
    if (finished) return
    finished = true
    video.pause()
    if (f.end) video.currentTime = end - 1 / 24
    progress()
  }
  function checkFrame(_, metadata) {
    callback = null
    if (!finished && !video.paused && positioned) {
      if (metadata.mediaTime >= end - 1 / 24) endClip()
      else callback = video.requestVideoFrameCallback(checkFrame)
    }
  }
  const startVideo = () => {
    if (finished || video.ended) {
      video.currentTime = start
      finished = false
    }
    video.play().catch(error => {
      if (listener.signal.aborted || !video || error.name === 'AbortError') return
      update()
    })
  }
  togglePlay = () => { if (video.paused) startVideo(); else video.pause() }
  watch('play', update)
  watch('pause', update)
  watch('playing', () => {
    if (f.end && !callback && video.requestVideoFrameCallback) callback = video.requestVideoFrameCallback(checkFrame)
  })
  watch('volumechange', sound)
  watch('loadedmetadata', () => {
    if (pendingTime != null) {
      video.currentTime = pendingTime
      pendingTime = null
    } else if (!positioned) video.currentTime = start
    positioned = true
    progress()
  })
  watch('ended', endClip)
  watch('timeupdate', () => {
    if (!finished && positioned && video.currentTime >= end) endClip()
    else progress()
  })
  watch('error', () => { if (video.error) notify(t.problem) })
  seek.oninput = () => {
    if (!video.readyState) return
    finished = false
    video.currentTime = Math.min(start + Number(seek.value), end - 1 / 24)
    progress()
  }
  if (preview) {
    const final=localFilm('camera-09',pack())
    const sources=[f,final]
    let mode=0
    bar.innerHTML=`<div class="board-study">
      <div class="versions">${join([t.animatic,t.finalShot],(label,i)=>`<button class="text-btn" data-version="${i}" aria-pressed="${i===0}">${label}</button>`)}
        <span class="minor">${t.reconstructed}</span></div>
      <div class="board-points" dir="ltr">${join([0,11,53,67,101,117,168],n=>`<button data-board="${n}" class="number">F${String(n).padStart(3,'0')}</button>`)}</div>
    </div>`
    // A single decoder owns audio even during a rapid A/B switch. Either source
    // has identical 24 fps timing and the same ten-second dialogue and effects.
    const choices=$$('[data-version]',bar)
    choices.forEach((button,i)=>button.onclick=()=>{
      if (i===mode) return
      mode=i
      choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
      const playing=!video.paused
      pendingTime=Math.min(pendingTime ?? video.currentTime,239/24)
      video.pause()
      video.src=sources[i].video
      video.removeAttribute('poster')
      video.preload='auto'
      video.load()
      video.currentTime=pendingTime
      if (playing) startVideo()
    })
    $$('[data-board]',bar).forEach(button=>button.onclick=()=>{
      finished=false
      video.pause()
      const target=Number(button.dataset.board)/24+.0002
      if (!video.readyState) pendingTime=target
      video.currentTime=target
      progress()
    })
  }
  video.muted = muted
  video.loop = false
  video.poster = f.poster
  video.preload = !autoplay || inspect ? 'metadata' : 'none'
  video.src = f.video
  if (key === 'camera-09') {
    // The approved animatic and finished shot use exactly the same dialogue timings.
    for (const lang of ['en','zh']) {
      const track=document.createElement('track')
      track.kind='captions'
      track.srclang=lang
      track.label=lang==='en'?'English':'简体中文'
      track.src='media/demos/previz/previz.'+lang+'.vtt'
      track.default=lang===(pack().meta.code.startsWith('zh')?'zh':'en')
      video.append(track)
    }
  }
  sound()
  progress()
  update()
  if (autoplay && !inspect) startVideo()
}

function syncRatio() {
  $('#video-frame').classList.toggle('scope', wide)
  $('#ratio').textContent = wide ? '2.39:1' : '16:9'
  $('#ratio').setAttribute('aria-pressed', String(wide))
  $('#ratio').setAttribute('aria-label', ui().ratio + ' · ' + $('#ratio').textContent)
}

function showDetails(f, initial = 0, resume) {
  const t = ui()
  const { screening: s } = pack()
  const box = $('#details')
  const target = roomForFilm(f)
  const tabs = f.type === 'style' ? [t.example, t.original, t.template] : [f.type === 'shot' ? t.example : t.studyPrompt]
  box.innerHTML = `
    <div class="details-head">
      <h3>${t.details}</h3>
      <button class="text-btn" id="copy-version" aria-label="${html(pack().modals.copyEnBtn)}"
        title="${html(pack().modals.copyEnBtn)}">${icon('copy', 18)}<span class="copy-caption">${pack().modals.copyEnBtn}</span></button>
      ${iconButton('close', pack().modals.close, 'id="hide-info"')}
    </div>
    ${f.source ? `<p class="minor">${html(f.source)}</p>` : ''}
    <p>${html(f.story || f.note)}</p>
    ${f.cutFrames ? `<p class="minor">${t.picture} <bdi dir="ltr">${f.cutFrames.map(n=>'F'+String(n).padStart(3,'0')).join(' / ')}</bdi>
      ${f.audioCutFrame ? ` · ${t.audio} <bdi dir="ltr">F${String(f.audioCutFrame).padStart(3,'0')}</bdi>` : ''}</p>` : ''}
    <div class="prompt-types">${join(tabs, (label, i) => `<button data-prompt="${i}">${label}</button>`)}</div>
    <p class="minor" id="prompt-credit">${t.lesson}</p>
    <div class="prompt" lang="en" dir="ltr"></div>
    <button class="text-btn" id="retry-prompt" hidden>${t.retry}</button>
    ${f.type === 'style' ? `<details class="production-notes"><summary>${s.visualDnaLabel} · ${s.pipelineLabel} ${icon('plus', 16)}</summary>
      <p>${html(f.dna)}</p><p>${html(f.route)}</p>
      <p>${t.reference} · <bdi>${html(f.ref)} / ${html(f.studio)}</bdi></p>
      <p class="minor">${s.specEngineK} · ${s.specEngineV}<br>${s.specContK} · ${s.specContV}<br>${s.specSoundK} · ${s.specSoundV}</p>
      </details>` : ''}
    <a href="#${target}" class="visit-room text-btn" data-visit="${f.key}">
      ${t.studio} · ${t.rooms[Number(target.slice(5)) - 1]} ${icon('corner',16)}
    </a>`
  $('#hide-info').onclick = () => $('#inspect').click()
  const text = $('.prompt', box), copy = $('#copy-version', box)
  const prompts = $$('[data-prompt]', box)
  let current
  async function pick(i) {
    current = i
    prompts.forEach((btn, index) => btn.setAttribute('aria-pressed', String(index === i)))
    selectPrompt(null)
    $('#retry-prompt').hidden = true
    $('#prompt-credit').hidden = i !== 0 || !['shot','style'].includes(f.type)
    let raw = i ? f.promptEn : f.lesson || f.promptEn
    if (i === 2) {
      text.textContent = pack().modals.loadingSkill
      try {
        raw = await styleTemplate(f.index)
        if (current !== i || !text.isConnected) return
        if (!raw) throw Error('Missing style')
      } catch {
        if (current !== i || !text.isConnected) return
        text.textContent = t.problem
        const retry = $('#retry-prompt')
        retry.hidden = false
        retry.onclick = () => pick(i)
        return
      }
    }
    text.innerHTML = displayPrompt(raw)
    selectPrompt(raw)
    copy.onclick = () => copyFilm(f.key, copy)
  }
  prompts.forEach((button, i) => { button.onclick = () => pick(i) })
  box.scrollTop = 0
  pick(initial).then(() => {
    if (!resume || !box.isConnected || current !== initial || selected !== f) return
    if (resume.notes) $('.production-notes',box).open = true
    panel.scrollTop = resume.scroll
    box.scrollTop = resume.detailsScroll
    $('.visit-room',box).focus({ preventScroll: true })
  })
}

function changeFilm(delta) {
  const key = adjacent(selected.key, delta)
  if (!key || key === selected.key) return
  history.replaceState({ ...history.state, resume: undefined }, '', '#' + key)
  const inspect = !$('#details').hidden
  const playing = !video.paused
  openFilm(key, { inspect, autoplay: !inspect })
  if (inspect && playing) togglePlay()
}
export function mediaKeys(event) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return false
  const key = event.key.toLowerCase()
  if (key === 'm') {
    if (selected?.silent) { notify(ui().silent); return true }
    muted = !muted
    if (video) video.muted = muted
    else notify(muted ? pack().screening.soundOff : pack().screening.soundOn)
    return true
  }
  if (!video) return false
  if (event.target.type === 'range' && key !== ' ') return false
  if (key === ' ' && ['play','video-frame','progress',''].includes(event.target.id)) togglePlay()
  else if (key === 'c' && selected.promptEn) copyFilm(selected.key)
  else if (key.startsWith('arrow') && selected.type && (key === 'arrowleft' || key === 'arrowright')) {
    changeFilm((key === 'arrowleft' ? -1 : 1) * (pack().meta.dir === 'rtl' ? -1 : 1))
  } else return false
  return true
}
