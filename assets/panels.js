import { $, $$, html, i18n, icon, iconButton, join, normalize, notify, pack, pauseAll, ui } from './ui.js'
import { stopPreview } from './gallery.js'

export const panel = $('#panel')
export const body = $('.panel-inner', panel)
let trigger, cleanup, scrollY

// Native Tab navigation must leave room for the title, including translated
// titles that wrap to a second line after rotation.
const titleSize = new ResizeObserver(([entry]) => {
  panel.style.scrollPaddingBlockStart = (entry.target.offsetHeight + 8) + 'px'
})
export const panelType = () => panel.open ? panel.dataset.mode : null
export function closePanel({ restore = true } = {}) {
  if (!panel.open) return
  cleanup?.()
  cleanup = undefined
  titleSize.disconnect()
  panel.close()
  panel.dataset.mode = ''
  body.replaceChildren()
  document.body.append($('#toast'))
  document.documentElement.classList.remove('locked')
  if (restore) {
    if (trigger?.isConnected) trigger.focus({ preventScroll: true })
    window.scrollTo({ top: scrollY, behavior: 'instant' })
  }
}
export function openPanel(mode, title, content, onClose) {
  stopPreview()
  pauseAll()
  if (!panel.open) {
    scrollY = window.scrollY
    trigger = document.activeElement
    document.documentElement.classList.add('locked')
  } else cleanup?.()
  cleanup = onClose
  panel.dataset.mode = mode
  body.innerHTML = `<header class="panel-head"><h2 id="panel-title">${html(title)}</h2>
    ${iconButton('close', pack().modals.close, 'id="close-panel"')}</header>${content}`
  titleSize.disconnect()
  titleSize.observe($('.panel-head', body))
  if (!panel.open) panel.showModal()
  $('#close-panel').focus({ preventScroll: true })
  panel.scrollTop = 0
  document.dispatchEvent(new Event('vault:dialog'))
}
panel.addEventListener('click', event => {
  if (event.target === panel || event.target.closest('#close-panel')) closePanel()
})
panel.addEventListener('cancel', e => { e.preventDefault(); closePanel() })

export async function copyText(text, success = ui().copied, button) {
  if (!text) return
  const manual = $('#manual-copy')
  let copied = false
  try {
    await navigator.clipboard.writeText(text)
    copied = true
  } catch {
    // A textarea inside the active modal remains selectable even if the background is inert.
    const field = document.createElement('textarea')
    const prev = document.activeElement
    field.value = text
    field.className = 'sr-only'
    field.readOnly = true
    ;(panel.open ? panel : document.body).append(field)
    field.focus({ preventScroll: true })
    field.select()
    try { copied = document.execCommand('copy') } catch {}
    field.remove()
    prev?.focus({ preventScroll: true })
  }
  if (!copied) {
    pauseAll()
    manual.innerHTML = `<form method="dialog"><h2 id="manual-title">${ui().manual}</h2>
      <textarea dir="ltr" readonly aria-labelledby="manual-title"></textarea>
      <button type="submit" class="text-btn">${pack().modals.close}${icon('close')}</button></form>`
    const field = $('textarea', manual)
    field.value = text
    manual.showModal()
    field.focus()
    field.select()
    return
  }
  notify(success)
  const stamp = button?.querySelector('.i-copy')
  if (stamp) {
    const check = document.createElement('span')
    check.innerHTML = icon('check', 16)
    stamp.replaceWith(check)
    setTimeout(() => check.replaceWith(stamp), 1700)
  }
}

