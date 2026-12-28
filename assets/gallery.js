import { $, $$, html, icon, iconButton, join, pack, reduce, time, two, ui, unload } from './ui.js'
import { categories, films, genres, localFilm } from './films.js'

import { folded, keywords, matchesFilm, matchesRoom, query } from './find.js'

let category = 'all', genre = 'any', archive = 'all', search = '', view = 'gallery'
let records = [], activeKey, preview, hoverTimer
const hoverOK = matchMedia('(hover: hover) and (pointer: fine)')
const archiveKeys = ['all', 'base', 'adv', '2d', '3d']
const copyAction = f => `<button type="button" class="text-btn copy-link" data-copy-film="${f.key}"
    aria-label="${html(ui().copy + ' · ' + f.title)}">${icon('copy', 16)}${ui().copy}</button>`

function filmCard(f, index) {
  const { screening: s } = pack()
  const t = ui()
  const label = html(f.title)
  const thumb = f.thumb || f.poster
  const sizes = '(max-width: 650px) 92vw, (max-width: 1010px) 44vw, 31vw'
  const caption = f.source || t.categories[categories.indexOf(f.type)]
  return `<article class="film" data-film="${f.key}" data-type="${f.type}">
    <a class="play-link" href="#${f.key}" aria-label="${html(s.play + ' · ' + f.title)}">
      <span class="frame">
        <picture>
          ${f.thumb ? `<source type="image/webp" srcset="${f.poster}" media="(min-resolution:1.25dppx), (min-width: 1800px)">` : ''}
          <img src="${thumb}" sizes="${sizes}" alt="" width="1280" height="720" draggable="false" loading="lazy" decoding="async">
        </picture>
        ${f.silent ? `<span class="silent-note">${icon('mute',14)}${t.silent}</span>` : ''}
        <span class="play-hint">${icon('play', 15)}<span class="number">${time(Math.round(f.seconds))}</span></span>
      </span>
      <span class="caption">
        <span class="index number">${f.number}</span>
        <span class="film-title">${label}</span>
      </span>
    </a>
    <div class="film-actions">
      <button type="button" class="text-btn inspect" data-inspect="${f.key}" aria-label="${html(t.viewPrompt + ' · ' + f.title)}">${s.btnInspect}${icon('corner', 14)}</button>
      <span class="origin">${html(caption)}</span>
      ${copyAction(f)}
    </div>
  </article>`
}

function availableTypes() {
  return categories.filter(key => key === 'all' || films.some(f => f.type === key))
}
function chooseCategory(type) {
  category = type
  genre = 'any'
  archive = 'all'
  $('#genres').value = genre
  $('#archive').value = archive
  $('#category').value = category
  $('#quick-category').value = category
  $$('.types button').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.category === category))
  renderResults()
}
function renderResults() {
  stopPreview()
  const q = query(search.trim())
  const results = records.filter(f =>
    (category === 'all' || category === f.type)
    && (genre === 'any' || genre === f.category)
    && (archive === 'all' || f.cats?.includes(archive))
    && matchesFilm(f,q))
  const t=ui()
  const rooms=$('#matching-rooms')
  const hits=q.term ? t.rooms.flatMap((name,i)=>matchesRoom(name,t.devices[i],q)
    ? [`<a class="text-btn" href="#room-${two(i+1)}">${html(name)} ${icon('corner',15)}</a>`] : []) : []
  rooms.hidden=!hits.length
  rooms.innerHTML=hits.length ? `<span>${t.studio}</span>${hits.join('')}` : ''
  const filtered = genre !== 'any' || archive !== 'all'
  const filters = $('#catalog-filters')
  $('#filter').hidden = !['all', 'style'].includes(category)
  if ($('#filter').hidden) filters.hidden = true
  else if (category === 'style' || filtered) filters.hidden = false
  $('#filter').setAttribute('aria-expanded', String(!filters.hidden))
  // Alternate trios and pairs. If six or four remain, make two equal rows.
  let group = 3
  for (let cursor = 0; cursor < results.length;) {
    const left = results.length - cursor
    const width = left === 4 || left === 2 ? 2 : left === 6 || left < 4 ? 3 : group
    for (const film of results.slice(cursor, cursor + width)) film.el.classList.toggle('feature', width === 2)
    cursor += width
    group = width === 2 ? 3 : 2
  }
  $('#galleryGrid').replaceChildren(...results.map(f => f.el))
  $('#film-count').textContent = results.length
  $('#empty').hidden = results.length !== 0 || hits.length > 0
  if (!results.some(f => f.key === activeKey)) activeKey = results[0]?.key
}

