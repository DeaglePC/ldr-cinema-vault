import { PI, colors as C, box, ball, rod, ring, cylinder, disc, group, joint, lit, metal,
  sheet, mapped, glow, softShadow, seeded } from './model.js'
import { desk, chair, lamp, plant, books, deskObjects, shelves, robot, rug, stool, plate, still } from './props.js'
import { windowPane } from './architecture.js'

const iron = metal(C.ink)
const brass = metal(C.brass)
const paper = lit(0xf5dbad)

function notes(g,x,y,w,h,color) {
  box(g,x,y,-2.122,w,h,.02,color)
  for(let i=0; i<4; i++) box(g,x-w*.06,y+h*(.28-i*.15),-2.10,w*(i===3?.41:.66),.012,.011,C.wood)
  disc(g,x,y+.41*h,-2.089,.033,.022,C.red)
}

function writersRoom(g) {
  windowPane(g,-2.97,2.51,1.88,2.79,true)
  shelves(g,3.16,-1.92)
  deskObjects(g,-1.30,.94,.26)
  rug(g,.15,.35,5.8,3.32)
  const surface = desk(g,0,.28,4.89,1.66)
  chair(g,-.65,-.99,.24,C.red)
  desk(g,3.23,.13,.87,.90,1.11,C.wood)
  plant(g,-3.25,0,.33,1.22)
  books(surface,-2.29,0,-.34,4,.86)
  lamp(surface,1.94,0,-.25,PI,C.teal)
  for (let i=0;i<5;i++){
    const p = group(g,3.19,1.14+i*.099,.15,i*.12)
    box(p,0,0,0,.59,.096,.71,i%2?C.wood:C.teal)
    box(p,0,0,.36,.55,.061,.044,C.ivory)
  }
  const board = group(g,.20,2.62,0)
  box(board,0,0,-2.25,3.85,2.32,.16,C.walnut)
  box(board,0,0,-2.154,3.65,2.11,.04,0x985e3a)
  const pins = []
  for(let j=0;j<3;j++){
    const x=(j-1)*1.09
    notes(board,x,.37,.85,1.04,C.ivory)
    for(let i=0;i<2;i++) notes(board,x+(i-.5)*.51,-.59,.44,.46,i===0?C.oak:C.mint)
    const pin=joint(board,x,.35,-2.08)
    box(pin,0,0,0,.88,.98,.034,paper)
    for(let i=0;i<5;i++) box(pin,0,.22-.12*i,.022,i===0?.4:.60,.036,.015,i===0?C.red:C.wood)
    pins.push(pin)
  }
  // A mechanical typewriter with a sliding platen and a bank of individual keys.
  const machine=group(surface,.05,0,.12,-.18)
  softShadow(machine,0,0,0,2.95,1.58)
  box(machine,0,.125,0,1.75,.25,1.13,C.ink)
  box(machine,0,.36,-.23,1.70,.43,.70,metal(C.teal))
  for (const s of [-1,1]) {
    box(machine,s*.83,.27,.32,.13,.22,.58,metal(C.teal)).rotation.x = .29
    cylinder(machine,s*.45,.61,-.16,.22,.09,C.ink)
    cylinder(machine,s*.45,.68,-.16,.09,.05,brass)
  }
  box(machine,0,.44,.137,.53,.10,.029,brass)
  for(let row=0;row<3;row++) for(let col=0;col<10;col++) {
    const key=group(machine,-.675+.15*col+row*.014,.311+row*.045,.51-.146*row)
    cylinder(key,0,0,0,.057,.095,brass)
    cylinder(key,0,.055,0,.062,.018,C.ivory)
  }
  box(machine,0,.287,.613,.8,.074,.098,C.ivory)
  const carriage=joint(machine,0,.66,-.44)
  rod(carriage,[-.97,0,0],[.97,0,0],.12,iron)
  for(const s of [-1,1]) rod(carriage,[s*.95,0,0],[s*1.06,0,0],.18,brass)
  const page=group(carriage)
  box(page,0,.58,-.08,1.22,1.15,.035,paper)
  for(let i=0;i<7;i++){
    box(page,0,1-.12*i,-.054,i===0?.42:.88,.022,.021,i===0?C.red:C.metal)
  }
  return { target:[.17,1.63,.82], update(step) {
    carriage.position.x = .16 - step*.19
    page.position.y = -.26 + step*.13
    pins.forEach((node,i) => { node.visible = i===step })
  } }
}

