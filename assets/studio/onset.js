import { PI, colors as C, box, ball, rod, ring, cylinder, disc, group, joint, lit, metal,
  sheet, mapped, glow, softShadow } from './model.js'
import { desk, chair, spotlight, robot, stool, still, plant, monitor, spool, speaker, paneling } from './props.js'
import { windowPane } from './architecture.js'

const black = 0x0e171f
const iron = metal(C.charcoal)
const brass = metal(C.brass)
const chrome = metal(C.nickel)

function flightCase(g,x,z,yaw=0) {
  const p=group(g,x,0,z,yaw)
  softShadow(p,0,0,0,1.84,1.10)
  box(p,0,.38,0,1.03,.68,.69,C.charcoal)
  for(const s of [-1,1]){
    for(const d of [-1,1]) box(p,s*.5,.38,d*.334,.062,.69,.064,chrome)
    box(p,s*.27,.55,.353,.093,.18,.043,brass)
  }
  for(const h of [.068,.53,.705]) box(p,0,h,0,1.08,.029,.73,chrome)
  box(p,0,.39,.36,.35,.051,.04,black)
}

function tower(g,x,z) {
  const p=group(g,x,0,z)
  softShadow(p,0,.002,0,2.45,1.81)
  cylinder(p,0,.17,0,.96,.34,C.metal,.83)
  cylinder(p,0,1.06,0,.65,1.54,C.ivory,.83)
  cylinder(p,0,2,0,.55,.49,C.red,.92)
  cylinder(p,0,2.51,0,.51,.55,C.ivory,.86)
  cylinder(p,0,2.78,0,.50,.30,iron,1.44)
  cylinder(p,0,2.93,0,.76,.06,brass)
  for (let n=0;n<9;n++){
    const a=2*PI*n/9
    cylinder(p,.72*Math.sin(a),3.10,.72*Math.cos(a),.019,.35,iron)
    cylinder(p,.41*Math.sin(a),3.29,.41*Math.cos(a),.028,.62,iron)
  }
  for (const h of [3.14,3.28]) ring(p,0,h,0,.72,.018,iron).rotation.x=PI*.5
  cylinder(p,0,3.29,0,.41,.60,lit(0xffdb88))
  cylinder(p,0,3.60,0,.64,.21,C.red,.27)
  cylinder(p,0,3.76,0,.03,.22,iron)
  box(p,0,.73,.58,.42,.85,.095,C.red)
  box(p,0,1.24,.585,.27,.12,.04,lit(C.warm))
  for(const s of [-1,1]) box(p,s*.24,2.49,.41,.11,.21,.064,lit(C.warm))
  glow(p,-.10,3.32,.52,3.86,C.warm,.88)
}