export function showGallery() {
  const { screening: s } = pack()
  const t = ui()
  const types = availableTypes()
  const typeNames = types.map(key => t.categories[categories.indexOf(key)])
  $('.poster-copy').innerHTML = `<h1 id="title">${t.title}</h1>
    <p>${t.subtitle}</p>
    <div class="poster-actions">
      <a class="showreel-link" href="#showreel">
        <span class="play-ring">${icon('play', 24)}</span>
        <span>${t.showreel}</span><span class="duration number">01:53</span>
      </a>
      <a class="browse" href="#catalog">${t.browse}${icon('down', 17)}</a>
    </div>`
  $('#catalog').setAttribute('aria-label', t.browse)
  $('#catalog').innerHTML = `<div class="tools">
      <div class="types" role="group" aria-label="${html(t.filters)}">
        ${join(types, (key, i) => `<button type="button" data-category="${key}" aria-pressed="${category === key}">${typeNames[i]}</button>`)}
      </div>
      <label class="mobile-types"><select id="category" aria-label="${html(t.selection)}">
        ${join(types, (key, i) => `<option value="${key}" ${category === key ? 'selected' : ''}>${typeNames[i]}</option>`)}
      </select>${icon('down', 16)}</label>
      <div class="tool-buttons">
        <span id="film-count" class="number" role="status" aria-live="polite"></span>
        ${iconButton('filter', t.filters, 'id="filter" aria-controls="catalog-filters" aria-expanded="false"')}
        ${iconButton('search', t.search + '  /', `id="search" aria-controls="catalog-search" aria-expanded="${!!search}"`)}
        <span class="hairline"></span>
        ${iconButton('grid', s.viewGallery, `data-view="gallery" aria-pressed="${view === 'gallery'}"`)}
        ${iconButton('list', s.viewLedger, `data-view="ledger" aria-pressed="${view === 'ledger'}"`)}
      </div>
    </div>
    <div id="catalog-filters" hidden>
      <select id="genres" aria-label="${html(t.style)}">
        ${join(genres, (key, i) => `<option value="${key}" ${key === genre ? 'selected' : ''}>${t.genres[i]}</option>`)}
      </select>
      <select id="archive" aria-label="${html(t.filters)}">
        ${join(archiveKeys, (key, i) => `<option value="${key}" ${key === archive ? 'selected' : ''}>${[t.categories[0], s.filterBase, s.filterAdv, s.filter2d, s.filter3d][i]}</option>`)}
      </select>
    </div>
    <div id="catalog-search" ${search ? '' : 'hidden'}>
      ${icon('search')}
      <input type="search" id="searchInput" aria-label="${html(t.search)}" autocomplete="off"
        placeholder="${html(s.searchPlaceholder)}" value="${html(search)}">
      ${iconButton('close', pack().modals.close, 'id="close-search"')}
    </div>
    <div id="matching-rooms" hidden></div>
    <div id="empty" hidden><h2>${t.empty}</h2><button type="button" class="text-btn" id="clear">${t.clear}${icon('arrow')}</button></div>
    <div id="galleryGrid" data-mode="${view}"></div>
    <section class="trailer-feature">
      <a href="#trailer" class="trailer-still"><img src="media/fivestars/stills/still_act1.jpg" loading="lazy" width="1280" height="720" alt="${html(t.tray)}">
        <span class="play-ring">${icon('play', 22)}</span>
      </a>
      <div><h2>${t.caseTitle}</h2><p>${pack().pipeline.caseSynopsis}</p>
        <div class="row"><a class="text-btn" href="#trailer">${icon('play', 17)}${t.tray} <span class="number">01:13</span></a>
        <a class="text-btn" href="#pipeline">${pack().nav.pipeline}${icon('arrow', 18)}</a></div>
      </div>
    </section>`
  $('.quick-tools')?.remove()
  const quick = document.createElement('div')
  quick.className = 'quick-tools'
  quick.innerHTML = `<label class="mobile-types">${$('#category').outerHTML.replace('id="category"', 'id="quick-category"')}${icon('down', 15)}</label>
    ${iconButton('search', t.search, 'id="quick-search"')}`
  $('.primary').before(quick)
  $('#quick-search').onclick = () => toggleSearch(true)
  $('#quick-category').onchange = e => {
    chooseCategory(e.target.value)
    $('#catalog').scrollIntoView({ behavior: 'instant' })
    $('#catalog').focus({ preventScroll: true })
  }
  const template = document.createElement('template')
  records = films.map(({ key }, index) => {
    const film = localFilm(key, pack())
    const search = [keywords(film), folded(t.categories[categories.indexOf(film.type)]),
      folded(t.genres[genres.indexOf(film.category)] || ''), film.silent ? folded(t.silent) : ''].join('|')
    template.innerHTML = filmCard(film, index)
    const el = template.content.firstElementChild
    el.addEventListener('pointerenter', e => hover(e, film, el))
    el.addEventListener('pointerleave', stopPreview)
    return { ...film, el, search }
  })
  $('#catalog').onclick = onTools
  $('#searchInput').oninput = event => { search = event.target.value; renderResults() }
  $('#category').onchange = e => chooseCategory(e.target.value)
  $('#genres').onchange = e => { genre = e.target.value; renderResults() }
  $('#archive').onchange = e => { archive = e.target.value; renderResults() }
  renderResults()
}
function onTools(event) {
  const button = event.target.closest('button')
  if (!button) return
  if (button.dataset.category) chooseCategory(button.dataset.category)
  if (button.id === 'search') toggleSearch($('#catalog-search').hidden)
  if (button.id === 'filter') {
    const filters = $('#catalog-filters')
    filters.hidden = !filters.hidden
    button.setAttribute('aria-expanded', String(!filters.hidden))
  }
  if (button.id === 'close-search') toggleSearch(false)
  if (button.id === 'clear') {
    search = $('#searchInput').value = ''
    chooseCategory('all')
    toggleSearch(false)
    $('#catalog-filters').hidden = true
    $('#filter').setAttribute('aria-expanded', 'false')
  }
  if (button.dataset.view) {
    stopPreview()
    view = button.dataset.view
    $('#galleryGrid').dataset.mode = view
    $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view))
  }
}
export const getCurrent = () => document.activeElement.closest?.('[data-film]')?.dataset.film || activeKey
export function chooseFilm(key) {
  if (films.some(f => f.key === key)) activeKey = key
}
export function adjacent(key, delta) {
  const visible = records.filter(r => r.el.isConnected && !$('#screening').hidden)
  const eligible = visible.some(f => f.key === key) ? visible : films
  const index = eligible.findIndex(f => f.key === key)
  return eligible[(index + delta + eligible.length) % eligible.length]?.key
}
export function toggleSearch(open) {
  $('#catalog-search').hidden = !open
  $('#search').setAttribute('aria-expanded', String(open))
  if (open) {
    $('#searchInput').focus({ preventScroll: true })
    $('#catalog').scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth' })
  } else {
    search = $('#searchInput').value = ''
    renderResults()
    $('#search').focus({ preventScroll: true })
  }
}

// A single expendable preview, created only after intentional pointer dwell.
function hover(event, film, el) {
  stopPreview()
  if (event.pointerType !== 'mouse' || !hoverOK.matches || reduce.matches || navigator.connection?.saveData) return
  hoverTimer = setTimeout(() => {
    if (document.hidden || $('dialog[open]') || !el.matches(':hover') || $$('video, audio').some(m => !m.paused)) return
    const video = preview = document.createElement('video')
    video.playsInline = true
    video.muted = true
    video.src = film.video + (film.start ? `#t=${film.start},${film.end}` : '')
    video.onplaying = () => video.classList.add('playing')
    video.onended = stopPreview
    $('.frame', el).append(video)
    video.play().catch(() => { if (video === preview) stopPreview() })
  }, 550)
}
export function stopPreview() {
  clearTimeout(hoverTimer)
  if (!preview) return
  const old = preview
  preview = null
  old.onended = old.onplaying = null
  old.remove()
  unload(old)
}
document.addEventListener('visibilitychange', stopPreview)
window.addEventListener('scroll', stopPreview, { passive: true })
