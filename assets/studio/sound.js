import { PI, colors as C, box, ball, rod, ring, cylinder, disc, group, joint, lit, metal,
  sheet, mapped, glow, softShadow, seeded } from './model.js'
import { desk, chair, lamp, stool, plant, rug, monitor, speaker, paneling, stand } from './props.js'
import { windowPane } from './architecture.js'
import { waveforms } from './waveforms.js'

const iron=metal(C.ink)
const brass=metal(C.brass)
const silver=metal(C.nickel)
const black=0x12181f
const mint=lit(C.mint)
const red=lit(C.vermilion)

// Measured envelope of the actual recordings, also used on the channel strips.
function scope(channel,from=0,end=240) {
  return mapped('scope'+channel+'-'+from+'-'+end,640,284,(ctx,w,h)=>{
    ctx.fillStyle='#13222b'
    ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#283941'
    for(let x=0;x<w;x+=32) ctx.fillRect(x,0,1,h)
    for(let y=0;y<h;y+=28) ctx.fillRect(0,y,w,1)
    ctx.fillStyle=['#96cbc0','#c99767','#efbb6e','#f7865b'][channel]
    const size=w/(end-from)
    const heights=waveforms[channel].slice(from,end)
    heights.forEach((n,i)=>{
      const height=2+n*2.12
      ctx.fillRect(i*size,(h-height)*.5,size*.81,height)
    })
    ctx.fillRect(0,h/2,w,3)
  },true)
}

function mic(g,x,z,s=1) {
  const p=joint(g,x,0,z,-.28)
  p.scale.setScalar(s)
  cylinder(p,0,.105,0,.67,.18,iron,.88)
  cylinder(p,0,.18,0,.36,.17,brass)
  cylinder(p,0,1.10,0,.051,1.93,silver)
  cylinder(p,0,1.31,0,.09,.25,iron)
  cylinder(p,0,1.80,0,.12,.16,brass)
  for(const a of [-1,1]){
    rod(p,[0,1.84,0],[a*.37,1.98,0],.039,iron)
    cylinder(p,a*.37,2.06,0,.047,.30,iron)
    ball(p,a*.34,2.18,0,.22,.15,.18,brass)
  }
  cylinder(p,0,2.24,0,.259,.72,metal(C.charcoal))
  cylinder(p,0,1.88,0,.24,.13,brass)
  ring(p,0,2.19,0,.34,.03,iron).rotation.x=PI/2
  for(let i=0;i<8;i++) {
    const angle=i*PI/4
    rod(p,[.34*Math.sin(angle),2.19,.34*Math.cos(angle)],
      [.23*Math.sin(angle+.51),2.53,.23*Math.cos(angle+.51)],.013,brass)
  }
  cylinder(p,0,2.89,0,.24,.63,0x48392a)
  ball(p,0,3.20,0,.477,.24,.477,brass)
  for(let j=0;j<13;j++) cylinder(p,0,2.61+j*.048,0,.251,.024,brass)
  for(let j=0;j<6;j++) {
    cylinder(p,.24*Math.sin(j*PI/3),2.89,.24*Math.cos(j*PI/3),.021,.64,brass)
  }
  // Herringbone mesh on a separate pop shield.
  const shield=group(p,.37,2.73,.52,-.48)
  ring(shield,0,0,0,.464,.035,iron)
  for(let n=-13;n<=13;n++){
    const y=n*.033, span=Math.sqrt(.213-y*y)
    rod(shield,[-span,y,0],[span,y,0],.008,iron)
    rod(shield,[y,-span,.01],[y,span,.01],.007,iron)
  }
  rod(p,[.37,2.30,.52],[.4,1.7,.38],.025,iron)
  rod(p,[.4,1.7,.38],[0,1.64,0],.023,iron)
  softShadow(p,0,.008,0,2.68,1.54)
  return p
}
function voiceRoom(g) {
  paneling(g)
  rug(g,.05,.22,6.39,3.73,0x644448)
  const a=mic(g,-.68,.30,1.04)
  const level=group(g,2.13,2.61,-2.00)
  const screen=monitor(level,0,0,0,2.94,1.29,scope(2,9,57))
  const console=desk(g,2.15,-.81,2.48,1.19,1.21,C.wood)
  lamp(console,.80,0,-.26,PI,C.red)
  box(console,-.25,.052,.13,1.19,.123,.66,C.charcoal)
  for(let j=0;j<7;j++) cylinder(console,-.68+j*.15,.14,.15,.046,.08,j%2?C.ivory:C.red)
  stool(g,2.39,.68)
  plant(g,-3.30,0,-1.21,1.29)
  // Script stand and its punched paper.
  const standBase=group(g,-2.44,0,1.03,.58)
  stand(standBase,1.47)
  const script=group(standBase,0,1.69,0)
  script.rotation.x=-.51
  box(script,0,0,0,1.33,1.01,.045,iron)
  for(let i=0;i<2;i++){
    box(script,(i-.5)*.58,0,.03,.55,.84,.026,C.ivory)
    for(let j=0;j<8;j++) box(script,(i-.5)*.58,j*.091-.32,.05,j%3?.44:.34,.014,.016,j===6?C.red:iron)
  }
  for(let i=0;i<2;i++){
    box(g,-.82+i*.97,3.58,-2.06,.87,.29,.12,iron)
  }
  const tally=joint(g,-.82,3.58,-1.987)
  box(tally,0,0,0,.75,.19,.04,red)
  glow(tally,0,0,.13,1.43,C.vermilion)
  return {target:[-.94,2.08,.48],update(i){
    tally.position.x=-.82+i*.97
    a.rotation.y=i===0 ? -.28 : .62
    screen.material=i===0?scope(2,9,57):scope(2,65,105)
  }}
}

