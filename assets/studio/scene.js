import * as T from '../vendor/three.module.min.js'
import { batch, clearLibrary, group, release } from './model.js'
import { locations, shell, building } from './architecture.js'
import { mediaLibrary } from './props.js'
import { preproduction } from './preproduction.js'
import { onset } from './onset.js'
import { sound } from './sound.js'
import { post } from './post.js'

const wings = [preproduction, onset, sound, post]
const clamp = T.MathUtils.clamp
const degrees = T.MathUtils.degToRad
const direction = new T.Vector3()
const waterLevel = -1.57

// Render the building from below the water line into a small reflection texture.
// Only its reflection is composited over the background plate.
function reflection() {
  const target = new T.WebGLRenderTarget(696, 388)
  const mirror = new T.PerspectiveCamera()
  const vp = new T.Matrix4()
  const water = new T.Mesh(new T.PlaneGeometry(68, 36), new T.ShaderMaterial({
    uniforms: { reflection: { value: target.texture }, vp: { value: vp } },
    transparent: true, depthWrite: false,
    vertexShader: `uniform mat4 vp;
      varying vec4 projected;
      varying vec3 world;
      void main() {
        vec4 p = modelMatrix * vec4(position, 1.);
        world = p.xyz;
        projected = vp * p;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `uniform sampler2D reflection;
      varying vec4 projected;
      varying vec3 world;
      void main() {
        vec2 uv = .5 * projected.xy / projected.w + .5;
        float wave = sin(world.z*27. + 2.*sin(world.x*.72+world.z*8.));
        float ridge = sin(world.z*63.5 + world.x*.8 + 3.4*wave);
        uv += vec2(.005*ridge,.009*wave+.006*ridge);
        vec4 s = texture2D(reflection, clamp(uv, .001, .999));
        float fade = smoothstep(-2., 2.5, world.z) * (1.-smoothstep(3.,14.,world.z));
        gl_FragColor = vec4(s.rgb*vec3(.51,.55,.63), fade * s.a * (.31+.085*ridge));
        #include <colorspace_fragment>
      }`,
  }))
  water.rotation.x = -Math.PI / 2
  water.position.set(0,waterLevel,10)
  return {
    water,
    draw(renderer,scene,camera,focus) {
      mirror.copy(camera)
      mirror.position.y = 2*waterLevel-camera.position.y
      mirror.lookAt(focus.x,2*waterLevel-focus.y,focus.z)
      mirror.updateMatrixWorld()
      vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
      water.visible = false
      renderer.setRenderTarget(target)
      renderer.render(scene,mirror)
      renderer.setRenderTarget(null)
      water.visible = true
    },
    dispose() { target.dispose(); water.material.dispose(); water.geometry.dispose() },
  }
}

// A brief dissolve leaves just the chosen miniature lit on its own. Room layers
// share the lights and shadows, and use the same renderer and depth buffer.
function dissolve() {
  const screen = new T.Scene()
  const lens = new T.OrthographicCamera(-1,1,1,-1,0,1)
  const mat = new T.MeshBasicMaterial({
    transparent:true, depthWrite:false, depthTest:false, blending:T.CustomBlending,
    blendSrc:T.ZeroFactor, blendDst:T.OneMinusSrcAlphaFactor,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2,2),mat)
  screen.add(quad)
  return {
    draw(renderer,fade) {
      mat.opacity = fade
      renderer.render(screen,lens)
    },
    dispose() { mat.dispose(); quad.geometry.dispose() },
  }
}

// The mixing booth consumes the very same silent decoder as the accessible monitor.
// Repaint only when a video frame is presented, releasing the GPU image on exit.
function watchPicture(video, show, invalidate) {
  const texture = new T.VideoTexture(video)
  texture.colorSpace = T.SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  const screen = new T.MeshBasicMaterial({ map:texture,toneMapped:false })
  const listeners = new AbortController()
  let pending = 0
  function paint(){
    if (video.readyState < 2) return
    texture.needsUpdate = true
    show(screen)
    invalidate()
  }
  function follow(){
    pending=0
    paint()
    if (!video.paused && !video.ended) request()
  }
  function request() {
    if (pending) return
    pending = video.requestVideoFrameCallback ? video.requestVideoFrameCallback(follow) : requestAnimationFrame(follow)
  }
  video.addEventListener('playing',request,{signal:listeners.signal})
  video.addEventListener('seeked',paint,{signal:listeners.signal})
  if (!video.paused) request()
  return () => {
    listeners.abort()
    if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(pending)
    else cancelAnimationFrame(pending)
    show(null)
    screen.dispose()
    texture.dispose()
  }
}

export function createStage(host, onEnter, onAction, onFallback) {
  const canvas = host.querySelector('canvas')
  const mobile = () => host.clientWidth < 830
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const gl = canvas.getContext('webgl2', { alpha:true, antialias:true, powerPreference:'high-performance' })
  if (!gl) throw Error('WebGL 2 unavailable')
  const renderer = new T.WebGLRenderer({ canvas, context:gl, antialias:true, alpha:true })
  const small = (navigator.deviceMemory || 8) < 4 || (navigator.hardwareConcurrency || 8) <= 4
  renderer.setClearColor(0,0)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.shadowMap.enabled = !small
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(32,1,.15,120)
  scene.add(new T.HemisphereLight(0xe7f1ff,0x9eaea6,.75))
  const key = new T.DirectionalLight(0xffe3c4,2.15)
  key.position.set(-8,11,16)
  key.castShadow = true
  key.shadow.mapSize.set(1536,1536)
  Object.assign(key.shadow.camera,{ left:-15, right:15, bottom:-12, top:15, near:.5, far:50 })
  key.shadow.normalBias = .022
  key.shadow.bias = -.0002
  scene.add(key)
  const rim = new T.DirectionalLight(0x96c5e5,2.28)
  rim.position.set(5,12,-11)
  scene.add(rim)

  scene.traverse(node => { if (node.isLight) node.layers.enableAll() })
  const fade = dissolve()
  const facade = group(scene)
  building(facade)
  batch(facade)
  const mirror = small ? null : reflection()
  if (mirror) scene.add(mirror.water)
  const focus = new T.Vector3()
  const vector = new T.Vector3()
  const click = new T.Raycaster()
  const pointer = new T.Vector2()
  const controls = new AbortController()
  const listen = (el, name, fn) => el.addEventListener(name, fn, {signal:controls.signal})
  const media = mediaLibrary(invalidate)
  let wing = -1, selected = -1, variants, rooms = [], markers, action, gesture
  let frame = 0, disposed = false, transition, stale = true
  let isolate = -1, unwatch
  let pose = { x:0, y:5.04, z:0, yaw:.18, pitch:.153, zoom:0 }

  function mount(next) {
    rooms.forEach(entry => release(entry.root))
    wing = next
    rooms = wings[wing].map((build, i) => {
      const root = group(scene,...locations[i])
      const lamp = shell(root,i+wing*4)
      const model = build(root,media,lamp)
      model.update(variants[i])
      batch(root)
      root.traverse(node => { if (node.isLight) node.layers.enableAll(); else node.layers.enable(i+1) })
      return { root, center:new T.Vector3(...locations[i]), model, target:new T.Vector3(...model.target) }
    })
    renderer.shadowMap.needsUpdate = true
  }

  function setView(nextWing,index,values) {
    unwatch?.()
    unwatch = null
    variants = values
    const first = wing === -1
    if (wing !== nextWing) mount(nextWing)
    const moving = selected !== index
    const switching = selected >= 0 && index >= 0 && moving
    selected = index
    if (!switching && index >= 0) isolate = index
    markers = Array.from(host.querySelectorAll('[data-marker]'))
    action = host.querySelector('.hotspot')
    const entry = rooms[selected]
    const monitor = host.parentElement.querySelector('.monitor-video')
    if (entry?.model.picture && monitor) unwatch = watchPicture(monitor,entry.model.picture,invalidate)
    const end = entry
      ? { x:entry.center.x, y:entry.center.y + 2.12, z:entry.center.z,
          yaw:index%2 ? -.13 : .13, pitch:.16, zoom:1 }
      : { x:0,y:5.04,z:0, yaw:.165, pitch:.158, zoom:0 }
    moveTo(end, (first || !moving) ? 0 : switching ? 680 : 820)
    if (transition) transition.switching = switching
    else isolate = index
  }

  function moveTo(end, duration) {
    if (reduced.matches || !duration) {
      pose = end
      transition = null
    } else transition = { from:{ ...pose }, to:end, start:performance.now(), duration }
    invalidate()
  }
  function invalidate() {
    stale = true
    if (!frame && !disposed && !document.hidden && !document.querySelector('dialog[open]')) {
      frame = requestAnimationFrame(draw)
    }
  }
  const dialogObserver = new MutationObserver(invalidate)
  dialogObserver.observe(document.getElementById('panel'), { attributeFilter:['open'] })
  const resize = new ResizeObserver(() => {
    const w=host.clientWidth,h=host.clientHeight
    if (!w || !h || disposed) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,small ? 1 : 1.8,Math.sqrt(3000000 / (w*h))))
    renderer.setSize(w,h,false)
    invalidate()
  })
  resize.observe(host)

  function place(el, parent, point) {
    if (!el) return
    vector.copy(point).applyMatrix4(parent.matrixWorld).project(camera)
    el.style.left = ((vector.x+1)*50).toFixed(3)+'%'
    el.style.top = ((1-vector.y)*50).toFixed(3)+'%'
  }
  const marker = new T.Vector3(0,.1,2.74)
  function draw(now) {
    frame = 0
    if (disposed || document.hidden || document.querySelector('dialog[open]') || !stale || !rooms.length) return
    stale = false
    if (transition) {
      const t = clamp((now-transition.start)/transition.duration,0,1)
      const delta = t*t*t*(t*(t*6-15)+10)
      for(const key in pose) pose[key] = T.MathUtils.lerp(transition.from[key],transition.to[key],delta)
      if (transition.switching) {
        pose.zoom = 1-.67*Math.sin(Math.PI*delta)
        if (t >= .5) isolate = selected
      }
      if (t < 1) invalidate()
      else transition = null
    }
    const {x,y,z,yaw,pitch,zoom} = pose
    const w=host.clientWidth,h=host.clientHeight
    if (!w || !h) return
    const panel = host.parentElement.querySelector('.workbench')
    const shift = mobile() || !panel ? 0 : Math.min(w*.50, (panel.offsetWidth || w*.35) + w*.030)
    const usable = w-shift
    const overview = Math.max(8.12, (mobile() ? 10.84 : 12.56)*h/w)
    const interior = Math.max(mobile() ? 2.89 : 3.28, (mobile() ? 4.89 : 5.17)*h/usable)
    const distance = (overview*(1-zoom)+interior*zoom)/Math.tan(degrees(camera.fov)*.5) + 1.42
    focus.set(x,y,z)
    camera.setViewOffset(w,h,(document.dir === 'rtl' ? -1:1)*shift*.5*zoom,0,w,h)
    camera.position.copy(focus).addScaledVector(
      direction.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)),distance)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    if (mirror) {
      mirror.water.visible = zoom < .63
      if (mirror.water.visible) mirror.draw(renderer,scene,camera,focus)
    }
    const amount = T.MathUtils.smoothstep(zoom,.24,.82)
    if (amount < 1) renderer.render(scene,camera)
    if (amount > 0 && isolate >= 0) {
      if (amount < 1) {
        renderer.autoClear = false
        fade.draw(renderer,amount)
        renderer.clearDepth()
      }
      camera.layers.set(isolate + 1)
      renderer.render(scene,camera)
      camera.layers.set(0)
      renderer.autoClear = true
    }
    rooms.forEach((room,i)=>place(markers[i],room.root,marker))
    if (selected >= 0) place(action, rooms[selected].root, rooms[selected].target)
    host.classList.toggle('in-motion',!!transition)
    host.classList.add('drawn')
  }

  function hit(event) {
    const rect = canvas.getBoundingClientRect()
    pointer.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height)
    click.setFromCamera(pointer,camera)
    let nearest = null, dist = Infinity
    rooms.forEach((entry,i) => {
      if (selected>=0 && selected!==i) return
      const box = new T.Box3(
        new T.Vector3(-4.15, .01, -2.44).add(entry.center),
        new T.Vector3(4.15,4.41,2.64).add(entry.center))
      const pt = click.ray.intersectBox(box,new T.Vector3())
      if (pt && pt.distanceTo(camera.position)<dist) { dist=pt.distanceTo(camera.position); nearest=i }
    })
    return nearest
  }

  listen(canvas,'pointerdown',e => {
    if (e.button !== 0 || !e.isPrimary || transition) return
    transition = null
    gesture = { x:e.clientX, y:e.clientY, yaw:pose.yaw, pitch:pose.pitch, id:e.pointerId, moved:false }
    canvas.setPointerCapture(e.pointerId)
  })
  listen(canvas,'pointermove',e => {
    if (!gesture) {
      canvas.style.cursor = hit(e) === null ? 'grab' : 'pointer'
      return
    }
    if (gesture.id !== e.pointerId) return
    const dx = e.clientX-gesture.x, dy=e.clientY-gesture.y
    if (Math.hypot(dx,dy) < 5 && !gesture.moved) return
    gesture.moved=true
    canvas.style.cursor='grabbing'
    pose.yaw=clamp(gesture.yaw-dx*.006,-.50,.50)
    pose.pitch=clamp(gesture.pitch+dy*.004,.018,.34)
    invalidate()
  })
  listen(canvas,'pointerup',e=>{
    if (!gesture || gesture.id !== e.pointerId) return
    const moved=gesture.moved
    gesture=null
    canvas.style.cursor='grab'
    if (moved) return
    const index=hit(e)
    if (index === null) return
    if (selected === index) onAction()
    else onEnter(wing*4+index)
  })
  listen(canvas,'pointercancel',()=>{ gesture=null })
  listen(canvas,'webglcontextlost',e=>{ e.preventDefault(); if (!disposed) onFallback() })
  listen(document,'visibilitychange',invalidate)

  function update(value) {
    rooms[selected]?.model.update(value)
    renderer.shadowMap.needsUpdate = true
    invalidate()
  }
  function rotate(amount) {
    if (transition && 'switching' in transition) return
    const yaw = amount ? clamp(pose.yaw+.16*amount,-.50,.50) : selected<0 ? .165 : .07
    moveTo({ ...pose, yaw, pitch:amount ? pose.pitch : .16 }, 335)
  }
  function dispose() {
    disposed=true
    unwatch?.()
    cancelAnimationFrame(frame)
    controls.abort()
    resize.disconnect()
    dialogObserver.disconnect()
    fade.dispose()
    mirror?.dispose()
    key.shadow.dispose()
    release(facade)
    rooms.forEach(entry => release(entry.root))
    media.clear()
    clearLibrary()
    renderer.dispose()
    if (!gl.isContextLost()) renderer.forceContextLoss()
  }
  return { setView, update, rotate, dispose }
}
