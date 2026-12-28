import * as T from '../vendor/three.module.min.js'
import { PI, colors as C, seeded, group, joint, box, ball, rod, ring, cylinder, disc, sheet,
  lit, metal, glow, point, softShadow, mapped } from './model.js'

const dark = 0x172831
const trim = metal(0x465762)
const gold = metal(0xb49367)
const warm = lit(0xffcd88)

export const locations = [[-4.26, 4.64, -.2], [4.26, 4.64, -.2], [-4.26, 0, .22], [4.26, 0, .22]]
const schemes = [
  [0x456361,0x80503a,0xffc080], [0xc1a984,0x9a6344,0xffd4a2],
  [0x435465,0x704735,0xffb575], [0x874335,0x533739,0xffc796],
  [0x253646,0x47505a,0xc1dbf1], [0x764231,0x6f4232,0xffb05a],
  [0x50222a,0x85583f,0xffb686], [0x284249,0x213238,0x79c1cd],
  [0x34313d,0x714638,0xffbc7e], [0x5c6d63,0x92573f,0xf2c392],
  [0x6b3929,0x87472c,0xffca80], [0x243b45,0x41494b,0x9be1f7],
  [0x28575a,0x754331,0xf7b87a], [0x4f434b,0x64392f,0xfab189],
  [0x292f3b,0x28343b,0xb4cafe], [0x5e2426,0x74342f,0xffb269],
]

function plank(key, base, vertical) {
  const rng = seeded(base)
  return mapped(key + base, 768, 448, (c,w,h) => {
    c.fillStyle = '#' + base.toString(16).padStart(6,'0')
    c.fillRect(0,0,w,h)
    if (vertical) {
      for (let col=0; col<18; col++) {
        c.fillStyle = 'rgba(0,0,0,.18)'
        c.fillRect(col*w/18,0,1.4,h)
      }
    } else {
      for (let row=0; row<18; row++) {
        const y = row*h/18
        c.fillStyle = 'rgba(0,0,0,.48)'
        c.fillRect(0,y,w,1.25)
        for (let x= -rng()*150; x<w; x+=190) {
          c.fillStyle = 'rgba(20,8,0,'+rng()*.17+')'
          c.fillRect(x,y,190,h/18)
          c.fillStyle = 'rgba(0,0,0,.33)'
          c.fillRect(x,y,1,h/18)
        }
      }
    }
    for (let i=0;i<4600;i++) {
      c.fillStyle = rng() < .48 ? 'rgba(0,0,0,.05)' : 'rgba(255,220,195,.05)'
      c.fillRect(rng()*w,rng()*h,vertical?1:rng()*48,vertical?rng()*20:1)
    }
    const radial = c.createRadialGradient(400,230,10,400,230,455)
    radial.addColorStop(0, 'rgba(17,10,9,0)')
    radial.addColorStop(.65,'rgba(15,8,12,.08)')
    radial.addColorStop(1,'rgba(6,9,14,.60)')
    c.fillStyle = radial
    c.fillRect(0,0,w,h)
  })
}
export function windowPane(g, x, y, w, h, shade = false) {
  const color = mapped('dawn',384,256,(c,w,h) => {
    const twilight = c.createLinearGradient(0,0,0,h)
    twilight.addColorStop(0,'#3f7995')
    twilight.addColorStop(.71,'#b7cfc4')
    twilight.addColorStop(.72,'#457084')
    twilight.addColorStop(1,'#193747')
    c.fillStyle = twilight
    c.fillRect(0,0,w,h)
    const rng = seeded(24)
    c.fillStyle = '#203b49'
    c.beginPath()
    c.moveTo(0,170)
    for(let i=0;i<=w;i+=7) c.lineTo(i,163-Math.sin(i/46)*10-rng()*7)
    c.lineTo(w,184)
    c.lineTo(0,184)
    c.fill()
  }, true)
  box(g,x,y,-2.25,w+.15,h+.15,.15,dark)
  sheet(g,x,y,-2.164,w,h,color)
  for(let i=0;i<=4;i++) box(g,x+(i/4-.5)*w,y,-2.13,.048,h,.065,dark)
  for(let i=0;i<=2;i++) box(g,x,y+(i/2-.5)*h,-2.13,w,.045,.06,dark)
  box(g,x,y-h*.5,-2.08,w+.24,.1,.32,C.oak)
  if(shade) for(let i=1;i<8;i++) box(g,x,y+h/2-i*.118,-2.056,w+.05,.057,.11,C.walnut).rotation.x = -.4
}