function boot(g,x,y,z,yaw,tint=C.wood) {
  const p=joint(g,x,y,z,yaw)
  ball(p,0,.097,.09,.71,.19,1.41,black)
  ball(p,0,.24,.097,.66,.44,1.29,tint)
  cylinder(p,0,.65,-.16,.324,.85,tint,.94)
  cylinder(p,0,1.07,-.16,.315,.13,C.walnut)
  cylinder(p,0,1.13,-.16,.22,.025,black)
  for(let i=0;i<4;i++) for(const s of [-1,1]) {
    rod(p,[-.14,.51+i*.125,.14],[.14,.51+i*.125+s*.087,.14],.025,C.ivory)
  }
  return p
}

function foleyRoom(g) {
  windowPane(g,-2.56,2.64,2.33,2.69,true)
  const platform=desk(g,-.35,.27,6.87,2.63,.73,C.wood)
  const tray=group(platform,-1.67,0,.06)
  const rocks=group(platform,1.76,0,.06)
  for(const p of [tray,rocks]){
    box(p,0,.08,0,3.04,.14,2.30,C.charcoal)
    for(const s of [-1,1]){
      box(p,s*1.5,.21,0,.088,.37,2.36,silver)
      box(p,0,.21,s*1.13,3.04,.37,.079,silver)
    }
  }
  box(tray,0,.24,0,2.93,.18,2.16,metal(C.blue))
  for(let i=0;i<5;i++) ring(tray,.18,.345,0,.20+i*.182,.011,metal(C.ice)).rotation.x=-PI/2
  ball(tray,.21,.62,.09,.13,.26,.13,C.ice)
  for(let n=0;n<6;n++) ball(tray,.18+Math.sin(n)*.24,.45,.24*Math.cos(n),.11,.19,.11,C.blue)
  const random=seeded(713)
  for(let j=0;j<208;j++) {
    const r=.10+random()*.17
    ball(rocks,(random()-.5)*2.73,.26+random()*.11,(random()-.5)*1.97,r,.81*r,1.12*r,
      [C.metal,C.ivory,C.walnut,C.oak,0x969084][j%5])
  }
  const shoe=boot(rocks,-.43,.38,.04,-1.09)
  boot(rocks,.50,.36,-.11,.35,C.red)
  const pole=group(g,3.35,0,-1.13)
  stand(pole,3.22)
  rod(pole,[.55,3.44,-.21],[-4.82,2.79,1.43],.047,silver)
  rod(pole,[-4.43,2.71,1.48],[-5.14,2.45,1.56],.105,iron)
  ball(pole,-5.12,2.45,1.56,.39,.36,.39,0x929499)
  const screen=monitor(g,.95,2.74,-2.12,3.39,1.48,scope(1))
  for(let i=0;i<2;i++) {
    ring(g,-.98+i*3.86,2.27,-1.91,.38,.032,iron)
    ring(g,-.98+i*3.86,2.32,-1.88,.36,.027,iron)
  }
  return {target:[-.38,1.24,1.42],update(offset){
    shoe.position.y=.38+Math.abs(offset)*.165
    shoe.rotation.z=-offset*.105
    screen.material=scope(Math.abs(offset)>1?3:1)
  }}
}

