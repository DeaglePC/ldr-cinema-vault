import { $, $$, html, icon, iconButton, join, pack, two, ui } from '../ui.js'
import { openPanel, panelType } from '../panels.js'
import { createDemo, defaults } from './workbench.js'
import { cuePoints } from './cue-points.js'
import { films, roomForFilm } from '../films.js'

const references = [
  ['playbook',31,55], ['styles',88,95], ['playbook',58,66], ['pipeline',50,53],
  ['styles',75,79], ['styles',78,84], ['playbook',72,81], ['pipeline',55,73],
  ['pipeline',58,63], ['playbook',97,105], ['playbook',102,105], ['playbook',97,106],
  ['playbook',68,76], ['playbook',78,83], ['playbook',63,64], ['pipeline',97,103],
]
export const roomLink = index => '#room-' + two(index + 1)
const wingLink = index => index === 0 ? '#studio' : '#studio-' + (index + 1)
const cue = (index, label) => `<a href="${roomLink(index)}" aria-label="${html(label)}">${label}</a>`
let stage, section, station, floor, bench, session = 0, failed, active
let values = [...defaults]
function enter(index) { location.hash = roomLink(index) }

function directory() {
  const t = ui()
  openPanel('directory', t.directory, `<div class="directory drawer">
    ${join(t.wings,(wing,level) => `<div>
      <a class="zone-link" href="${wingLink(level)}">${wing} ${icon('arrow',17)}</a>
      ${join(t.rooms.slice(level*4,level*4+4),(name,i)=> {
        const n=level*4+i
        return `<a class="directory-entry" href="${roomLink(n)}" ${active===n?'aria-current="page"':''}>
          <span class="number">${two(n+1)}</span> ${name}</a>`
      })}
    </div>`)}
  </div>`)
}

function fallback() {
  if (!section) return
  failed = true
  stage?.dispose()
  stage = null
  section.classList.add('flat')
  const src = active<0 ? 'wing-'+two(floor+1) : 'room-'+two(active+1)
  $('.stage-photo').src = `assets/studio/stills/${src}.webp`
  $('.stage-photo').alt = active<0 ? ui().wings[floor] : ui().rooms[active]
}

function wire(section) {
  const { nav } = pack(), t=ui()
  section.innerHTML = `<div class="tour">
    <div class="stage" dir="ltr">
      <canvas aria-hidden="true"></canvas>
      <img class="stage-photo" alt="">
      <div class="stage-labels" dir="${pack().meta.dir}"></div>
    </div>
    <div class="studio-nav"></div>
    <div class="studio-tools">
      <button class="text-btn" id="room-index">${icon('list',18)} ${t.directory}</button>
      <div class="rotate-tools">
        ${iconButton('prev', t.pan + ' −', 'data-turn="-1"')}
        ${iconButton('rotate',t.resetView,'data-turn="0"')}
        ${iconButton('next',t.pan + ' +','data-turn="1"')}
      </div>
      <span class="hint">${t.rotate}</span>
    </div>
    <aside class="workbench"></aside>
  </div>
  <nav class="library-links">
    <a class="text-btn" href="#playbook">${nav.playbook}${icon('corner',16)}</a>
    <a class="text-btn" href="#pipeline">${nav.pipeline}${icon('corner',16)}</a>
    <button class="text-btn" data-skill="styles">${nav.skillVault}${icon('book',16)}</button>
  </nav>`
  $('#room-index').onclick=directory
  $$('[data-turn]').forEach(b => b.onclick = () => stage?.rotate(Number(b.dataset.turn)))
}

