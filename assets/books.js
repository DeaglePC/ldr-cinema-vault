import { $, $$, html, i18n, icon, join, notify, pack, plain, two, ui } from './ui.js'
import { localFilm } from './films.js'
import { openPanel, panel } from './panels.js'

const checkKey = 'ldr_vault_greenlight_checks_v1'
const cameraAnchors = [
  'erratic handheld, whip pan, shallow racking focus',
  'controlled slow dolly push-in, locked spatial blocking',
  'symmetrical architectural framing, slow lateral pan',
  'high-angle tilt-shift miniature diorama, locked overhead',
  'dynamic low-angle tracking shot, speed-ramp impact',
]
const examples = {
  1: [[10],[2],[1],[5,14],[3,4],[12,9]],
  2: [[6,11],[7,13]],
  3: [[2,12],[1],[3,13],[5],[9]],
  4: [['cut-01','cut-02'],['cut-04'],['cut-06']],
  6: [[],[8],['shot-06']],
}
const studios = [[1,4],[2,3],[5,6],[13,14],[9,10,11,12],[7],[8],[16]]
const plates = [
  'refs/char_K04','refs/char_B99','refs/char_R07','refs/loc_bobashop','refs/loc_street',
  'stills/still_act1','stills/still_act4','stills/still_act5','stills/qc_grid_40',
]
const src = i => 'media/fivestars/'+plates[i]+'.jpg'
const short = text => text.replace(/^\d+\s*[.·–-]?\s*/,'').trim()
const room = n => `<a class="text-btn" href="#room-${two(n)}">${ui().rooms[n-1]} ${icon('corner',15)}</a>`
const source = key => `<button class="text-btn" data-skill="${key}">${icon('book',16)} ${ui().source}</button>`

function sampleLinks(ids=[]) {
  if (!ids.length) return ''
  return `<div class="sample-links">${join(ids,id=>{
    const film=localFilm(typeof id==='number'?'reel-'+two(id):id,pack())
    return `<a href="#${film.key}" class="text-btn" aria-label="${html(pack().screening.play+' · '+film.title)}">
      ${icon('play',13)} ${html(film.title)}</a>`
  })}</div>`
}

function cover(key) {
  const {nav,playbook,pipeline}=pack(), t=ui()
  const manual=key==='playbook'
  return `<header class="book-cover ${manual?'director':'production'}">
    ${manual?`<picture><source srcset="assets/art/storyboard.webp" type="image/webp">
      <img src="assets/art/storyboard.jpg" alt=""></picture>`:''}
    <div class="wrap">
      <div class="book-intro">
        <a class="text-btn" href="#studio">${icon('prev',16)}${t.studio}</a>
        <h1>${nav[key]}</h1>
        <p>${manual?playbook.subtitle:pipeline.subtitleHtml}</p>
        <div class="row">${source(key)}
          <a class="text-btn" href="${manual?'#playbook-s8':'#reel-06'}">${manual?short(playbook.tabs[8]):pipeline.inspectStyle06Btn}${icon('corner',15)}</a>
        </div>
      </div>
      ${manual?'':`<a class="trailer-still" href="#trailer" aria-label="${html(t.tray)}">
        <img src="${src(5)}" width="1280" height="720" alt="">
        <span class="play-ring">${icon('play',23)}</span>
        <span class="trailer-meta">${t.tray}<bdi>01:13</bdi></span>
      </a>`}
    </div>
  </header>`
}

function contents(key,entries,selected) {
  const t=ui()
  return `<div class="contents">
    <nav aria-label="${html(t.toc)}">
      <span class="minor">${t.toc}</span>
      ${join(entries,({href,label},i)=>`<a href="#${href}" ${i===selected?'aria-current="location"':''}>
        ${i>0?`<span class="number">${two(i)}</span>`:''}${html(label)}</a>`)}
      <a class="other-guide" href="${key==='playbook'?'#pipeline':'#playbook'}">${key==='playbook'?t.guide:t.handbook}${icon('arrow',16)}</a>
    </nav>
    <label class="chapter-select">${icon('list',18)}
      <select aria-label="${html(t.toc)}">${join(entries,({href,label},i)=>`<option value="${href}" ${i===selected?'selected':''}>
        ${i>0?two(i)+' · ':''}${html(label)}</option>`)}</select>${icon('down',16)}
    </label>
  </div>`
}

