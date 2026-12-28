// The readable JSON files are canonical. Keep the existing script loader in sync.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
const base = new URL('../locales/', import.meta.url)
for (const file of readdirSync(base).filter(name => name.endsWith('.json'))) {
  const data = JSON.parse(readFileSync(new URL(file, base)))
  const code = file.slice(0, -5)
  if (code !== data.meta.code) throw Error(`Locale mismatch: ${file}`)
  writeFileSync(new URL(code + '.js', base),
    `window.__LDR_REGISTER_LOCALE("${code}",${JSON.stringify(data)});\n`)
}
const source = JSON.parse(readFileSync(new URL('en.json', base)))
// A zero marks a text leaf. Arrays hold their length and one shared member
// schema, or a schema per member when chapter cards differ in structure.
function describe(value) {
  if (typeof value === 'string') return 0
  if (Array.isArray(value)) {
    const items = value.map(describe)
    const same = items.every(item=>JSON.stringify(item)===JSON.stringify(items[0]))
    return same ? [value.length,items[0]] : [value.length,...items]
  }
  return Object.fromEntries(Object.entries(value).map(([key,child])=>[key,describe(child)]))
}
const shape = describe(source)
const loader = new URL('i18n.js', base)
writeFileSync(loader, readFileSync(loader,'utf8').replace(/const localeShape = .*/, 'const localeShape = '+JSON.stringify(shape)))
