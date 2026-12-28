import { notify, pauseAll, ui, unload } from '../ui.js'

// One context clock schedules every track, including intentional silence at the head.
export function transport(onProgress,onState,video,files) {
  const buffers=new Map()
  const controller=new AbortController()
  const listen=(target,event,fn,options={})=>target.addEventListener(event,fn,{...options,signal:controller.signal})
  let context, bus, run=0, voices=[], raf, start=0, stopAt=0, active=false, levels=[1,1,1,1]
  async function load(path) {
    if (!buffers.has(path)) {
      const task=fetch(path,{signal:controller.signal})
        .then(response=>{ if (!response.ok) throw Error(response.status); return response.arrayBuffer() })
        .then(data=>context.decodeAudioData(data))
        .catch(e=>{buffers.delete(path);throw e})
      buffers.set(path,task)
    }
    return buffers.get(path)
  }
  function stop(reset=true) {
    run++
    active=false
    cancelAnimationFrame(raf)
    for (const { node,channel } of voices) {
      node.onended=null
      node.stop()
      node.disconnect()
      channel.disconnect()
    }
    voices=[]
    if (video) {
      video.pause()
      if (reset && video.readyState) video.currentTime=0
    }
    if (reset) onProgress(0)
    if (reset && context?.state==='running') context.suspend().catch(()=>{})
    onState('ready')
  }
  function frame() {
    if (!active) return
    const seconds=Math.max(0,context.currentTime-start)
    // Audio is the master. A small rate adjustment avoids constantly seeking on mobile.
    if (video && video.readyState>=2 && !video.seeking && !video.paused) {
      const drift=video.currentTime-seconds
      if (Math.abs(drift)>.085) video.currentTime=seconds
      video.playbackRate=Math.abs(drift)>.022 ? 1-.075*Math.sign(drift) : 1
    }
    onProgress(Math.min(stopAt,seconds))
    if (seconds>=stopAt) stop(false)
    else raf=requestAnimationFrame(frame)
  }
  async function play(indices, from, end, offset=0, mix) {
    stop(false)
    active=true
    pauseAll()
    const ticket=++run
    onState('loading')
    try {
      if (!context) {
        const Audio=window.AudioContext || window.webkitAudioContext
        try { context=new Audio({sampleRate:48000}) } catch { context=new Audio() }
        bus=context.createDynamicsCompressor()
        bus.threshold.value=-1
        bus.knee.value=0
        bus.ratio.value=16
        bus.attack.value=.003
        bus.release.value=.06
        bus.connect(context.destination)
      }
      const picture=mix?.video || 'media/demos/camera/camera-09-silent.mp4'
      if (video && video.getAttribute('src')!==picture) {
        video.muted=true
        video.src=picture
        video.preload='auto'
        video.load()
      }
      await context.resume()
      if (ticket!==run) return
      const clips=await Promise.all(indices.map(index=>load((mix?.audio||files)[index])))
      if (ticket!==run) return
      if (video) {
        video.currentTime=from
        video.playbackRate=1
        video.play().catch(()=>{ if (ticket===run) notify(ui().problem) })
      }
      const when=context.currentTime+.04
      start=when-from
      stopAt=end
      onState('playing')
      clips.forEach((buffer,i)=>{
        const index=indices[i]
        const node=context.createBufferSource()
        node.buffer=buffer
        const channel=context.createGain()
        channel.gain.value=levels[index]
        mix?.schedule(channel.gain,index,when,from)
        node.connect(channel).connect(bus)
        // Negative offsets advance the footsteps within the same ten-second scene.
        const delta=index===1?offset/24:0
        const wait=Math.max(0,delta-from)
        const cue=Math.max(0,from-delta)
        const length=Math.min(end-from-wait,buffer.duration-cue)
        if (length>0) {
          node.start(when+wait,cue,length)
          voices.push({index,node,channel})
        } else {
          node.disconnect()
          channel.disconnect()
        }
      })
      frame()
    } catch {
      if (ticket!==run || controller.signal.aborted) return
      stop()
      notify(ui().problem)
      onState('failed')
    }
  }
  function setLevels(next) {
    levels=next
    for(const { index,channel } of voices) channel.gain.setTargetAtTime(levels[index],context.currentTime,.009)
  }
  listen(document,'play',e=>{ if (e.target!==video) stop() },{capture:true})
  listen(document,'vault:dialog',()=>stop())
  listen(document,'visibilitychange',()=>{ if (document.hidden) stop() })
  listen(window,'pagehide',()=>stop())
  function dispose() {
    controller.abort()
    stop()
    unload(video)
    buffers.clear()
    bus?.disconnect()
    context?.close().catch(()=>{})
  }
  return { play, stop, get active(){return active}, setLevels, dispose }
}
