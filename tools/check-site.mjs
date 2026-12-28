// Node 22+. Run against the staged Pages artifact as well as the source tree.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve, dirname, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'

const dir = process.argv.slice(2).find(arg => !arg.startsWith('--'))
const root = resolve(dir || fileURLToPath(new URL('../', import.meta.url)))
const path = file => resolve(root, file)
const read = file => readFileSync(path(file), 'utf8')
const json = file => JSON.parse(read(file))
const load = file => import(pathToFileURL(path(file)).href)
const two = n => String(n).padStart(2, '0')
const required = new Set()
function check(file) {
  if (required.has(file)) return
  const stat = statSync(path(file))
  assert(stat.isFile() && stat.size > 0, 'Missing or empty file: '+file)
  required.add(file)
}
function walk(folder) {
  return readdirSync(path(folder), {withFileTypes:true}).flatMap(item => {
    const file = folder+'/'+item.name
    return item.isDirectory() ? walk(file) : [file]
  })
}

// Relative entry points and transitive imports must resolve from a project subpath.
for (const [,file] of read('index.html').matchAll(/(?:href|src|srcset)="([^"#]+)"/g)) {
  if (file==='https://deaglepc.github.io/ldr-cinema-vault/') continue
  assert(!file.startsWith('/'), file)
  check(file)
}
for (const file of walk('assets')) {
  check(file)
  if (file.endsWith('.js')) {
    for (const [,name] of read(file).matchAll(/(?:from\s*|import\(\s*)['"](\.[^'"]+\.js)['"]/g)) {
      check(relative(root,resolve(dirname(path(file)),name)))
    }
  } else if (file.endsWith('.css')) {
    for (const [,name] of read(file).matchAll(/url\(['"]?([^)'"]+)/g)) {
      if (!name.startsWith('data:')) check(relative(root,resolve(dirname(path(file)),name)))
    }
  }
}
for (const art of ['coast.webp','storyboard.jpg','storyboard.webp']) check('assets/art/'+art)
for (const [type,count] of [['wing',4],['room',16]]) {
  for(let i=1;i<=count;i++) check('assets/studio/stills/'+type+'-'+two(i)+'.webp')
}
for (const stem of ['voice','shore','footsteps','projector']) check('assets/sound/'+stem+'.mp3')
for (let act=1;act<=5;act++) check('media/fivestars/scores/act'+act+'_preview.mp3')
for (const key of ['char_B99','char_K04','char_R07','loc_bobashop','loc_street']) check('media/fivestars/refs/'+key+'.jpg')
for (const key of ['qc_grid_40','still_act1','still_act4','still_act5']) check('media/fivestars/stills/'+key+'.jpg')
for (const lang of ['zh','en']) check('media/demos/previz/previz.'+lang+'.vtt')
check('media/demos/camera/camera-09-silent.mp4')
const stylesText=read('skills/ldr-visual-styles/SKILL.md')
const templates=[...stylesText.matchAll(/^- \*\*EN\*\*：`([^`]+)`/gm)].map(match=>match[1])
assert.equal(templates.length,14)
assert(templates.every(text=>text.includes('{SUBJECT}') && text.includes('{LIGHTING_AND_CAMERA}')))

const { films, specials, categories, localFilm, roomForFilm } = await load('assets/films.js')
const { keywords, query, matchesFilm } = await load('assets/find.js')
const count = categories.slice(1).map(key=>films.filter(f=>f.type===key).length)
assert.deepEqual(count,[14,10,6,6,6])
assert.deepEqual(films.map(roomForFilm), [
  ...Array(14).fill(2), ...Array(8).fill(5), 12, 6,
  14, 14, 13, 13, 13, 14, ...Array(6).fill(2), 3, 1, 7, 4, 1, 7,
].map(n=>'room-'+two(n)))
assert.equal(new Set(films.map(f=>f.key)).size, films.length)
assert.equal(new Set(films.map(f=>f.lesson || f.promptEn)).size, films.length)
const media = new Map()
for (const [index,film] of [...films, ...specials].entries()) {
  check(film.video)
  check(film.poster)
  if (film.thumb) check(film.thumb)
  if (film.type!=='shot') media.set(film.video,film)
  if (!film.type) continue
  assert.equal(film.number,two(index+1))
  const prompt=film.lesson || film.promptEn
  assert(prompt.length>160 && !/[{}\p{Script=Han}]/u.test(prompt),film.key)
  if (film.type==='style') {
    assert.equal(film.key,'reel-'+two(index+1))
    assert(film.promptEn.includes('{SUBJECT}') && !film.promptEn.includes('{LIGHTING_AND_CAMERA}'))
  } else if (film.type==='shot') {
    assert(film.start>=0 && film.start<film.end && film.end<=73)
  } else {
    const item=json('media/demos/'+film.type+'/index.json')[film.index]
    assert.equal(item.id,film.key)
    assert.equal(film.promptEn,item.prompt)
    assert.equal(film.seconds,item.seconds)
  }
}

const { splicePlan }=await load('assets/studio/splice-plan.js')
const { cuePoints }=await load('assets/studio/cue-points.js')
assert.deepEqual(cuePoints,json('media/demos/transition-lab/index.json').items)
assert.deepEqual(cuePoints.map(g=>splicePlan(g,g.defaultFrames).pivot),[48,108,126])
let settings=0
for (const group of cuePoints) {
  for(let i=group.minFrames;i<=group.maxFrames;i++) {
    const plan=splicePlan(group,i)
    check(plan.video)
    plan.audio.forEach(check)
    const p=group.anchorFrame+group.direction*i
    assert.equal(plan.pivot,p)
    assert(plan.from>=0 && plan.from<p/24 && p/24<plan.end)
    for(const channel of [0,1]) {
      let curves=0
      const gain={
        setValueAtTime(v,t) { assert.equal(v,1-channel); assert.equal(t,10) },
        setValueCurveAtTime(values,t,duration) {
          curves++
          const length=channel?group.fadeInFrames:group.fadeOutFrames
          assert.equal(duration,length/24)
          assert(Math.abs(t-(10+(p-(channel?0:length))/24-plan.from))<1e-8)
          assert(t>=10)
          values.forEach((v,n)=>{
            const rise=.5-.5*Math.cos(Math.PI*n/(values.length-1))
            assert(Math.abs(v-(channel?rise:1-rise))<1e-6)
          })
        }
      }
      plan.schedule(gain,channel,10,plan.from)
      assert.equal(curves,channel||group.kind==='L'?1:0)
    }
    settings++
  }
}
assert.equal(settings,57)
console.log('Verified', required.size,'resources,', films.length, 'films and',settings,'audio transitions.')

if (process.argv.includes('--media')) {
  // Local-only deep check. CI does not require FFmpeg.
  let decoded=0
  for(const file of [...walk('media'), ...walk('assets/sound')]) {
    if (!/\.(mp4|mp3|flac)$/.test(file)) continue
    const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',path(file)]))
    const video=streams.find(s=>s.codec_type==='video')
    const audio=streams.find(s=>s.codec_type==='audio')
    if (video) {
      const film=media.get(file)
      if (film) {
        assert(Math.abs(video.duration-film.seconds)<(film.type ? .043 : .5),file)
        assert.equal(!audio,!!film.silent,file)
      }
      if (file.includes('/demos/')) {
        const bytes=readFileSync(path(file))
        assert(bytes.indexOf('moov')>=0 && bytes.indexOf('moov')<bytes.indexOf('mdat'),file)
        if (file.includes('/camera/') || file.includes('/previz/')) {
          assert.equal(video.r_frame_rate,'24/1',file)
          assert.equal(+video.nb_frames,(film?.seconds??10)*24,file)
        }
      }
    } else if (file.includes('sound/') || file.endsWith('.flac')) {
      assert.equal(+audio.sample_rate,48000,file)
      if (file.includes('sound/')) assert(Math.abs(audio.duration-10)<.065,file)
    }
    execFileSync('ffmpeg',['-v','error','-xerror','-i',path(file),'-map','0:v?','-map','0:a?','-f','null','-'])
    decoded++
  }
  console.log('Fully decoded',decoded,'source and demonstration files.')
}

const codes='zh-CN zh-TW en ja ko es fr de pt it ru uk pl nl tr ar fa hi id th vi bn'.split(' ')
const shape=json('locales/en.json').theatre
for (const code of codes) {
  const pack=json('locales/'+code+'.json')
  assert.equal(pack.meta.code,code)
  assert.equal(read('locales/'+code+'.js'),'window.__LDR_REGISTER_LOCALE("'+code+'",'+JSON.stringify(pack)+');\n','Script out of sync: '+code)
  for(const [key,ref] of Object.entries(shape)){
    const value=pack.theatre[key]
    const message=code+'.theatre.'+key
    assert.equal(Array.isArray(value),Array.isArray(ref),message)
    if(Array.isArray(ref)) assert.equal(value.length,ref.length,message)
    assert([value].flat().every(v=>typeof v==='string' && v.trim() && !/undefined|\[object Object\]/.test(v)),message)
  }
  for (const film of [...films,...specials]) assert(localFilm(film.key,pack).title,code+' '+film.key)
}
const zh=json('locales/zh-CN.json')
const search=films.map(f=>({...f,search:keywords(localFilm(f.key,zh))}))
for(const [key,terms] of [
  ['reel-06',['6','06','#06','06号','第6种画风','６','۰۶','٠٦','०६','০৬','๐๖']],
  ['cut-01',['J型','J-cut','j cut','Ｊ－ｃｕｔ']], ['cut-02',['L型','l-cut']]
]) {
  for(const term of terms) assert.deepEqual(search.filter(f=>matchesFilm(f,query(term))).map(f=>f.key),[key],term)
}
assert.equal(query('黏土').term,query('粘土').term)
console.log('All',codes.length,'locale pairs, film details and multilingual search checks passed.')