// Compact tables retain headings and cells for assistive technology. The same
// cells show their column name above each value when a narrow screen wraps them.
function referenceTable(s,chapter) {
  const cameras=chapter===3
  return `<table class="reference ${cameras?'cameras':'budget'}" aria-labelledby="heading-${chapter}">
    <thead><tr>${join(s.th,name=>`<th scope="col">${name}</th>`)}</tr></thead>
    <tbody>${join(s.rows,(item,i)=>{
      const cells=cameras ? [
        `${short(item.title)}${sampleLinks(examples[3][i])}`,item.action,item.mood,
        `<button class="anchor-copy" data-copy="${cameraAnchors[i]}" dir="ltr" lang="en">${icon('copy',16)}${cameraAnchors[i]}</button>`,
      ] : [item.tier, item.share, item.shots, item.routeHtml]
      return `<tr>${join(cells,(cell,j)=>j
        ? `<td><span class="cell-label" aria-hidden="true">${s.th[j]}</span>${cell}</td>`
        : `<th scope="row">${cell}</th>`)}</tr>`
    })}</tbody></table>`
}
function notes(list,n) {
  return `<div class="prose-items">${join(list,(entry,i)=>`<div>
    <h3>${entry.title||entry.name}</h3>
    ${entry.itemsHtml
      ? `<ul>${join(entry.itemsHtml,item=>`<li>${item}</li>`)}</ul>`
      : `<p>${entry.descHtml||entry.desc}</p>`}
    ${entry.ruleHtml?`<p>${entry.ruleHtml}</p>`:''}
    ${n===3?'':sampleLinks(examples[n]?.[i])}
  </div>`)}</div>`
}
function checklist(s) {
  let saved=[]
  try {
    const value=JSON.parse(localStorage.getItem(checkKey))
    if (Array.isArray(value)) saved=value
  } catch {}
  return `<div class="greenlight">
    <div><span id="pbCheckProgress" role="status"></span>
      <button type="button" class="text-btn" id="pbResetChecksBtn">${icon('rotate',17)}${s.resetBtn}</button></div>
    <progress id="pbProgressFill" aria-labelledby="pbCheckProgress" max="${s.checks.length}" value="0"></progress>
    <div id="pbChecklist">${join(s.checks,(check,i)=>`<label><input type="checkbox" ${saved.includes(i)?'checked':''}>
      <span class="number">${two(i+1)}</span><span>${html(check)}</span></label>`)}</div>
  </div>`
}
function bindChecklist() {
  const list=$('#pbChecklist')
  if (!list) return
  const boxes=$$('input',list)
  function sync(save=false) {
    const completed=boxes.flatMap((box,i)=>box.checked?[i]:[])
    $('#pbCheckProgress').textContent=i18n.t('playbook.s8.completedTpl',{done:completed.length,total:boxes.length})
    $('#pbProgressFill').value=completed.length
    if (save) try { localStorage.setItem(checkKey, JSON.stringify(completed)) } catch {}
  }
  list.onchange=()=>sync(true)
  $('#pbResetChecksBtn').onclick=()=>{
    boxes.forEach(box=>box.checked=false)
    sync(true)
    notify(pack().toasts.checklistReset)
  }
  sync()
}
function chapter(n,filtered) {
  const p=pack().playbook, s=p['s'+n]
  const title=s.h2Html.split(/<small\b/i)[0].trim()
  return `<section class="chapter" id="playbook-s${n}" tabindex="-1">
    <span class="number chapter-no">${two(n)}</span>
    <h2 id="heading-${n}">${title}</h2>
    ${n===1?`<p class="lead-rule">${s.calloutHtml}</p>
      <h3>${s.beatLabel}</h3><ol class="beat-map">${join(s.beats,beat=>`<li><bdi>${beat.b}</bdi>${beat.span}</li>`)}</ol>`:''}
    ${n===3||n===7?referenceTable(s,n):''}
    ${n===8?checklist(s):notes(s.cards||s.tracks||s.gates,n)}
    <div class="room-links">${join(studios[n-1],room)}</div>
    ${filtered?`<div class="next-chapter">
      <a class="text-btn" href="${n>1?'#playbook-s'+(n-1):'#playbook'}">${icon('prev',16)} ${html(short(p.tabs[n-1]))}</a>
      <a class="text-btn" href="${n<8?'#playbook-s'+(n+1):'#pipeline'}">${n<8?html(short(p.tabs[n+1])):ui().guide}${icon('next',16)}</a>
    </div>`:''}
  </section>`
}
function pipeline() {
  const p=pack().pipeline,t=ui()
  const section=(key,n,title,content)=>`<section class="chapter" tabindex="-1" id="pipeline-${key}">
    <span class="number chapter-no">${two(n)}</span><h2>${title}</h2>${content}</section>`
  return [
    section('case',1,t.caseTitle,`<p class="synopsis">${p.caseSynopsis}</p>
      <dl class="specifications">${join(p.specs,entry=>`<div><dt>${entry.k}</dt><dd>${entry.v}</dd></div>`)}</dl>
      <p>${p.whyZeroDriftHtml}</p>
      <div class="case-excerpts">${join(t.shots,(title,i)=>`<a href="#shot-${two(i+1)}">
        <img src="assets/stills/shot_${two(i+1)}.webp" alt="" width="1280" height="720" loading="lazy">
        <span>${icon('play',13)}${html(title)}</span></a>`)}</div>`),
    section('process',2,t.making,`<ol class="steps">${join(p.phases,(phase,i)=>`<li>
        <span class="number">${two(i+1)}</span>
        <div><h3>${phase.title}</h3><p>${phase.descHtml}</p>${room([4,6,9,8,11,13,15,12][i])}</div></li>`)}</ol>`),
    section('scores',3,t.score,`<p class="minor">Google Flow Music · 5 × 45 s</p>
      <ol class="scores">${join(p.scores,(track,i)=>`<li>
        <div><h3>${html(track.title)}</h3><p>${html(track.desc)}</p></div>
        <audio preload="none" controls src="media/fivestars/scores/act${i+1}_preview.mp3"
          aria-label="${html(track.title)}"></audio>
      </li>`)}</ol>
      <div class="room-links">${room(11)}${room(12)}</div>`),
    section('plates',4,t.design,`<div class="plates">${join(plates,(_,i)=>{
      const label=i===8?p.qcCaption:p.thumbs[i].cap.replace(/^(?:CHAR|SET|1080P)\s*·\s*/i,'')
      return `<button data-plate="${i}" class="picture"><img src="${src(i)}" loading="lazy" alt="">
        <span>${html(label)} ${icon('full',15)}</span></button>`
    })}</div>
    <div class="room-links">${room(3)}${room(16)}</div>`),
  ].join('')
}

