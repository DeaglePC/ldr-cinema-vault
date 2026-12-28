import { $, $$, html, icon, join, pack, ui, unload } from '../ui.js'
import { timeline, grading, review } from './timeline.js'
import { mixDesk, voiceBooth } from './mixer.js'
import { styleTemplate } from '../player.js'
import { copyText } from '../panels.js'
import { compareLenses } from './compare.js'
import { localFilm } from '../films.js'

export const defaults = [0,1,25,0,0,0,0,1,0,0,0,0,{mode:0,frame:75},{mode:0,frame:-18},24,{mode:0,drift:0}]

export function createDemo(host,index,initial,updateModel) {
  const t=ui()
  let value=initial, trigger, draw, dispose
  function update(next) {
    value=next
    updateModel(next)
    draw?.(next)
  }
  function buttons(names,selected,onSelect) {
    host.innerHTML = `<div class="demo-options">${join(names,(name,i)=>
      `<button aria-pressed="${selected===i}" data-step="${i}">${html(name)}</button>`)}</div><div class="example"></div>`
    const buttons = $$('[data-step]',host)
    const example = $('.example',host)
    buttons.forEach((b,i)=>{ b.onclick = () => update(i) })
    draw = next => {
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===next)))
      onSelect(next,example)
    }
    trigger = () => update((value+1)%names.length)
  }
  function slider(min,max,step,label,format,onSelect) {
    host.innerHTML = `<label class="slider" for="room-slider"><span>${label}</span><output></output>
      <input type="range" id="room-slider" aria-label="${html(label)}" min="${min}" max="${max}" step="${step}" value="${initial}"></label>
      <div class="example"></div>`
    const input = $('input',host)
    input.oninput = () => update(input.valueAsNumber)
    draw = next => {
      input.value=next
      input.setAttribute("aria-valuetext",format(next))
      $('output',host).textContent=format(next)
      onSelect(next,$('.example',host))
    }
    trigger = () => update(value + step*5 > max ? min : value+step*5)
  }
  function filmLink(key,label=t.related) {
    return `<a class="text-btn" href="#${key}">${icon('play',15)}${label}</a>`
  }
  switch (index) {
    case 0:
      buttons(t.beats,initial,(step,example) => {
        example.innerHTML = `<p>${t.beatNotes[step]}</p>${filmLink(['shot-02','shot-03','shot-05'][step])}`
      })
      break
    case 1: {
      const films = pack().styles
      host.innerHTML = `<select aria-label="${t.style}">${join(films,(f,i)=>
        `<option value="${i}">${f.id} · ${html(f.title)}</option>`)}</select><div class="example"></div>`
      const select = $('select',host)
      select.onchange = () => update(Number(select.value))
      draw = async i => {
        select.value=i
        const key='reel-'+films[i].id
        $('.example',host).innerHTML = `<div class="row">${filmLink(key)}
          <button class="text-btn" data-inspect="${key}" data-template>${icon('book',16)} ${t.viewTemplate}</button>
          <button class="text-btn" id="copy-template" disabled>${icon('copy',16)} ${t.copyTemplate}</button></div>
          <details class="strokes"><summary>${t.allStrokes} ${icon('plus',15)}</summary>
            ${join(t.atelierTitles,(name,j)=>filmLink('atelier-0'+(j+1),name))}
          </details>`
        const button = $('#copy-template',host)
        try {
          const template = await styleTemplate(i)
          if (!button.isConnected) return
          button.disabled=false
          button.onclick=()=>copyText(template,t.copied,button)
        } catch {
          if (!button.isConnected) return
          button.disabled=false
          button.textContent=t.problem+' · '+t.retry
          button.onclick=()=>draw(i)
        }
      }
      trigger=() => update((value+1)%films.length)
      break
    }
    case 2:
      slider(0,360,5,t.turn,n=>n+'°',(n,example) => {
        example.innerHTML=`<span class="swatches"><i></i><i></i><i></i><i></i></span>${filmLink('shot-01')}`
      })
      break
    case 3:
      buttons(t.boards,initial,(step,example) => {
        const key=['shot-01','shot-04','shot-05'][step]
        const film=localFilm(key,pack())
        example.innerHTML = `<a class="board-sample" href="#${key}"><img src="${film.poster}" alt="${html(film.title)}">${icon('play',24)}</a>`
      })
      host.insertAdjacentHTML('afterbegin',`<div class="board-link">${filmLink('previz',t.stageClip+' · '+t.animatic)}<p class="minor">${t.reconstructed}</p></div>`)
      break
    case 4:
      buttons(t.shotsCamera,initial,(step,el)=>{
        el.innerHTML = `<div class="camera-plan" dir="ltr" style="--position:${[19,82,44][step]}%"><i></i></div>
          <button type="button" class="text-btn">${icon('play',16)} ${t.pair.join(' / ')}</button>
          <details class="strokes"><summary>${t.related} ${icon('plus',15)}</summary>
            ${join(t.cameraTitles.slice(0,8),(name,i)=>filmLink('camera-0'+(i+1),name))}
          </details>`
        $('button',el).onclick=compareLenses
      })
      trigger=compareLenses
      break
    case 5:
      buttons(t.lighting,initial,(mode,el)=>{
        el.innerHTML=`<div class="light-study" data-light="${mode}"><img src="media/thumbs/style_06.jpg" alt=""></div>${filmLink('reel-06',pack().styles[5].title)}<br>${filmLink('camera-09',t.cameraTitles[8])}<br>${filmLink('camera-10',t.cameraTitles[9])}`
      })
      break
    case 6:
      slider(0,32,1,t.performance,n=>n+' '+t.frames,(n,el)=>{
        el.innerHTML=`<div class="acting-beats">${join(t.acts,(name,i)=>`<span class="${(n<12?0:n<20?1:2)===i?'now':''}">${name}</span>`)}</div>
          ${filmLink('shot-03')}`
      })
      break
    case 7:
      buttons(['S','A','B'],initial,(step,el)=>{
        const key=['shot-01','shot-04','shot-05'][step]
        const film=localFilm(key,pack())
        el.innerHTML=`<p>${t.priority[step]}</p>
          <a class="board-sample" href="#${key}"><img src="${film.poster}" alt="${html(film.title)}">${icon('play',24)}</a>`
      })
      break
    case 8:
    case 9:
    case 11: {
      const desk=index===8 ? voiceBooth(host,initial,update) : mixDesk(host,index===9,initial,update)
      trigger=desk.trigger
      dispose=desk.dispose
      host.insertAdjacentHTML('beforeend',`<p class="minor">${t.sourceAudio}</p>`)
      if (localFilm('camera-09',pack())) host.insertAdjacentHTML('beforeend',filmLink('camera-09',t.finishedMix))
      break
    }
    case 10: {
      const scores=pack().pipeline.scores
      host.innerHTML=`<p class="minor">${t.caseTitle} · 45 s</p>
        <select aria-label="${html(pack().pipeline.scoresH2)}">${join(scores,(score,i)=>
          `<option value="${i}">${i+1} · ${html(score.title)}</option>`)}</select>
        <p class="minor score-note"></p>
        <audio controls preload="none"></audio>
        <label class="slider" for="room-slider"><span>${t.withoutMusic}</span><output>35%</output>
          <input type="range" id="room-slider" aria-label="${html(t.withoutMusic)}" aria-valuetext="35%" min="30" max="45" step="1" value="35"></label>
        <div class="cue-sheet" aria-hidden="true">${'<i></i>'.repeat(5)}</div>`
      const select=$('select',host), preview=$('audio',host), portion=$('input',host)
      select.onchange=()=>update(Number(select.value))
      draw=i=>{
        preview.pause()
        select.value=i
        $('.score-note',host).textContent=scores[i].desc
        preview.src=`media/fivestars/scores/act${i+1}_preview.mp3`
        preview.setAttribute('aria-label',scores[i].title)
        $$('.cue-sheet i',host).forEach((bar,j)=>bar.classList.toggle('active',i===j))
      }
      portion.oninput=()=>{
        $('output',host).textContent=portion.value+'%'
        portion.setAttribute('aria-valuetext',portion.value+'%')
        $('.cue-sheet',host).style.setProperty('--gap',portion.value+'%')
      }
      trigger=()=>{ if (preview.paused) preview.play().catch(()=>{}); else preview.pause() }
      dispose=()=>unload(preview)
      break
    }
    case 12:
    case 13:
      ({trigger,dispose}=timeline(host,index,initial,update))
      break
    case 14:
      trigger=grading(host,initial,update)
      break
    case 15:
      trigger=review(host,initial,update)
      break
  }
  draw?.(value)
  return { trigger: () => trigger?.(), dispose: () => dispose?.() }
}
