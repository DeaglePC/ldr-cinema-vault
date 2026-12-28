// Test the actual loader in isolation. No system or browser preferences are touched.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'

const sourceRoot = resolve(process.argv[2] || fileURLToPath(new URL('../', import.meta.url)))
const code = readFileSync(resolve(sourceRoot,'locales/i18n.js'),'utf8')
const pack = lang => JSON.parse(readFileSync(resolve(sourceRoot,'locales/'+lang+'.json')))
const language = path => path.split('/').pop().split('.')[0]

function load({ lang, saved, languages = ['ko-KR'], script = pack, fallback = pack } = {}) {
  let stored = saved
  const location = new URL('http://localhost/ldr-cinema-vault/#room-02')
  if (lang) location.searchParams.set('lang',lang)
  const events = {}
  const window = { addEventListener(name,fn) { events[name]=fn } }
  const context = {
    window, location, URL, URLSearchParams, navigator:{languages}, document: {
      documentElement: {},
      createElement: () => ({}),
      head: { appendChild(el) {
        queueMicrotask(async()=>{
          const lang = language(el.src)
          const data = await script(lang)
          if (!data) return el.onerror()
          window.__LDR_REGISTER_LOCALE(lang,data)
          el.onload()
        })
      } }
    },
    localStorage: {
      getItem: () => stored,
      setItem(key,value) { assert.equal(key,'ldr_vault_ui_lang_v1');stored=value }
    },
    history: {replaceState(_,title,url) { location.href = url.href }},
    fetch: async path => {
      const data = fallback(language(path))
      return {ok: !!data, json:()=>data}
    }
  }
  runInNewContext(code,context)
  return {
    i18n:window.LDR_I18N,root:context.document.documentElement,
    events,location,pref:()=>stored,system:context.navigator,
  }
}

const available = load({lang:'en'}).i18n
await available.ready
for (const {code:lang} of available.SUPPORTED_LOCALES) {
  await available.setLanguage(lang)
  assert.equal(available.getActiveCode(),lang)
}
for (const [settings,expected] of [
  [{},'ko'],
  [{saved:'de'},'de'],
  [{lang:'ar-SA', saved:'fr'},'ar'],
  [{lang:'system',saved:'de',languages:['zz','zh_Hant_HK']},'zh-TW'],
  [{lang:'auto',languages:['zh-Hans']},'zh-CN'],
  [{lang:'es-MX',script:()=>null},'es'],
  [{lang:'fr',script:lang=>lang==='fr'?pack('de'):pack(lang)},'fr'],
  [{lang:'de',script:()=>null,fallback:lang=>lang==='de'?null:pack(lang)},'en'],
  [{lang:'en',script:()=>null,fallback:lang=>lang==='en'?null:pack(lang)},'zh-CN'],
]) {
  const {i18n,root,pref}=load(settings)
  await i18n.ready
  assert.equal(root.lang,expected)
  assert.equal(i18n.getPack().meta.code,expected)
  assert.equal(pref(),settings.saved)
  assert.equal(root.dir,['ar','fa'].includes(expected)?'rtl':'ltr')
}
for (const breakPack of [
  p => delete p.theatre,
  p => p.theatre.rooms.pop(),
  p => p.theatre.method15[1]='',
  p => p.styles[7].tags.pop(),
  p => delete p.playbook.s3.rows[4].action,
  p => p.meta.dir='ltr',
]) {
  const damaged = lang => {
    const data=pack(lang)
    if(lang==='fa') breakPack(data)
    return data
  }
  const {i18n}=load({lang:'fa',script:damaged,fallback:damaged})
  await i18n.ready
  assert.equal(i18n.getActiveCode(),'en',String(breakPack))
}
let release
const pending=new Promise(resolve=>{release=resolve})
const state=load({lang:'auto',script:lang=>lang==='ru'?pending:pack(lang)})
const { i18n,root } = state
await i18n.ready
const older=i18n.setLanguage('ru')
await i18n.setLanguage('fa')
release(pack('ru'))
await older
assert.equal(root.lang,'fa')
assert.equal(root.dir,'rtl')
assert.equal(state.location.hash,'#room-02')
assert.equal(state.location.searchParams.get('lang'),'fa')
assert.equal(state.pref(),'fa')
await i18n.setLanguage('auto')
assert.equal(state.pref(),'auto')
state.system.languages=['it-IT']
const changed=new Promise(resolve=>i18n.onChange(resolve))
state.events.languagechange()
assert.equal(await changed,'it')
assert.equal(root.dir,'ltr')
console.log('Locale selection, storage, system changes, failure recovery and slow responses passed.')
