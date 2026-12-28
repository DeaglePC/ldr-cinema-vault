export const $ = (selector, context = document) => context.querySelector(selector)
export const $$ = (selector, context = document) => [...context.querySelectorAll(selector)]
export const i18n = window.LDR_I18N
export const pack = () => i18n.getPack()
export const ui = () => pack().theatre
export const two = value => String(value).padStart(2, '0')
export const time = seconds => `${two(Math.floor(seconds / 60))}:${two(Math.floor(seconds % 60))}`
export const reduce = matchMedia('(prefers-reduced-motion: reduce)')
export const html = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
export const plain = value => value.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').trim()
export const join = (items, render) => items.map(render).join('')
export const displayPrompt = value => html(value).replace(/\{[A-Z_]+\}/g, '<mark>$&</mark>')
export const normalize = value => value.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '')
export const mediaQuery = query => matchMedia(query).matches

const icons = {
  stop: '<rect x="5" y="5" width="14" height="14" rx="1" fill="currentColor" stroke="none"/>',
  play: '<path fill="currentColor" stroke="none" d="M6.5 4.6a.87.87 0 0 1 1.33-.75l12 7.41a.87.87 0 0 1 0 1.48l-12 7.41a.87.87 0 0 1-1.33-.75Z"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  next: '<path d="m8 5 7 7-7 7"/>',
  prev: '<path d="m16 5-7 7 7 7"/>',
  arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  down: '<path d="M12 3v18m-6-6 6 6 6-6"/>',
  up: '<path d="M12 21V3m-6 6 6-6 6 6"/>',
  corner: '<path d="M5 19 19 5H6m13 0v13"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  menu: '<path d="M2 8h20M2 16h20"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.3" ry="9.5"/><path d="M2.5 12h19"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM17 9l5 6m0-6-5 6"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8q3 4 0 8m3-11q5 7 0 14"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  copy: '<rect x="8" y="8" width="12.5" height="13" rx="1.7"/><path d="M15.5 5v-.8c0-.9-.6-1.5-1.5-1.5H4.5C3.6 2.7 3 3.3 3 4.2v10c0 1 .6 1.5 1.5 1.5H5"/>',
  grid: '<path fill="currentColor" stroke="none" d="M3 3h7.5v7.5H3zm10.5 0H21v7.5h-7.5zM3 13.5h7.5V21H3zm10.5 0H21V21h-7.5z"/>',
  list: '<path d="M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12"/>',
  filter: '<path d="M3 7h6m5 0h7M3 17h10m5 0h3"/><circle cx="11.5" cy="7" r="2.3"/><circle cx="15.5" cy="17" r="2.3"/>',
  full: '<path d="M3 9V4h6m6 0h6v5M3 15v5h6m6 0h6v-5"/>',
  fit: '<path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  book: '<path d="M12 6v14M3 4q5-1 9 2 4-3 9-2v14q-5-1-9 2-4-3-9-2z"/>',
  download: '<path d="M12 3v11m-4-4 4 4 4-4M3 15v5h18v-5"/>',
  plus: '<path d="M3 12h18M12 3v18"/>',
  rotate: '<path d="M4 14c-6-5 6-10 14-6l2 2m0-5v5h-5m5 1c6 5-6 10-14 6l-2-2m0 5v-5h5"/>',
  cube: '<path d="M12 2 2.8 7.4v9.2L12 22l9.2-5.4V7.4zM3 7.5l9 5.4 9-5.4m-9 5.4V22"/>',
}
export function icon(name, size = 20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55" class="i i-${name}">${icons[name]}</svg>`
}
export function iconButton(name, label, properties = '') {
  return `<button type="button" class="icon-btn" aria-label="${html(label)}" title="${html(label)}" ${properties}>${icon(name)}</button>`
}

let timer
export function notify(message) {
  const toast = $('#toast')
  const parent = $('dialog[open]') || document.body
  if (toast.parentElement !== parent) parent.append(toast)
  toast.textContent = message
  toast.classList.add('visible')
  clearTimeout(timer)
  timer = setTimeout(() => toast.classList.remove('visible'), 2300)
}

export function pauseAll(except) {
  const duet = except?.muted && except.closest('[data-duet]')
  for (const media of $$('video, audio')) {
    if (media === except || media.paused || (duet && media.muted && duet.contains(media))) continue
    media.pause()
  }
}
export function unload(media) {
  if (!media) return
  media.pause()
  media.removeAttribute('src')
  media.load()
}
document.addEventListener('play', event => pauseAll(event.target), true)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseAll()
})
window.addEventListener('pagehide', () => pauseAll())