export function shell(g, index) {
  const [wall,floor,light] = schemes[index]
  const side = index % 2 ? 1 : -1
  box(g,0,-.145,0,8.56,.28,5.23,dark)
  const floorBoard = sheet(g,0,0,0,8.48,5.12,plank('floor',floor,false))
  floorBoard.rotation.x = -PI/2
  box(g,0,2.23,-2.56,8.5,4.55,.27,wall)
  sheet(g,0,2.23,-2.405,8.47,4.46,plank('wall',wall,true))
  box(g,0,.18,-2.355,8.42,.36,.15,C.walnut)
  box(g,0,4.24,-2.315,8.42,.24,.18,dark)
  for (const s of [-1,1]) {
    box(g,s*4.19,2.155,.02,.14,4.38,5.15,wall)
    box(g,s*4.09,.15,.02,.09,.3,5.06,C.walnut)
    for(let j=0;j<4;j++) box(g,s*4.06,2.22,-2.32+j*1.58,.105,4.3,.09,trim)
    box(g,s*4.17,2.15,2.57,.205,4.47,.25,dark)
    box(g,s*4.18,2.15,2.705,.09,4.47,.04,trim)
  }
  for (const z of [-1.9,.08,2.15]) box(g,0,4.23,z,8.45,.22,.23,dark)
  box(g,0,4.41,0,8.5,.14,5.15,dark)
  box(g,0,-.125,2.6,8.54,.35,.22,metal(dark))
  box(g,0,.048,2.63,8.46,.036,.23,gold)
  box(g,0,-.26,2.723,8.46,.028,.04,metal(C.brass))
  for (let j=0; j<4;j++) box(g, -3.85+j*2.57,-.115,2.716,.05,.14,.026,C.metal)
  // Pools of warm practical light give each stage a different colour temperature.
  const lamp = point(g,side*.95,3.34,.78,light,32,7.15)
  if (![4,5,6,7,15].includes(index)) {
    const p = group(g,side*1.78,4.17,.16)
    rod(p,[0,0,0],[0,-.47,0],.023,dark)
    cylinder(p,0,-.52,0,.104,.20,gold)
    cylinder(p,0,-.72,0,.50,.29,metal(C.charcoal),.28)
    cylinder(p,0,-.872,0,.47,.03,lit(light))
    ball(p,0,-.90,0,.28,.26,.28,lit(C.glow))
    glow(p,0,-.98,.19,3,light,.65)
  } else {
    for(const s of [-1,1]) {
      const p = group(g,s*2.1,4.10,.45,-s*.20)
      box(p,0,-.10,0,.125,.3,.16,trim)
      const lamp = group(p,0,-.32,0)
      lamp.rotation.x = .85
      disc(lamp,0,0,0,.26,.46,C.ink)
      disc(lamp,0,0,.25,.23,.06,lit(light))
      glow(lamp,0,0,.29,1.85,light)
    }
  }
  return lamp
}
function stairs(g, x, dir) {
  const rail = metal(C.metal)
  const stair = group(g, x, -.6, 1.8)
  for (let i=0;i<7;i++) {
    box(stair,dir*i*.31,i*.18,0,.36,.12,1.1,trim)
    for (const s of [-1,1]) if(i%2 === 0) cylinder(stair,dir*i*.31,i*.18+.39,s*.5,.03,.83,rail)
  }
  for (const s of [-1,1]) {
    rod(stair,[0,.81,s*.5],[dir*1.87,1.9,s*.5],.042,rail)
    rod(stair,[0,-.1,s*.5],[dir*1.87,.99,s*.5],.065,rail)
  }
}

function beacon(g,x,y,z) {
  const p = group(g,x,y,z)
  cylinder(p,0,.35,0,.39,.74,trim,.84)
  cylinder(p,0,.74,0,.53,.095,gold)
  cylinder(p,0,1.02,0,.36,.5,warm)
  for(let i=0;i<6;i++){
    const a = i*PI/3
    cylinder(p,.39*Math.cos(a),1.01,.39*Math.sin(a),.028,.51,dark)
  }
  cylinder(p,0,1.35,0,.56,.26,dark,.16)
  cylinder(p,0,1.6,0,.035,.26,gold)
  glow(p,0,1.04,.46,3.8,0xff8c4b,.86)
}
function flag(g) {
  const mast = group(g,6.75,9.43,-.1)
  cylinder(mast,0,1.18,0,.048,2.58,trim)
  ball(mast,0,2.49,0,.17,.17,.17,gold)
  const fabric = new T.PlaneGeometry(2.3,.94,26,6)
  const pos = fabric.attributes.position
  for(let i=0;i<pos.count;i++) {
    const t = (pos.getX(i)+1.15)/2.3
    pos.setZ(i,Math.sin(t*9)*.24*t)
    pos.setY(i,pos.getY(i)*(1-.50*t)+t*t*.21-Math.sin(t*4)*.07)
  }
  fabric.computeVertexNormals()
  const cloth = new T.Mesh(fabric,new T.MeshStandardMaterial({color:0xd54431,roughness:.8,side:T.DoubleSide}))
  cloth.position.set(1.17,1.90,0)
  cloth.userData = { owned:true, privateGeometry:true, live:true }
  mast.add(cloth)
}

