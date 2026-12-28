import * as T from '../vendor/three.module.min.js'
import { PI, colors as C, box, ball, rod, ring, cylinder, disc, group, joint, lit, metal,
  sheet, mapped, glow, softShadow, seeded } from './model.js'

const iron = metal(0x293542)
const brass = metal(C.brass)
const light = lit(C.glow)
const black = 0x101a20

// Image planes remain addressable so the easel, monitors and projector can switch plates.
export function mediaLibrary(invalidate) {
  const loader = new T.TextureLoader()
  const surfaces = new Map()
  function load(url) {
    if (!surfaces.has(url)) {
      const map = loader.load(url, invalidate)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      surfaces.set(url, new T.MeshBasicMaterial({ map, toneMapped: false }))
    }
    return surfaces.get(url)
  }
  function image(parent,x,y,z,w,h,url,edge = C.walnut) {
    if (edge) box(parent,x,y,z-.055,w+.13,h+.13,.10,edge)
    const face = sheet(parent,x,y,z+.008,w,h,load(url))
    face.userData.live = true
    return next => { face.material = next?.isMaterial ? next : load(next || url) }
  }
  function clear() {
    surfaces.forEach(s => { s.map.dispose(); s.dispose() })
    surfaces.clear()
  }
  return { image, clear }
}
export const still = number => `media/thumbs/style_${String(number).padStart(2,'0')}.jpg`
export const plate = name => `media/fivestars/${name}.jpg`