function cameraStage(g,{image}) {
  image(g,-.54,2.19,-2.32,6.52,3.67,'media/demos/camera/camera-01.webp')
  tower(g,2.46,-1.06)
  flightCase(g,-3.36,-1.51,.29)
  spotlight(g,-3.40,2.89,-.18,.72,.46)
  const track=group(g,-.20,0,1.06,.16)
  softShadow(track,0,.019,0,7.8,2.3)
  for(let j=-5;j<=5;j++) box(track,j*.61,.081,0,.25,.13,1.33,black)
  for(const s of [-1,1]){
    rod(track,[-3.48,.2,s*.44],[3.48,.2,s*.44],.073,chrome)
    for(const j of [-1,1]) box(track,j*3.4,.23,s*.44,.14,.25,.23,brass)
  }
  const truck=joint(track)
  for(const s of [-1,1]) for(const j of [-1,1]){
    disc(truck,j*.65,.42,s*.44,.18,.21,iron)
    disc(truck,j*.65,.42,s*.56,.074,.055,chrome)
  }
  box(truck,0,.58,0,1.94,.16,1.23,C.red)
  box(truck,0,.69,0,1.90,.063,1.18,iron)
  cylinder(truck,0,.77,0,.42,.21,iron)
  cylinder(truck,0,1.16,0,.22,.72,chrome)
  for (const h of [.94,1.35,1.49]) cylinder(truck,0,h,0,.255,.055,brass)
  const head=joint(truck,0,1.51,0)
  cylinder(head,0,.13,0,.35,.22,iron)
  box(head,0,.54,0,.69,.71,1.22,C.charcoal)
  for(const s of [-1,1]){
    box(head,s*.36,.55,-.06,.061,.51,.77,black)
    for(let i=0;i<6;i++) box(head,s*.397,.5,-.27+i*.094,.023,.25,.025,C.metal)
    const reels=group(head,s*.24,0,0,PI/2)
    for(const i of [-1,1]) spool(reels,i*.355,1.14,0,.35)
  }
  disc(head,0,.56,.82,.345,.55,iron)
  disc(head,0,.56,1.14,.38,.21,black,1.24)
  disc(head,0,.56,1.259,.29,.05,metal(C.blue))
  for (const z of [.64,.74,.80,.97]) ring(head,0,.56,z,.352,.019,z===.97?C.vermilion:chrome)
  box(head,0,.56,-.68,.56,.57,.24,C.ink)
  rod(head,[.22,.17,-.22],[.44,0,-1],.038,chrome)
  const view=group(head,.66,.88,0)
  view.rotation.y=-1.07
  image(view,0,0,.078,.7,.394,'media/demos/camera/camera-01.webp',black)
  return {
    target:[-.58,1.15,1.93],
    update(position) {
      truck.position.x=[-1.65,1.45,-.12][position]
      head.rotation.y=[1.98,3.79,2.35][position]
    },
  }
}

function lightingStage(g,{image},lamp) {
  image(g,0,2.48,-2.295,4.37,2.46,still(6),C.ink)
  windowPane(g,3.11,2.38,1.34,3.11,true)
  const shutters=[]
  for(let i=0;i<7;i++){
    const slat=joint(g,0,3.66-i*.323,-2.13)
    box(slat,0,0,0,4.71,.28,.069,iron)
    shutters.push(slat)
  }
  cylinder(g,0,.13,-.05,1.55,.26,C.ink)
  cylinder(g,0,.275,-.05,1.53,.05,C.wood)
  const pool=joint(g,0,.31,-.05)
  const circle=cylinder(pool,0,0,0,1.115,.021,lit(C.warm))
  circle.userData.live=true
  const actor=robot(g,-.2,.338,-.02,1.07,0xf7cca5)
  actor.p.rotation.y=-.35
  stool(g,1.06,.21)
  cylinder(g,1.02,.97,.18,.149,.44,C.ivory,1.25)
  cylinder(g,1.02,1.21,.18,.212,.047,C.red)
  rod(g,[1.02,1.22,.18],[1.12,1.5,.18],.022,C.ivory)
  flightCase(g,3.16,1.42,-.34)
  const light=joint(g,-2.75,0,.76)
  spotlight(light,0,2.51,0,1.34,.35,C.glow)
  spotlight(g,2.96,3.0,-.27,-1.17,.67,C.ice)
  const hues=[0xfff1c5,0x76a8c0,0xff3c23,0xe99055]
  return {
    target:[-2.10,2.14,1.04],
    update(mode) {
      lamp.color.setHex(hues[mode])
      lamp.intensity=[34,17,44,29][mode]
      lamp.position.set([2.13,.7,-2.7,1.10][mode],3.12,[-.60,.44,1.18,.1][mode])
      shutters.forEach((slat,i)=>{slat.rotation.x=mode===1 ? .14 : 1.53;slat.visible=mode===1 || i<2})
      light.rotation.y=mode*.19-.23
      pool.scale.x=mode===1?.57:1
      circle.material=lit(hues[mode])
    },
  }
}

