import { $, $$, i18n, icon, iconButton, join, notify, pack, pauseAll, reduce, two, ui } from './ui.js'
import { getCurrent, adjacent, showGallery, toggleSearch, stopPreview } from './gallery.js'
import { films, specials } from './films.js'
import { openFilm, copyFilm, mediaKeys, playbackState } from './player.js'
import { openLanguage, openPanel, panelType, closePanel, openSkill, copyText, skills } from './panels.js'

const home = $('#screening')
const inner = $('#inner')
const mast = $('.mast')
const readHash = () => location.hash.slice(1).toLowerCase()
const routes = new Set([...films, ...specials].map(f => f.key))
let page, route = '', returnHash, applyingRoute = false, restoringFilm = false, studio, book
const showHeader = () => {
  mast.classList.toggle('solid', window.scrollY > 30)
  const tools = page === 'home' && $('.tools')
  mast.classList.toggle('quick', !!tools && tools.getBoundingClientRect().bottom < 55)
}
const links = () => `<a href="#screening">${ui().screening}</a><a href="#studio">${ui().studio}</a>`
const library = () => `<a href="#playbook">${pack().nav.playbook}</a><a href="#pipeline">${pack().nav.pipeline}</a>
  <button data-skill="${route.startsWith('playbook') ? 'playbook' : route.startsWith('pipeline') ? 'pipeline' : 'styles'}">${pack().nav.skillVault}</button>`

function shell() {
  const t = ui()
  const info = i18n.LOCALE_MAP[pack().meta.code]
  const lang = `<button type="button" class="locale" aria-haspopup="dialog" aria-label="${t.language} · ${info.nativeName}">${icon('globe',17)}<bdi>${info.short}</bdi></button>`
  $('.skip').textContent = t.skip
  $('.quick-tools')?.remove()
  $('.primary').innerHTML = links()
  const active = $(`.primary a[href="#${page === 'home' ? 'screening' : 'studio'}"]`)
  active.setAttribute('aria-current', 'page')
  $('.utilities').innerHTML = lang + iconButton('menu', t.menu, 'id="menu" aria-haspopup="dialog"')
  $('#menu').onclick = () => openPanel('menu', t.menu, `<nav class="mobile-menu drawer">
    ${links()}${library()}<button class="locale">${icon('globe')} ${t.language} · ${info.nativeName}</button>
  </nav>`)
  const ft = pack().footer
  $('footer').innerHTML = `${$('.mast .wordmark').outerHTML}
    <nav>${links()}${library()}</nav>
    <div class="footer-tools">
      <details><summary>${ft.linksH4} ${icon('plus', 16)}</summary>
        <nav>${join(Object.entries(skills), ([key,path]) =>
          `<a href="${path}" download>${pack().modals.skillTabs[key].replace(/^\d+\s*·\s*/, '')} ${icon('download',15)}</a>`)}</nav>
      </details>
      <details><summary>${ft.shortcutsH4} ${icon('plus', 16)}</summary>
        <div class="shortcuts">${join(ft.shortcuts, (label,i) => `<kbd dir="ltr">${['← →','Space','M','C','/'][i]}</kbd><span>${label}</span>`)}</div>
      </details>
    </div>
    ${iconButton('up', t.top).replace('class="icon-btn"', 'class="icon-btn back-top"')}`
  $('.back-top').onclick = () => {
    window.scrollTo({ top: 0, behavior: reduce.matches ? 'instant' : 'smooth' })
    $('.wordmark').focus({ preventScroll: true })
  }
  document.title = `LDR Cinema Vault · ${page === 'home' ? t.screening : page === 'studio' ? t.studio : pack().nav[route.split('-')[0]]}`
  showHeader()
}

function setAddress(hash, replace = false) {
  if (readHash() === hash) return
  if (!replace) history.replaceState({ ...history.state, top: scrollY }, '')
  history[replace ? 'replaceState' : 'pushState']({}, '', '#' + hash)
}
function play(key, inspect = false, direct = false, template = false) {
  returnHash = direct ? 'catalog' : readHash() || 'screening'
  if (!direct) {
    const originRoom = page === 'studio' ? studio?.roomState() : undefined
    history.replaceState({ ...history.state, top: scrollY, room: originRoom }, '')
    history.pushState({
      film: true, from: returnHash, originRoom, originTop: scrollY, triggerKey: key, inspect,
    }, '', '#' + key)
  }
  const resume = direct ? history.state?.resume : undefined
  openFilm(key, { inspect: inspect || !!resume, autoplay: !direct, template, resume })
}
window.addEventListener('vault:close-film', () => {
  if (applyingRoute) return
  if (history.state?.film) {
    restoringFilm = true
    history.back()
  }
  else {
    setAddress(returnHash || 'catalog', true)
    if (returnHash === 'catalog') $('#catalog').scrollIntoView()
  }
})