export function rug(g,x,z,w,d,tint = 0x813730) {
  const woven = mapped('rug' + tint, 512,256,(c,w,h) => {
    c.fillStyle = '#' + tint.toString(16)
    c.fillRect(0,0,w,h)
    c.strokeStyle = '#d59958'
    for(const i of [7,13,28,32]) c.strokeRect(i,i,w-i*2,h-2*i)
    const rng = seeded(447)
    for(let j=0; j<5;j++) for(let i=0;i<11;i++){
      c.save()
      c.translate(62+i*39,52+j*38)
      c.rotate(PI*.25)
      c.fillStyle = rng()>.5?'#804333':'#ab7547'
      c.fillRect(-8,-8,16,16)
      c.strokeRect(-12,-12,24,24)
      c.restore()
    }
  })
  sheet(g,x,.009,z,w,d,woven).rotation.x = -PI/2
}
export function desk(g,x,z,w=3.4,d=1.4,h=.94,wood=C.oak) {
  const p = group(g,x,0,z)
  softShadow(p,0,.013,0,w*1.35,d*1.42)
  box(p,0,h-.09,0,w,.18,d,wood)
  box(p,0,h-.23,0,w*.94,.13,d*.89,C.walnut)
  for(const s of [-1,1]) {
    for(const t of [-1,1]){
      const u = s*(w*.5-.15), v = t*(d*.5-.14)
      box(p,u,h*.45,v,.12,h*.9,.12,iron)
      box(p,u,.085,v,.14,.13,.14,brass)
    }
    box(p,s*(w*.5-.15),.26,0,.1,.11,d*.83,iron)
  }
  box(p,0,.27,-d*.26,w*.93,.12,.13,iron)
  return group(p,0,h,0)
}
export function chair(g,x,z,yaw=0,shade=C.teal) {
  const p = group(g,x,0,z,yaw)
  softShadow(p,0,.03,0,1.35,1.22)
  cylinder(p,0,.33,0,.073,.53,iron)
  cylinder(p,0,.085,0,.17,.09,brass)
  for(let i=0;i<5;i++) {
    const side = group(p,0,0,0,i*PI*.4)
    rod(side,[0,.13,0],[.4,.09,0],.032,iron)
    disc(side,.38,.07,0,.065,.05,black)
  }
  ball(p,0,.64,.02,.91,.19,.82,shade)
  for(const s of [-1,1]) rod(p,[s*.24,.52,-.18],[s*.27,1.23,-.41],.026,brass)
  box(p,0,1.13,-.37,.79,.51,.17,shade).rotation.x = -.15
  for(const s of [-1,1]) disc(p,s*.29,1.14,-.28,.027,.02,C.brass)
}
export function stool(g,x,z) {
  const p = group(g,x,0,z)
  softShadow(p,0,.015,0,1.22,1.11)
  cylinder(p,0,.9,0,.36,.12,C.oak)
  for(let i=0;i<3;i++){
    const leg = group(p,0,0,0,i*PI*2/3)
    rod(leg,[.34,.04,0],[.21,.85,0],.045,C.wood)
  }
  ring(p,0,.29,0,.29,.025,brass).rotation.x = PI/2
}
export function lamp(g,x,y,z,yaw=0,shade=C.teal) {
  const p = group(g,x,y,z,yaw)
  cylinder(p,0,.05,0,.235,.09,brass,.85)
  rod(p,[0,.06,0],[-.20,.66,0],.036,iron)
  rod(p,[-.20,.66,0],[.19,1.08,0],.036,iron)
  for(const [a,b] of [[-.20,.66],[.19,1.08]]) disc(p,a,b,0,.072,.084,brass)
  const hood = group(p,.28,.92,0)
  hood.rotation.z = .52
  cylinder(hood,0,0,0,.32,.32,metal(shade),.42)
  cylinder(hood,0,-.165,0,.306,.018,light)
  ball(hood,0,-.19,0,.16,.16,.16,light)
  glow(hood,0,-.23,.075,1.25,C.warm,.65)
}
export function books(g,x,y,z,count=8,scale=1) {
  const p = group(g,x,y,z)
  p.scale.setScalar(scale)
  const rng = seeded(count*17)
  const jackets=[C.wood,C.red,C.teal,C.ivory,C.walnut,C.amber,C.blue]
  for(let i=0;i<count;i++){
    const h=.36+.23*rng(), ax=i*.142
    box(p,ax,h/2,0,.135,h,.35,jackets[Math.floor(rng()*jackets.length)])
    for(const v of [.12,.76]) box(p,ax,v*h,.177,.13,.015,.01,C.brass)
  }
}
export function shelves(g, x,z, count=3) {
  const p = group(g,x,0,z)
  const w=1.6
  softShadow(p,0,0,0,2.33,1.48)
  for(const s of [-1,1]) box(p,s*w/2,1.7,0,.1,3.4,.58,C.walnut)
  for(let i=0;i<=4;i++){
    const y=.1+i*.81
    box(p,0,y,0,w,.083,.54,C.oak)
    if(i===0 || i===3) {
      for(let j=0;j<2;j++) {
        box(p,j*.73-.36,y+.29,0,.69,.5,.5,C.wood)
        box(p,j*.73-.36,y+.31,.253,.22,.086,.025,C.ivory)
      }
    }
    if(i===1 || i===2) books(p,-.67,y+.05,.01,10-i,1.03)
  }
  if(count===3) plant(p,-.31,3.38,0,.53)
}
export function plant(g,x,y,z,s=1) {
  const p = group(g,x,y,z)
  p.scale.setScalar(s)
  softShadow(p,0,0,0,.97,.81)
  cylinder(p,0,.28,0,.25,.54,C.copper,1.33)
  cylinder(p,0,.51,0,.36,.092,C.oak)
  cylinder(p,0,.56,0,.28,.036,C.walnut)
  const rng = seeded(417)
  for(let i=0;i<10;i++){
    const stem = group(p,0,.54,0,i*2.37)
    const h=.44+rng()*1.02
    const d=.11+rng()*.45
    const green=[0x305d46,0x45694b,0x6e8b56][i%3]
    rod(stem,[0,0,0],[d,h,0],.012,green)
    ball(stem,d,h,0,.23,.54,.08,green).rotation.z = -.4-d
  }
}
export function deskObjects(g,x,y,z) {
  const p=group(g,x,y,z,-.27)
  for(let i=0;i<4;i++) box(p,0,i*.018+.009,.12,.39,.018,.58,i%2 ? C.ivory:0xc8bca2).rotation.y = i*.08
  rod(p,[-.13,.09,.23],[.19,.09,-.04],.013,C.red)
  cylinder(p,.41,.14,-.14,.105,.28,C.ivory)
  cylinder(p,.41,.284,-.14,.094,.012,C.walnut)
  ring(p,.51,.155,-.14,.068,.014,C.ivory)
}
export function paneling(g, style='acoustic') {
  for (let side of [-1,1]) for(let i=0;i<8;i++) {
    const z=-2.02+i*.57
    box(g,side*4.03,2.26,z,.16,3.76,.49,i%2?C.ink:C.charcoal)
  }
  if(style==='acoustic') for (let n=-18;n<=18;n++) {
    box(g,n*.219,2.31,-2.30,.144,3.78,.17,n%2?C.walnut:C.wood)
  }
}
export function spotlight(g, x,y,z, yaw=0, pitch=.1, color=C.warm) {
  const p = group(g,x,0,z,yaw)
  stand(p,y)
  const head = group(p,0,y,0)
  head.rotation.x=pitch
  disc(head,0,0,0,.41,.75,iron)
  disc(head,0,0,-.40,.32,.15,black)
  disc(head,0,0,.401,.45,.075,black)
  disc(head,0,0,.45,.34,.045,lit(color))
  ring(head,0,0,.468,.34,.025,brass)
  for(let i=0;i<4;i++){
    const flap = group(head)
    flap.rotation.z = i*.5*PI
    box(flap,0,.504,.66,.59,.05,.49,C.ink).rotation.x = -.52
  }
  glow(head,0,0,.54,1.90,color,.70)
  return head
}
export function stand(g,h) {
  for(let i=0;i<3;i++){
    const p = group(g,0,0,0,i*2*PI/3)
    rod(p,[.56,.035,0],[0,h*.34,0],.038,iron)
    rod(p,[.39,h*.1,0],[0,h*.14,0],.017,metal(C.nickel))
    ball(p,.56,.046,0,.127,.082,.086,black)
  }
  cylinder(g,0,h*.55,0,.042,h*.85,iron)
  cylinder(g,0,h*.75,0,.066,.12,brass)
  softShadow(g,0,.012,0,1.4,1)
}
export function robot(g,x,y,z,s=1,tint=C.amber) {
  const p = joint(g,x,y,z)
  p.scale.setScalar(s)
  const legs = []
  for (const a of [-1,1]){
    const leg=joint(p,a*.19,.57,0)
    rod(leg,[0,-.48,0],[0,0,0],.095,iron)
    box(leg,0,-.49,.058,.26,.17,.42,tint)
    disc(leg,0,-.28,.08,.086,.07,brass)
    legs.push(leg)
    const arm=group(p,a*.45,1.14,0)
    arm.rotation.z = a*.15
    ball(arm,0,0,0,.25,.25,.25,brass)
    cylinder(arm,0,-.25,0,.11,.40,tint)
    ball(arm,0,-.54,0,.24,.24,.27,iron)
  }
  box(p,0,.88,0,.76,.79,.58,tint)
  box(p,0,.88,.31,.51,.40,.064,iron)
  for(let i=0;i<3;i++) box(p,0,.76+.085*i,.344,.35,.023,.018,C.metal)
  cylinder(p,0,1.35,0,.125,.24,brass)
  const head=joint(p,0,1.70,0)
  box(head,0,0,0,.93,.61,.64,tint)
  box(head,0,.02,.337,.77,.40,.065,black)
  for (const a of [-1,1]) {
    ball(head,a*.18,.03,.386,.082,.15,.045,lit(C.ice))
    ball(head,a*.473,0,0,.15,.33,.34,iron)
  }
  rod(head,[.27,.30,0],[.32,.53,0],.02,iron)
  ball(head,.32,.53,0,.12,.12,.12,lit(C.vermilion))
  return { p, head, legs }
}

