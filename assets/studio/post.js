import * as T from '../vendor/three.module.min.js'
import { PI, colors as C, box, ball, rod, ring, cylinder, disc, group, joint, lit, metal,
  sheet, mapped, glow, softShadow } from './model.js'
import { desk, chair, lamp, stool, plant, rug, speaker, paneling, spool, still, shelves } from './props.js'
import { windowPane } from './architecture.js'

const black=0x121b22
const iron=metal(C.charcoal)
const silver=metal(C.nickel)
const brass=metal(C.brass)
const sand=lit(C.glow)

function strip(g,x,y,z,w,colors) {
  const pitch=w/16
  box(g,x,y,z,w,.48,.032,black)
  for(let j=0;j<16;j++){
    const X=x+pitch*(j-7.5)
    for(const s of [-1,1]) box(g,X,y+s*.19,z+.023,.052,.049,.012,C.ivory)
    if (j%2===0) box(g,X+pitch*.5,y,z+.022,pitch*1.80,.285,.021,colors[(j/2)%colors.length])
  }
}
function editSuite(g,{image}) {
  windowPane(g,-2.73,2.63,1.93,2.78,true)
  shelves(g,3.28,-1.86)
  rug(g,0,.20,6.86,3.61,0x37464b)
  const cabinet=desk(g,0,.36,5.74,2.09,.92,C.wood)
  box(cabinet,0,.18,0,5.30,.35,1.65,0x758581)
  box(cabinet,0,.27,.84,5.11,.12,.044,C.ink)
  box(cabinet,0,.07,.85,4.92,.082,.038,brass)
  const wheels=[]
  for(const s of [-1,1]){
    const base=group(cabinet,1.88*s,.42,-.06)
    cylinder(base,0,0,0,.744,.20,C.ink)
    const wheel=spool(base,0,.16,0,.70)
    wheel.rotation.x=-PI/2
    cylinder(base,0,.32,0,.07,.17,iron)
    wheels.push(wheel)
    for(let i=0;i<2;i++) cylinder(cabinet,s*(1.12-i*.16),.52,.30-i*.48,.08,.36,brass)
    for(let i=0;i<4;i++) box(cabinet,s*(.24+.19*i),.43,.66,.15,.081,.20,i?black:C.vermilion)
  }
  const viewer=group(cabinet,0,1.18,-.29)
  viewer.rotation.x=-.12
  box(viewer,0,0,0,1.96,1.47,.90,C.ink)
  box(viewer,0,.12,.48,1.78,1.07,.15,C.metal)
  image(viewer,0,.12,.58,1.57,.88,still(11),black)
  const track=joint(g,0,3.05,-2.11)
  for(let i=0;i<2;i++) strip(g,.32,3.21-i*.64,-2.27,4.01,i?[C.wood,C.wood,C.amber,C.blue,C.wood]:[C.blue,C.blue,C.wood])
  box(track,0,-.16,0,.048,1.35,.039,lit(C.vermilion))
  box(track,0,.51,0,.14,.11,.031,sand)
  for(let i=0;i<5;i++){
    const caseSlot=group(g,-3.38,.061+i*.147,.44,-.24*i)
    cylinder(caseSlot,0,.071,0,.64,.13,i%2 ? silver : iron)
    box(caseSlot,0,.071,.633,.28,.10,.023,C.ivory)
  }
  chair(g,1.28,1.93,PI-.59,C.red)
  lamp(cabinet,-2.48,.37,-.69,.26,C.teal)
  return {target:[-.88,1.72,.73],update({frame:frames}){
    wheels.forEach((w,i)=>{ w.rotation.z=(i?1:-1)*frames*.035 })
    track.position.x=-1.55+frames/240*3.77
  }}
}