function openPlate(initial) {
  const p=pack().pipeline,t=ui(),s=pack().screening
  const listeners=new AbortController()
  openPanel('plate',t.design,`<button id="plate-image" aria-label="${html(t.zoom)}"><img alt=""></button>
    <div class="plate-nav">
      <button class="icon-btn" id="plate-prev" aria-label="${html(s.prev)}">${icon('prev')}</button>
      <button id="plate-zoom" class="text-btn">${icon('full',16)}${t.zoom}</button>
      <button class="icon-btn" id="plate-next" aria-label="${html(s.next)}">${icon('next')}</button>
    </div>`,()=>listeners.abort())
  const stage=$('#plate-image'),zoom=$('#plate-zoom'),image=$('img',stage)
  let index=initial
  function select(n) {
    index=(n+plates.length)%plates.length
    image.src=src(index)
    image.alt=$('#panel-title').textContent=index===8?p.qcModalCap:p.thumbs[index].modalCap
    stage.classList.remove('expanded')
    zoom.setAttribute('aria-pressed','false')
    panel.scrollTop=0
  }
  stage.onclick=zoom.onclick=()=>{
    zoom.setAttribute('aria-pressed',String(stage.classList.toggle('expanded')))
    stage.scrollLeft=stage.scrollTop=0
  }
  $('#plate-prev').onclick=()=>select(index-1)
  $('#plate-next').onclick=()=>select(index+1)
  panel.addEventListener('keydown',e=>{
    if (stage.classList.contains('expanded') && document.activeElement===stage) return
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return
    e.preventDefault()
    select(index+(e.key==='ArrowRight'?1:-1)*(document.dir==='rtl'?-1:1))
  },{signal:listeners.signal})
  select(initial)
}

export function showBook(parent,hash) {
  const key=hash.startsWith('pipeline')?'pipeline':'playbook'
  const p=pack(), t=ui(), manual=key==='playbook'
  const entries=manual
    ? p.playbook.tabs.map((title,i)=>({label:short(title),href:i?'playbook-s'+i:'playbook'}))
    : [t.guide,t.caseTitle,t.making,t.score,t.design].map((label,i)=>({
        label,href:['pipeline','pipeline-case','pipeline-process','pipeline-scores','pipeline-plates'][i],
      }))
  const selected=Math.max(0,entries.findIndex(item=>item.href===hash))
  const focus=manual && selected>0
  document.title=(selected?entries[selected].label:p.nav[key])+' · LDR Cinema Vault'
  parent.innerHTML=`<article class="book${focus?' focused':''}">
    ${focus?`<h1 class="sr-only">${p.nav[key]}</h1>`:cover(key)}
    <div class="wrap reading">
      ${contents(key,entries,selected)}
      <div class="chapters">${manual
        ? join(entries.slice(1),(_,i)=>!focus||i+1===selected?chapter(i+1,focus):'')
        : pipeline()}</div>
    </div>
  </article>`
  $('.chapter-select select').onchange=event=>{location.hash=event.target.value}
  if (manual) bindChecklist()
  else for(const button of $$('[data-plate]')) button.onclick=()=>openPlate(Number(button.dataset.plate))
}