export function monitor(g,x,y,z,w,h,face) {
  const p = group(g, x,y,z)
  box(p,0,0,-.08,w+.21,h+.21,.2,black)
  box(p,0,0,.036,w+.07,h+.07,.04,iron)
  const screen = sheet(p,0,0,.06,w,h,face)
  screen.userData.live = true
  box(p,w*.42,-h/2-.065,.027,.085,.022,.02,lit(C.ice))
  box(p,0,-h/2-.18,-.09,.22,.38,.19,iron)
  box(p,0,-h/2-.37,-.04,w*.5,.055,.49,iron)
  return screen
}
export function speaker(g,x,y,z,scale=1) {
  const p=group(g,x,y,z)
  p.scale.setScalar(scale)
  box(p,0,.65,0,.74,1.30,.64,C.ink)
  for (const [r,offset] of [[.12,1.02],[.28,.42]]) {
    disc(p,0,offset,.33,r,.06,black)
    ring(p,0,offset,.37,r*.85,.018,C.metal)
    disc(p,0,offset,.38,r*.65,.038,0x41484e,.46)
    ball(p,0,offset,.40,r*.51,r*.51,r*.23,black)
  }
}
export function spool(g,x,y,z,r) {
  const p = joint(g,x,y,z)
  disc(p,0,0,0,r,.12,metal(0x9e9b8f),1,40)
  disc(p,0,0,.086,r*.15,.09,brass)
  for(let i=0;i<6;i++) {
    const a = i*PI/3
    disc(p,Math.cos(a)*r*.60,Math.sin(a)*r*.60,.064,r*.23,.018,C.ink)
  }
  ring(p,0,0,.063,r*.94,.017,C.ivory)
  return p
}