function position() {
  if (failed) return fallback()
  if (!stage) return
  stage.setView(floor,active < 0 ? -1 : active%4,values.slice(floor*4,floor*4+4))
}
async function load(id) {
  if (!window.WebGL2RenderingContext || navigator.connection?.saveData) return fallback()
  try {
    const { createStage } = await import('./scene.js')
    if (id !== session) return
    stage = createStage($('.stage'),enter,()=>bench?.trigger(),fallback)
    position()
  } catch (error) {
    if (id === session) {
      console.warn(error)
      fallback()
    }
  }
}
function overview(t) {
  $('.studio-nav').innerHTML=`<h1 class="sr-only">${t.scene}</h1>
    <nav class="wings">${join(t.wings,(wing,i)=>`<a href="${wingLink(i)}" ${floor===i?'aria-current="page"':''}>${wing}</a>`)}</nav>`
  $('.stage-labels').innerHTML=join(t.rooms.slice(floor*4,floor*4+4),(name,i) =>
    `<a class="marker" data-marker="${i}" href="${roomLink(floor*4+i)}">
      <span class="number">${two(floor*4+i+1)}</span><span>${name}</span>${icon('corner',14)}</a>`)
  $('.workbench').innerHTML=`<p class="minor">${t.no3d}</p>
    <div class="compact-rooms">${join(t.rooms.slice(floor*4,floor*4+4),(name,i)=>
      `<a href="${roomLink(floor*4+i)}"><span class="number">${two(floor*4+i+1)}</span>${name} ${icon('corner',16)}</a>`)}</div>`
}
function room(t,index) {
  const [source, first, last] = references[index]
  const [method,result,check] = t['method'+index]
  const title=t.rooms[index]
  $('.studio-nav').innerHTML=`<nav class="in-room">
    <a href="${wingLink(floor)}">${icon('prev',18)} ${t.overview}</a>
    <a class="room-step" href="${roomLink((index+15)%16)}" aria-label="${t.stepBack}" title="${t.stepBack}">${icon('prev',18)}</a>
    <span class="number">${two(index+1)} / 16</span>
    <a class="room-step" href="${roomLink((index+1)%16)}" aria-label="${t.stepNext}" title="${t.stepNext}">${icon('next',18)}</a>
  </nav>`
  const benchEl = $('.workbench')
  benchEl.innerHTML = `<div class="lesson" tabindex="-1">
    <div class="room-heading"><span>${t.wings[floor]}</span><h1>${title}</h1></div>
    <p class="minor static-hint">${t.no3d}</p>
    <section class="demo" aria-label="${html(t.devices[index])}"></section>
    <div class="method">
      <h2>${t.method}</h2>
      <p>${html(method)}</p>
      <dl><dt>${t.result}</dt><dd>${html(result)}</dd><dt>${t.check}</dt><dd>${html(check)}</dd></dl>
    </div>
    <button class="text-btn source-doc" data-skill="${source}" data-lines="${first}-${last}">
      ${icon('book',17)} ${t.source} <bdi>L${first}–${last}</bdi>${icon('corner',15)}</button>
  </div>`
  $('.stage-labels').innerHTML = `<button class="hotspot" aria-label="${html(t.devices[index])}">
    <span>${icon('plus',16)}</span><b dir="auto">${t.devices[index]}</b></button>`
  $('.hotspot').onclick = () => bench?.trigger()
  let ready = false
  bench = createDemo($('.demo'),index,values[index],value => {
    values[index]=value
    if (ready) stage?.update(value)
  })
  ready = true
}

export function roomState() {
  if (!section || active < 0) return
  const panel = $('.workbench', section)
  return {
    value: values[active],
    open: !!$('.strokes[open]', panel),
    study: $('.strokes [aria-current]', panel)?.hash,
    scroll: panel.scrollTop,
  }
}

function restoreLesson(hash, visit) {
  const film = films.find(f => f.key === visit?.fromFilm && roomForFilm(f) === hash)
  if (visit?.value !== undefined) values[active] = visit.value
  if (film?.type === 'style') values[active] = film.index
  if (film && active === 13) {
    const mode = cuePoints.findIndex(c => c.id === film.key)
    if (mode >= 0) values[active] = { mode, frame: cuePoints[mode].direction * cuePoints[mode].defaultFrames }
  }
  if (film?.type === 'shot') values[active] = [25,0,4,1,2,24][film.index]
  if (film?.type === 'camera' && active === 5) values[active] = 1

  room(ui(), active)
  const panel = $('.workbench', section)
  const list = $('.strokes',panel)
  if (list) {
    const clip = film ? '#' + film.key : visit?.study
    const link = $$('a',list).find(a => a.hash === clip)
    if (link) link.setAttribute('aria-current','true')
    list.open = film ? !!link : !!visit?.open
  }
  panel.scrollTop = visit?.scroll || 0
}

export function showStudio(parent, hash, visit) {
  const t=ui()
  const id=Number(hash.match(/^room-(\d{1,2})$/)?.[1])
  active = id>=1 && id<=16 ? id-1 : -1
  floor = active>=0 ? Math.floor(active/4) : Number(hash.match(/^studio-([1-4])$/)?.[1] || 1)-1
  const fresh = !section || !section.isConnected
  if (fresh) {
    session++
    section = document.createElement('section')
    section.className = 'studio'
    parent.replaceChildren(section)
    wire(section)
  }
  bench?.dispose()
  bench = null
  section.classList.toggle('inside',active>=0)
  if (active<0) overview(t)
  else restoreLesson(hash, visit)
  document.title = (active < 0 ? t.studio : t.rooms[active]) + ' · LDR Cinema Vault'
  if (fresh) load(session)
  else position()
}
export function keyDown(e) {
  if (panelType() || e.target.matches('input,textarea,select,audio,video')) return
  if (e.key === 'Escape' && active>=0) location.hash=wingLink(floor)
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const delta = (e.key === 'ArrowLeft' ? -1 : 1) * (document.dir === 'rtl' ? -1 : 1)
    if (active>=0) enter((active+delta+16)%16)
    else location.hash=wingLink((floor+delta+4)%4)
  } else return
  e.preventDefault()
}
export function leave() {
  session++
  bench?.dispose()
  bench = null
  stage?.dispose()
  stage = null
  failed = false
  section = null
}