function transitionSuite(g,{image}) {
  paneling(g)
  const frames=[still(8),still(5)]
  const displays=[]
  for (let i=0;i<2;i++) {
    displays.push(image(g,(i-.5)*3.77,2.77,-2.07,3.58,2.01,frames[i],iron))
    box(g,(i-.5)*3.77,1.63,-2,3.34,.032,.043,lit(i?C.ice:C.warm))
    speaker(g,(i-.5)*6.65,0,.09,1.18)
  }
  const p=desk(g,0,.41,5.35,2.08,.92,C.walnut)
  const bench=group(p,0,.58,-.03)
  bench.rotation.x=-.81
  box(bench,0,0,-.14,5.21,1.78,.27,iron)
  for(const s of [-1,1]){
    strip(bench,0,s*.30,.012,4.54,[C.blue,C.blue,C.blue,C.blue,C.wood,C.wood,C.wood,C.wood])
    for(let i=0;i<26;i++) box(bench,(i-12.5)*.18,s*.62,.02,.019,i%5?.071:.15,.036,silver)
  }
  box(bench,0,.30,.07,.049,.59,.047,sand)
  const cutter=joint(bench,0,-.30,.084)
  box(cutter,0,0,0,.055,.64,.048,lit(0xff6957))
  rod(cutter,[0,-.31,0],[0,-.46,.31],.036,brass)
  ball(cutter,0,-.47,.35,.24,.18,.16,C.vermilion)
  for(let i=-1;i<=1;i++) {
    const hub=group(g,i*2.69,1.3,1.46)
    if (i) spool(hub,0,0,0,.44)
  }
  stool(g,-1.28,1.81)
  return {target:[0,1.61,1.15],update({frame,mode}){
    const pause=mode===2
    const pair=pause?[14,14]:frame>0?[1,10]:[8,5]
    displays.forEach((change,i)=>change(still(pair[i])))
    cutter.position.x=frame*.054
  }}
}

function wheel(parent,x,z) {
  const p=group(parent,x,.12,z)
  cylinder(p,0,0,0,.497,.18,iron)
  for(let j=0;j<24;j++){
    const a=j*PI/12
    const hue=new T.Color().setHSL(j/24,.67,.58)
    box(p,Math.sin(a)*.418,.10,Math.cos(a)*.418,.11,.042,.099,lit(hue.getHex())).rotation.y=a
  }
  cylinder(p,0,.14,0,.31,.12,black)
  ball(p,0,.21,0,.41,.28,.41,silver)
  const pointer=joint(p,0,.15,0)
  box(pointer,0,0,.34,.038,.056,.21,sand)
  return pointer
}