export function building(g) {
  // Salt-dark supports, a timber jetty and brass handrails.
  box(g,0,-.53,.08,19.9,.51,6.4,0x17272e)
  box(g,0,-.31,.08,20.12,.11,6.63,trim)
  box(g,0,-.50,3.38,20.04,.04,.08,gold)
  for(let i=0;i<9;i++){
    const x = (i-4)*2.36
    for(const z of [2.87,-2.85]){
      cylinder(g,x,-1.18,z,.235,1.28,dark)
      cylinder(g,x,-.88,z,.31,.19,trim)
      cylinder(g,x,-1.38,z,.28,.09,gold)
      if(i<8) rod(g,[x,-1.55,z],[x+2.32,-.70,z],.09,dark)
    }
  }
  for (const s of [-1,1]) {
    box(g,s*8.56,4.5,-.15,.36,9.48,5.5,dark)
    box(g,s*8.56,4.52,2.63,.32,9.51,.3,trim)
    for(let i=0;i<18;i++) box(g,s*8.76,4.53,-2.71+i*.30,.04,9.5,.062,trim)
    for(let i=0;i<2;i++){
      const y = i*4.64
      box(g,s*8.63,y+2.23,2.87,.32,.92,.15,0x1d2930)
      box(g,s*8.63,y+2.23,2.97,.12,.56,.05,warm)
      glow(g,s*8.63,y+2.23,3,2.35,C.warm,.62)
    }
    for(let j=0;j<2;j++) cylinder(g,s*9.41,-.18,1.73-j*4.02,.18,.33,trim)
    for(let i=0;i<3;i++) box(g,s*8.7,-.19,1.18-i*.88,.75,.09,.62,0x4e5f63)
    const left = s < 0
    if(left) {
      cylinder(g,-9.03,4.48,-1.23,.14,9.40,trim)
      for(let i=0;i<6;i++) cylinder(g,-9.03,.3+i*1.61,-1.23,.19,.095,gold)
    }
  }
  box(g,0,4.44,2.72,17.54,.41,.29,dark)
  box(g,0,4.68,2.716,17.52,.044,.37,gold)
  box(g,0,4.43,2.88,17.5,.052,.016,trim)
  box(g,0,4.48,2.63,.22,9.3,.36,trim)
  box(g,0,4.48,2.825,.055,9.3,.022,gold)
  for (const s of [-1,1]) {
    for (const y of [0,4.64,9.1]) box(g,s*8.58,y,2.8,.52,.28,.35,dark)
    for (let i=0;i<4;i++) {
      const x = s*(5.5+i*1.2)
      cylinder(g,x,.15,3.32,.028,.79,trim)
    }
    for(const h of [.12,.49]) rod(g,[s*5.5,h,3.32],[s*9.1,h,3.32],.026,gold)
    ring(g,s*7.31,.04,3.43,.34,.092,0xd65332)
    for(const angle of [0,PI/2,PI,PI*1.5]){
      box(g,s*7.31+Math.cos(angle)*.34,.04+Math.sin(angle)*.34,3.455,.18,.135,.16,C.ivory).rotation.z = angle
    }
  }
  // Long, low roof with north-facing corrugated skylights.
  box(g,0,9.19,-.18,18,.39,5.83,trim)
  box(g,0,9.38,-.12,18.36,.12,6.14,0x233239)
  box(g,0,9.27,2.98,18.23,.065,.08,gold)
  box(g,0,9.08,2.85,17.84,.046,.32,warm)
  for(let k=0;k<3;k++){
    const p = group(g,k*4.62-4.62,9.44,-.35)
    box(p,0,.39,.62,4.35,.15,2.57,metal(0x3e545f)).rotation.x = .32
    box(p,0,.58,-1.77,4.35,.15,2.4,dark).rotation.x = -.24
    for(let i=0;i<10;i++) {
      const x = -2.12+i*.47
      box(p,x,.47,.62,.037,.045,2.63,trim).rotation.x = .32
      if(i<9) box(p,x+.23,.97,-.6,.42,.29,.10,lit(0x9d7253))
    }
    box(p,0,1.15,-.68,4.46,.086,.29,trim)
  }
  for(let i=0;i<4;i++){
    const p = group(g,-7.67,9.39,-1.88+i*.79)
    cylinder(p,0,.7,0,.18,1.41,trim)
    cylinder(p,0,1.39,0,.245,.14,dark)
  }
  beacon(g,-7.62,9.39,1.63)
  flag(g)
  stairs(g,-11.61,1)
  // Low, broken rocks around the piles anchor the model in the tide.
  const rock = new T.DodecahedronGeometry(1,0)
  const rng = seeded(930)
  for(let i=0; i<48; i++){
    const s = i%2 ? -1 : 1
    const r = .15+rng()*.67
    const stone = new T.Mesh(rock,metal(rng()>.5?0x283743:0x394950))
    stone.position.set(s*(8.85+rng()*4.8), -1.59, (rng()-.5)*7)
    stone.rotation.set(.21,rng()*PI,rng()*.6)
    stone.scale.set(r*1.32,r*.75,r)
    stone.userData.privateGeometry = true
    g.add(stone)
  }
}