function artRoom(g, {image}) {
  windowPane(g,2.48,2.31,2.5,3.21)
  plant(g,3.42,0,.83,1.74)
  const table = desk(g,-2.94,.21,1.73,1.25,.96)
  lamp(table,-.56,0,-.18)
  stool(g,1.90,1.17)
  deskObjects(table,-.22,0,-.02)
  box(g,-2.67,2.71,-2.35,2.18,1.74,.085,C.walnut)
  for(let i=0;i<6;i++) for(let j=0;j<4;j++){
    const palette=[0x204956,0x4d8582,0xabad82,0xeab169,0xc8442d,0x59312a]
    box(g,-3.52+.335*i,3.31-.39*j,-2.28,.309,.355,.045,palette[(i+j*5)%6])
  }
  for(let k=0;k<5;k++) {
    const pen=group(g,-2.06+k*.18,0,1.26)
    cylinder(pen,0,.28,0,.095,.51,[C.red,C.blue,C.mint,C.amber,C.teal][k])
    cylinder(pen,0,.553,0,.101,.055,brass)
  }
  const easel=group(g,.06,0,-.12,-.15)
  softShadow(easel,0,0,.1,4.51,2.45)
  for(const s of [-1,1]) rod(easel,[s*1.22,.05,.2],[s*.28,3.45,-.20],.074,C.oak)
  rod(easel,[0,0,-1.38],[0,3.17,-.16],.09,C.wood)
  box(easel,0,2.32,-.36,.18,3.42,.12,C.oak)
  box(easel,0,1.17,.20,3.65,.14,.48,C.oak)
  box(easel,0,3.52,.01,.78,.16,.33,C.oak)
  box(easel,0,2.37,.051,3.80,2.27,.17,C.ivory)
  const switchImage=image(easel,0,2.37,.14,3.65,2.05,still(2),false)
  const pot=group(g,2.56,0,.54)
  cylinder(pot,0,.38,0,.28,.71,C.blue,1.17)
  for(let j=0;j<9;j++){
    const p=group(pot,0,.39,0,j*2.37)
    p.rotation.z=.07+j*.055
    cylinder(p,0,.62,0,.033,1.19,C.oak)
    cylinder(p,0,1.24,0,.06,.25,C.ivory,.15)
  }
  return {target:[.08,2.15,.32], update: value => switchImage(still(value+1))}
}

function characters(g,{image}) {
  const palette = [0x254752,0x79afa3,0xeee1be,0xd47438,0xf4b144,0x26323b]
  const design = group(g,-2.48,2.24,-2.252)
  image(design,0,0,0,2.69,1.52,plate('refs/char_K04'))
  box(design,0,1.04,0,2.81,.36,.05,C.ivory)
  for(let i=0;i<6;i++) box(design,-1.14+.456*i,1.04,.043,.41,.28,.028,palette[i])
  const drawing=mapped('floor-plan',512,384,(c,w,h)=>{
    c.fillStyle='#295169'
    c.fillRect(0,0,w,h)
    c.strokeStyle='#7199ab'
    for(let i=0;i<w;i+=18){c.beginPath(); c.moveTo(i,0); c.lineTo(i,h); c.moveTo(0,i); c.lineTo(w,i); c.stroke()}
    c.strokeStyle='#f4edd9'
    c.lineWidth=5
    c.strokeRect(62,56,393,270)
    c.strokeRect(92,70,66,182)
    c.strokeRect(251,180,111,65)
    c.beginPath(); c.arc(220,174,25,0,2*PI); c.stroke()
    c.strokeStyle='#ea8c57'
    c.beginPath(); c.moveTo(44,302); c.lineTo(470,76); c.stroke()
  })
  sheet(g,2.71,2.47,-2.30,2.32,1.81,drawing)
  const bench=desk(g,2.85,-.54,1.88)
  books(bench,-.71,0,-.28,5)
  deskObjects(bench,.28,0,.14)
  lamp(bench,.64,0,-.14,PI)
  const stand=group(g,-.19,0,.49)
  softShadow(stand,0,0,0,4.61,3.68)
  cylinder(stand,0,.22,0,1.53,.43,iron,1,48)
  cylinder(stand,0,.42,0,1.46,.08,lit(C.warm),1,48)
  const table=joint(stand,0,.46,0)
  cylinder(table,0,.04,0,1.42,.11,C.metal,1,48)
  for(let i=0;i<32;i++) {
    const a=i*2*PI/32
    box(table,1.31*Math.cos(a),.102,1.31*Math.sin(a),.148,.012,.026,i%4?C.ivory:C.vermilion).rotation.y=-a
  }
  softShadow(table,0,.105,0,2.01,1.35)
  robot(table,0,.102,0,1.44,C.mint)
  const maquette=group(g,-3.02,0,.46)
  box(maquette,0,.45,0,1.18,.9,1.05,C.wood)
  robot(maquette,0,.90,0,.72,C.amber)
  return {target:[-.15,1.77,1.03],update:value=>{ table.rotation.y=value*PI/180 }}
}

function boards(g,{image}) {
  const sources = ['stills/still_act1','stills/still_act4','stills/still_act5'].map(plate)
  const table = desk(g,0,.43,5.08,1.86,1.06)
  const lightbox=group(table,0,.58,0)
  lightbox.rotation.x=-1.07
  box(lightbox,0,0,-.10,4.52,2.18,.23,iron)
  box(lightbox,0,0,.028,4.24,1.94,.034,paper)
  image(lightbox,0,0,.06,4.12,1.55,'assets/art/storyboard.webp',false)
  const cursor=joint(g,0,2.57,-2.26)
  box(cursor,0,0,0,2.59,1.49,.05,lit(C.glow))
  for(let i=0;i<3;i++){
    image(g,(i-1)*2.66,2.57,-2.198,2.38,1.34,sources[i],false)
    for(let j=0;j<4;j++) {
      const x=(i-1)*2.66+(j-1.5)*.587
      box(g,x,1.462,-2.27,.52,.37,.046,C.ivory)
      box(g,x,1.48,-2.229,.44,.267,.02,[C.teal,C.walnut,C.oak,C.ink][(i+j)%4])
    }
  }
  lamp(table,2.33,0,-.35,PI)
  chair(g,-1.53,1.88,PI+.39,C.red)
  plant(g,-3.39,0,.21,1.28)
  const shelf=desk(g,3.30,.20,1,.85,.74)
  books(shelf,-.36,0,0,6)
  return {target:[.10,1.56,1.09],update:value=>{cursor.position.x=(value-1)*2.66}}
}
export const preproduction = [writersRoom,artRoom,characters,boards]