function recordingPiano(g) {
  rug(g,-.27,.3,6.8,3.72,0x69342d)
  windowPane(g,-2.94,2.66,1.68,2.88)
  plant(g,3.22,0,-.36,1.47)
  const p=group(g,-.25,.02,-.41,-.11)
  const lacquer=metal(0x37231b)
  box(p,0,1.53,-.44,4.34,3.06,.86,lacquer)
  box(p,0,1.56,.47,4.51,.33,1.39,C.walnut)
  box(p,0,3.09,-.45,4.57,.18,1.02,C.walnut)
  box(p,0,2.52,.012,4.06,.87,.091,C.wood)
  box(p,0,2.52,.072,3.87,.72,.063,lacquer)
  for (const y of [.21,1.58,2.05,2.95,3.13]) box(p,0,y,y===1.58?1.175:.079,4.31,.027,.028,brass)
  for(const s of [-1,1]){
    cylinder(p,s*2.02,.71,.89,.14,1.42,lacquer,.65)
    cylinder(p,s*2.02,.15,.89,.16,.21,brass)
    box(p,s*2.16,1.82,.42,.17,.47,1.36,lacquer)
    cylinder(p,s*1.61,3.29,-.49,.178,.27,C.ivory)
    ball(p,s*1.61,3.52,-.49,.084,.16,.084,lit(C.glow))
    glow(p,s*1.61,3.58,-.44,1.39,C.warm,.6)
  }
  for(let i=0;i<3;i++) rod(p,[(i-1)*.23,.16,.05],[(i-1)*.23,.14,.59],.055,brass)
  const keys=[]
  for(let j=0;j<35;j++){
    const key=joint(p,(j-17)*.116,1.77,.42)
    box(key,0,0,.29,.108,.111,.74,C.ivory)
    if([0,1,3,4,5].includes(j%7)) box(key,.057,.092,.11,.064,.074,.41,black)
    keys.push(key)
  }
  box(p,0,2.05,.28,2.39,.084,.25,C.wood)
  const score=group(p,0,2.41,.23)
  score.rotation.x=-.16
  // A graphical cue sheet, with blank gaps for the five sections.
  for (let i=0;i<2;i++) {
    const x=(i-.5)*.89
    box(score,x,0,0,.87,.76,.05,C.ivory)
    for (let j=0;j<6;j++) box(score,x,.22-j*.09,.033,.67,.012,.009,C.wood)
  }
  const marker=joint(score,-.76,0,.067)
  box(marker,0,0,0,.095,.68,.014,C.red)
  const seat=group(g,.14,0,1.77,-.12)
  box(seat,0,.83,0,1.98,.24,.74,0x421a1d)
  for(const a of [-1,1]) for(const b of [-1,1]) cylinder(seat,a*.81,.41,b*.29,.062,.76,iron)
  softShadow(seat,0,.034,0,2.79,1.12)
  return {target:[-.11,1.96,.86],update(i){
    marker.position.x=-.74+i*.37
    keys.forEach((k,j)=>{k.rotation.x=(j===i*6+4?.082:0)})
  }}
}

function mixRoom(g,{image}) {
  paneling(g)
  const deskTop=desk(g,0,.47,5.56,2.47,.88,black)
  const board=group(deskTop,0,.44,-.04)
  board.rotation.x=.38
  box(board,0,0,0,5.65,.19,2.24,C.charcoal)
  for(const s of [-1,1]){
    box(board,s*2.80,.086,0,.19,.22,2.28,C.wood)
    speaker(g,s*3.43,1.06,-.69,1.34)
    box(g,s*3.43,.51,-.69,.72,1.02,.72,black)
  }
  const faders=[]
  const hues=[C.teal,C.oak,C.amber,C.vermilion]
  for(let i=0;i<4;i++){
    const x=(i-1.5)*1.30
    const bank=joint(board,x,.10,0)
    for(let j=0;j<5;j++){
      const a=(j-2)*.239
      box(board,x+a,.12,.42,.041,.036,.86,black)
      box(bank,a,.056,.01+.08*Math.cos(i*3+j),.18,.09,.14,j===2?C.ivory:hues[i])
      for(let n=0;n<3;n++) cylinder(board,x+a,.162,-.23-n*.22,.075,.117,n===2?C.nickel:iron)
      box(board,x+a,.136,-.93,.19,.064,.116,lit(hues[i]))
    }
    faders.push(bank)
    sheet(board,x,.14,-.99,1.23,.22,scope(i)).rotation.x=-PI/2
  }
  const picture=image(g,0,2.32,-1.96,4.97,2.796,'media/demos/camera/camera-09.webp',black)
  chair(g,-1.51,2.11,PI+.34,C.teal)
  return {picture,target:[.02,1.40,1.39],update(levels){
    faders.forEach((fader,i)=>fader.position.z=.73-.59*(levels?.[i]??1))
  }}
}
export const sound=[voiceRoom,foleyRoom,recordingPiano,mixRoom]