async function navigate(hash, { restore, refresh = false, room = history.state?.room, entering = false } = {}) {
  applyingRoute = true
  const wasFilm = panelType() === 'cinema'
  closePanel({ restore: !refresh })
  applyingRoute = false
  stopPreview()
  pauseAll()
  const key = hash.replace(/^reel-(\d)$/, 'reel-0$1')
  if (routes.has(key)) {
    const state = history.state || {}
    const origin = state.from || 'catalog'
    if (!page || route !== origin || (state.resume && state.originRoom)) {
      await navigate(origin, { restore: state.originTop ?? restore, refresh, room: state.originRoom })
      if (readHash().replace(/^reel-(\d)$/, 'reel-0$1') !== key) return
      const original = state.triggerKey || key
      const selector = state.inspect ? `[data-inspect="${original}"]` : `a[href="#${original}"]`
      const section = page === 'home' ? home : inner
      const target = $(selector, section) || $(`a[href="#${original}"]`, section)
      target?.focus({ preventScroll: true })
    }
    play(key, false, true)
    return
  }
  const sameOrigin = route === (hash || 'screening')
  const returning = (wasFilm || restoringFilm) && sameOrigin && !refresh
  restoringFilm = false
  if (returning && !entering) return
  const next = /^(playbook|pipeline)(-|$)/.test(hash) ? 'book'
    : /^(studio|room)(-|$)/.test(hash) ? 'studio' : 'home'
  const moving = next !== page
  if (page === 'studio' && (moving || refresh)) studio?.leave()
  if (moving || refresh) inner.replaceChildren()
  route = hash || 'screening'
  page = next
  document.body.dataset.page = next
  home.hidden = next !== 'home'
  inner.hidden = !home.hidden
  if (moving || refresh) shell()
  if (next === 'home' && (moving || !$('#galleryGrid') || refresh)) showGallery()
  showHeader()
  if (next === 'book') {
    book ||= await import('./books.js')
    if (route !== hash) return
    book.showBook(inner, hash)
  }
  if (next === 'studio') {
    studio ||= await import('./studio/studio.js')
    if (route !== hash) return
    studio.showStudio(inner, hash, room)
  }
  if (Number.isFinite(restore)) {
    window.scrollTo({ top: restore, behavior: 'instant' })
    return
  }
  const destination = document.getElementById(hash)
  if (hash === 'catalog' || hash.startsWith('playbook-s') || hash.startsWith('pipeline-')) {
    destination?.scrollIntoView({ behavior: !moving && !reduce.matches ? 'smooth' : 'instant' })
    destination?.focus({ preventScroll: true })
  } else {
    window.scrollTo({ top: 0, behavior: 'instant' })
    if ((moving || entering) && !refresh) $('#main').focus({ preventScroll: true })
  }
}
function routeTo(hash) {
  if (routes.has(hash)) return play(hash)
  setAddress(hash)
  return navigate(hash)
}
function onClick(e) {
  const el = e.target.closest('a,button')
  if (!el || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const { skill, copyFilm: key, inspect, lines, copy } = el.dataset
  if (key) return copyFilm(key, el)
  if (copy) return copyText(copy, pack().toasts.copiedCamera, el)
  if (inspect) {
    el.focus({ preventScroll:true })
    return play(inspect,true,false,el.hasAttribute('data-template'))
  }
  if (skill) return openSkill(skill, lines?.split('-').map(Number))
  if (el.classList.contains('locale')) return openLanguage()
  const href = el.getAttribute('href')
  if (!href?.startsWith('#')) return
  e.preventDefault()
  if (href === '#main') return $('#main').focus()
  if (el.dataset.visit) {
    // This is a new stop, even if it points back to the same department.
    // The previous entry retains its source room, prompt selection and playhead.
    history.replaceState({ ...history.state, resume: playbackState(), top: scrollY }, '')
    history.pushState({ room: { fromFilm: el.dataset.visit } }, '', href)
    return navigate(href.slice(1), { entering: true })
  }
  if (routes.has(href.slice(1))) el.focus({ preventScroll:true })
  routeTo(href.slice(1))
}
function onKey(e) {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || $('#manual-copy').open) return
  if (panelType() === 'cinema') {
    if (mediaKeys(e)) e.preventDefault()
    return
  }
  if (panelType()) return
  if (page === 'studio') return studio?.keyDown(e)
  if (page !== 'home') return
  const key = e.key.toLowerCase()
  if (e.target.matches('input,select,textarea,[contenteditable]')) {
    if (e.target.id === 'searchInput' && key === 'escape') {
      e.preventDefault()
      toggleSearch(false)
    }
    return
  }
  const current = getCurrent()
  if (key === '/') toggleSearch(true)
  else if (key === 'm') mediaKeys(e)
  else if (key === 'c' && current) copyFilm(current)
  else if ((key === 'arrowleft' || key === 'arrowright') && current) {
    const delta = (key === 'arrowleft' ? -1 : 1) * (pack().meta.dir === 'rtl' ? -1 : 1)
    play(adjacent(current, delta))
  } else if (key === ' ' && !e.target.closest('button,a,summary')) play(current || 'showreel')
  else return
  e.preventDefault()
}

try {
  await i18n.ready
  history.scrollRestoration = 'manual'
  document.addEventListener('click', onClick)
  document.addEventListener('keydown', onKey)
  window.addEventListener('scroll', showHeader, { passive: true })
  window.addEventListener('resize', showHeader, { passive: true })
  window.addEventListener('hashchange', () => navigate(readHash(), { restore: history.state?.top }))
  i18n.onChange(() => {
    $('#catalog').replaceChildren()
    navigate(readHash(), { restore: scrollY, refresh: true })
  })
  await navigate(readHash(), { restore: history.state?.top })
} catch (error) {
  console.error(error)
  notify(i18n.getPack()?.theatre.problem || 'LDR Cinema Vault · Reload')
}