function gradeSuite(g,{image}) {
  paneling(g,'sides')
  image(g,0,2.39,-2.17,5.35,3.01,'media/demos/camera/camera-09.webp',iron)
  const burn=joint(g,0,2.23,-1.98)
  // An open-screen corner pin with four independently visible tracking targets.
  for(const x of [-1,1]) for(const y of [-1,1]){
    const pin=group(burn,x*1.43,y*.86,0)
    box(pin,-.09*x,0,0,.21,.024,.022,sand)
    box(pin,0,-.09*y,0,.024,.21,.022,sand)
    disc(pin,0,0,.026,.033,.034,lit(0xff6957))
  }
  const subtitle=joint(burn,0,-.65,.13)
  box(subtitle,0,0,0,1.2,.054,.026,sand)
  for(const s of [-1,1]) {
    const rack=group(g,s*3.38,0,-1.67)
    box(rack,0,2.27,.03,.96,3.26,.15,black)
    for(let row=0;row<10;row++){
      const color=new T.Color().setHSL(.57-.061*row,.73,.48).getHex()
      for(let i=0;i<3;i++){
        const tile=box(rack,(i-1)*.27,.95+row*.291,.134,.236,.236,.033,lit(color))
        tile.scale.x*=1-.03*i
      }
    }
  }
  const top=desk(g,0,.56,5.65,1.86,.81,C.ink)
  const deck=group(top,0,.48,.06)
  deck.rotation.x=.43
  box(deck,0,0,0,5.76,.21,1.92,C.metal)
  const controls=[]
  for(let i=-1;i<=1;i++){
    controls.push(wheel(deck,i*1.31,.23))
    for(let j=0;j<5;j++) cylinder(deck,i*1.31+(j-2)*.23,.18,-.59,.078,.15,iron)
  }
  for(let j=0;j<2;j++) for(let i=0;i<5;i++) for(const s of [-1,1]){
    box(deck,(2.26+.24*j)*s,.16,(i-2)*.23,.18,.10,.18,i%2?C.ink:C.ivory)
  }
  plant(g,3.43,0,1.21,.98)
  chair(g,-1.87,1.96,PI+.18,C.teal)
  return { target:[.09,1.48,1.12],update(hold) {
    const n=(hold-24)/12
    controls.forEach((p,i)=>p.rotation.y=n*PI*1.75+i*2)
    subtitle.scale.x=1+n*.7
    burn.position.x=(n-.5)*.52
  }}
}
function theatreSeat(g,x,y,z) {
  const p=group(g,x,y,z)
  const cloth=0x861f25
  cylinder(p,0,.26,0,.16,.5,black)
  box(p,0,.51,0,.85,.21,.77,cloth)
  box(p,0,.79,.30,.84,.82,.21,0x661a24).rotation.x=.12
  ball(p,0,1.19,.36,.84,.27,.28,C.red)
  for (const s of [-1,1]) box(p,s*.44,.68,.02,.098,.13,.77,C.walnut)
}
function reviewTheatre(g,{image},lamp) {
  lamp.intensity=11
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      cylinder(g,s*(3.15+i*.16),2.13,-1.97+(i%2)*.15,.149,4.2,i%2?C.red:0x661525)
    }
    for(let i=0;i<3;i++) {
      const x=s*3.95,z=-1.24+i*1.47
      box(g,x,2.46,z,.15,.78,.15,brass)
      cylinder(g,x-s*.09,2.52,z,.088,.43,sand)
      glow(g,x-s*.17,2.56,z,1.74,C.warm,.73)
    }
  }
  box(g,0,2.32,-2.15,6.33,3.60,.18,C.ink)
  image(g,0,2.36,-2.03,5.94,3.34,'media/demos/camera/camera-09.webp',0xd5c39b)
  const caption=joint(g,0,1.33,-1.90)
  for(let i=0;i<2;i++) box(caption,0,-i*.119,0,1.29+i*.60,.065,.038,sand)
  for(let j=0;j<2;j++) {
    box(g,0,.061+.14*j,.43+j*1.13,7.79,.11+.27*j,1.3,0x5b2830)
    for(let i=0;i<6;i++) theatreSeat(g,(i-2.5)*1.17+(i<3?-.28:.28),.13+j*.28,.23+j*1.23)
  }
  const projector=group(g,0,3.33,1.80,-PI+.38)
  box(projector,0,0,0,.68,.52,1.06,iron)
  disc(projector,0,0,.65,.18,.43,brass,1.32)
  disc(projector,0,0,.88,.17,.053,sand)
  cylinder(projector,0,.63,0,.077,1.02,iron)
  for(const s of [-1,1]) {
    const side=group(projector,-.27,.43,s*.27,PI/2)
    spool(side,0,0,0,.24)
  }
  glow(projector,0,0,.93,1.61,C.warm,.58)
  const rim=joint(g,-2.35,3.75,-1.94)
  box(rim,0,0,0,.68,.11,.04,lit(0xff6957))
  const indicators=[]
  for(let i=0;i<4;i++) {
    const mark=joint(g,(i-1.5)*.18,3.25,2.39)
    indicators.push(mark)
    disc(mark,0,0,0,.044,.042,lit(C.ice))
  }
  const error=joint(g,0,3.29,2.39)
  box(error,0,0,0,.68,.11,.04,lit(C.vermilion))
  return {target:[-.26,3.23,1.98],update({mode,drift}) {
    error.visible=Math.abs(drift)>1
    caption.position.y=1.33+drift*.046
    caption.visible=mode===1
    rim.visible=mode===3
    indicators.forEach((mark,i)=>mark.visible=!error.visible && i===mode)
    lamp.intensity=mode===3?22:11
  }}
}

export const post = [editSuite,transitionSuite,gradeSuite,reviewTheatre]