function rehearsalStage(g,{image}) {
  // Red velvet folds frame the two marks on the revolving rehearsal deck.
  image(g,0,2.31,-2.292,6.69,3.76,'assets/stills/shot_03.webp',C.walnut)
  for (let i=0;i<22;i++){
    const x=(i-10.5)*.37
    ball(g,x,3.95,.47,.57,.73-.12*Math.cos(i*.5),.45,i%2 ? C.red : 0x691e25)
  }
  for(const s of [-1,1]) {
    for(let j=0;j<7;j++){
      const x=s*(2.81+j*.18)
      const tilt=(7-j)*s*.026
      rod(g,[x-tilt,.10,.38],[x+tilt,2,.41],.191,j%2?C.red:0x691e25,.62)
      rod(g,[x+tilt,2,.41],[x-1.96*tilt,4.07,.39],.10,j%2?C.red:0x691e25,1.88)
    }
    rod(g,[s*2.97,1.99,.56],[s*4,1.88,.58],.075,brass)
    ball(g,s*3.15,1.82,.58,.107,.316,.12,C.amber)
  }
  cylinder(g,0,.088,.012,2.31,.18,C.walnut,1,48)
  cylinder(g,0,.22,.012,2.31,.125,C.oak,1,48)
  for(let i=-8;i<=8;i++){
    const a=i*.153
    disc(g,2.316*Math.sin(a),.146,2.316*Math.cos(a),.043,.052,lit(C.glow))
  }
  for(const x of [-1.43,-.34,1.14]) for(const a of [-1,1]){
    box(g,x,.294,.6,.49,.021,.055,C.ivory).rotation.y=a*.7
  }
  const first=robot(g,-1.39,.30,.34,1.14,C.amber)
  const second=robot(g,1.28,.30,.17,1.05,C.mint)
  second.p.rotation.y=-.94
  return { target:[0,1.35,1.01], update(v) {
    first.p.position.x=-1.42+Math.min(v/12,1)*.93
    first.p.rotation.y=1.04
    first.legs.forEach((leg,i)=>leg.rotation.x=v>=12?0:(i?1:-1)*.52*Math.sin(v*PI/6))
    first.head.rotation.z=v>20 ? -.27 : 0
    second.head.rotation.x=v>16 ? .20 : -.10
    second.head.rotation.y=v>20 ? -.24 : .08
  }}
}

function virtualStage(g,{image},lamp) {
  paneling(g,'sides')
  const pictures=[1,4,5]
  const chosen=joint(g,0,2.59,-2.16)
  box(chosen,0,0,0,2.58,1.57,.064,lit(C.ice))
  for (let i=0;i<3;i++){
    const x=(i-1)*2.65
    image(g,x,2.59,-2.10,2.44,1.38,'assets/stills/shot_0'+pictures[i]+'.webp',false)
    box(g,x,3.48,-2.15,2.36,.04,.046,metal(C.metal))
    for(let j=0;j<4;j++) box(g,x-1.04+j*.65,1.6,-2.12,.35,.052,.039,lit(j===2?C.vermilion:C.ice))
  }
  const deskTop=desk(g,0,.52,5.64,1.35,1.03,C.walnut)
  for(const s of [-1,1]){
    const rack=group(g,s*3.31,0,-.14)
    box(rack,0,1.32,0,.99,2.64,.95,C.ink)
    for(let i=0;i<7;i++){
      box(rack,0,.30+i*.335,.494,.87,.29,.09,C.charcoal)
      box(rack,.27,.30+i*.335,.545,.09,.04,.03,lit(i===5?C.vermilion:C.ice))
      for(let k=0;k<4;k++) box(rack,-.33+k*.089,.30+i*.335,.544,.03,.16,.023,black)
    }
    speaker(deskTop,2.32*s,0,-.29,.69)
    for(let j=0;j<7;j++) box(deskTop,s*(.37+j*.17),.074,.29,.115,.06,.33,iron)
  }
  const screen=group(deskTop,0,.61,-.21)
  screen.rotation.x=-.19
  const change=image(screen,0,0,.066,1.73,.973,'assets/stills/shot_04.webp',black)
  chair(g,-1.33,1.74,PI+.5,C.blue)
  return { target:[.69,1.79,.48],update(i){
    chosen.position.x=(i-1)*2.65
    change('assets/stills/shot_0'+pictures[i]+'.webp')
    lamp.color.setHex([0xf2bc82,0x76c3d3,0xffdf93][i])
  }}
}

export const onset = [cameraStage,lightingStage,rehearsalStage,virtualStage]