export function openLanguage() {
  const { nav } = pack()
  const info = i18n.LOCALE_MAP[i18n.detectSystemLocale()]
  const pref = i18n.getPref()
  openPanel('language', nav.langModalTitle, `<div class="drawer">
    <label class="lang-search">${icon('search')}
      <input type="search" aria-label="${html(ui().language)}" placeholder="${html(nav.langSearchPlaceholder)}">
    </label>
    <button class="auto-lang" data-lang="auto" aria-pressed="${pref === 'auto'}">
      ${icon('globe')} ${nav.langAuto}<bdi>${info.nativeName}</bdi>${pref === 'auto' ? icon('check', 18) : ''}
    </button>
    <div class="languages">${join(i18n.SUPPORTED_LOCALES, l => `<button data-lang="${l.code}" aria-pressed="${l.code === pref}">
      <bdi lang="${l.code}">${l.nativeName}</bdi>${l.code === pref ? icon('check', 18) : ''}
    </button>`)}</div>
    <p class="minor" id="no-language" hidden>${ui().noMatches}</p>
  </div>`)
  const drawer = $('.drawer', panel)
  $('.lang-search input', panel).oninput = e => {
    const q = normalize(e.target.value.trim())
    let visible = 0
    for (const el of $$('.languages button', drawer)) {
      const loc = i18n.LOCALE_MAP[el.dataset.lang]
      const localName = typeof Intl.DisplayNames === 'function'
        ? new Intl.DisplayNames([pack().meta.code], { type: 'language' }).of(loc.code) : ''
      el.hidden = !normalize([loc.nativeName, loc.code, loc.englishName, localName].join(' ')).includes(q)
      if (!el.hidden) visible++
    }
    $('#no-language').hidden = !!visible
  }
  drawer.onclick = async event => {
    const item = event.target.closest('[data-lang]')
    if (!item) return
    try {
      await i18n.setLanguage(item.dataset.lang)
      if (panelType() === 'language') closePanel()
      notify(i18n.t('toasts.langSwitchedTpl', { name: pack().meta.nativeName }))
    } catch { notify(ui().problem) }
  }
}

export const skills = {
  styles: 'skills/ldr-visual-styles/SKILL.md',
  playbook: 'skills/ldr-director-playbook/SKILL.md',
  pipeline: 'skills/google-flow-cinema-pipeline/SKILL.md',
  models: 'skills/ldr-visual-styles/references/top5-video-models.md',
}
const cache = new Map()
export async function readSkill(key) {
  if (cache.has(key)) return cache.get(key)
  const response = await fetch(skills[key])
  if (!response.ok) throw Error(response.status)
  const text = await response.text()
  cache.set(key, text)
  return text
}
export function openSkill(selected = 'styles', lines) {
  const m = pack().modals
  const keys = Object.keys(skills)
  openPanel('skill', m.skillTitle, `<div class="skill-body">
    <nav class="choose-skill">${join(keys, key => `<button data-doc="${key}">${m.skillTabs[key].replace(/^\d+\s*·\s*/, '')}</button>`)}</nav>
    <div class="skill-tools">
      <a class="text-btn" id="download-doc">${icon('download', 17)}${m.downloadActive}</a>
      <button id="copy-doc" class="text-btn" disabled>${icon('copy', 16)}${m.copyFullMd}</button>
    </div>
    <div class="doc-path" dir="ltr"></div>
    <pre lang="zh-CN" dir="ltr" tabindex="0" id="raw-doc"></pre>
    <p class="minor">${m.skillHintHtml}</p>
  </div>`)
  const pre = $('#raw-doc')
  const download = $('#download-doc')
  const copy = $('#copy-doc')
  let request = 0
  async function load(key) {
    const id = ++request
    const path = skills[key]
    download.href = path
    download.download = key === 'models' ? 'top6-video-models.md' : path.split('/')[1] + '-SKILL.md'
    $('.doc-path').textContent = path
    $$('.choose-skill button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.doc === key)))
    pre.textContent = m.loadingSkill
    pre.scrollTop = 0
    copy.disabled = true
    try {
      const raw = await readSkill(key)
      if (request !== id || !pre.isConnected) return
      if (key === selected && lines) {
        const rows = raw.split('\n')
        const [first,last] = lines
        const mark = document.createElement('mark')
        mark.textContent = rows.slice(first - 1, last).join('\n')
        pre.replaceChildren(rows.slice(0, first - 1).join('\n') + '\n', mark, '\n' + rows.slice(last).join('\n'))
        pre.scrollTop = mark.offsetTop - 16
        $('.doc-path').textContent += `  ·  L${first}–${last}`
      } else pre.textContent = raw
      copy.disabled = false
      copy.onclick = () => copyText(raw, pack().toasts.copiedSkill, copy)
    } catch { pre.textContent = ui().problem }
  }
  $$('.choose-skill button').forEach(b => { b.onclick = () => load(b.dataset.doc) })
  load(skills[selected] ? selected : 'styles')
}
