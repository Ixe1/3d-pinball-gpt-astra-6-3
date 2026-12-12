import * as T from 'three'
import { banks, guides, pops, orbit, outer, sides, slings, targets, rampRails } from './layout.js'

export const ice = '#71ffff', blue = '#059ddd', ink = '#021028', gold = '#ffb238', red = '#ff4518', white = '#fff7da'

export function canvas(width,height) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return c.getContext('2d')
}

export function texture(ctx) {
  const tex = new T.CanvasTexture(ctx.canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function fillPath(c,coords,color,width,closed=false) {
  c.beginPath()
  coords.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y))
  if (closed) c.closePath()
  if (width) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  } else {
    c.fillStyle = color
    c.fill()
  }
}

function round(c,x,y,r,color,width) {
  c.beginPath()
  c.arc(x,y,r,0,2*Math.PI)
  if (width) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  } else {
    c.fillStyle = color
    c.fill()
  }
}

function halo(c,x,y,r,color) {
  const a = c.createRadialGradient(x,y,0,x,y,r)
  a.addColorStop(0,color)
  a.addColorStop(1,color.slice(0,7)+'00')
  round(c,x,y,r,a)
}

function label(c,x,y,size,str,color=white,border=ink) {
  c.save()
  c.translate(x,y)
  c.scale(.01,.01)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = 'italic 800 '+(size*100)+'px "Barlow Condensed"'
  c.lineJoin = 'round'
  c.lineWidth = size*16
  c.strokeStyle = border
  c.strokeText(str,0,0)
  c.fillStyle = color
  c.fillText(str,0,0)
  c.restore()
}

function arrow(c,x,y,angle,color) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  const poly = [[0,-.47],[.32,.01],[.13,-.01],[.11,.36],[-.11,.36],[-.13,-.01],[-.32,.01]]
  for (const [col,w] of [[ink,.16],[white,.1],[ink,.06],[color,0]]) fillPath(c,poly,col,w,true)
  c.restore()
}

function band(c,p,outerColor,innerColor) {
  for (const [color,w] of [[ink,.56],[outerColor,.46],[ink,.39],[innerColor,.26],[ink,.18],[white,.048]]) {
    fillPath(c,p,color,w)
  }
}

function badge(c,x,y,r,text,color) {
  round(c,x,y,r+.046,ink)
  round(c,x,y,r,color)
  round(c,x,y,r-.037,ink)
  round(c,x,y,r-.085,color+'55')
  label(c,x,y-.01,r*1.28,text,white)
}

export function fieldPrint(shark,logo) {
  const c = canvas(1536,2496)
  c.scale(128,128)
  c.translate(5.55,0)
  c.fillStyle = '#042044'
  c.fillRect(-5.55,0,12,19.5)
  c.globalAlpha = .15
  c.drawImage(shark,-6,-.15,12.5,12.5)
  c.save()
  c.translate(0,19.5)
  c.scale(1,-1)
  c.drawImage(shark,-6,0,12.5,12.5)
  c.restore()
  c.globalAlpha = 1
  const g = c.createLinearGradient(0,0,0,19)
  for (const [v,col] of [[0,'#021739c9'],[.2,'#00587bad'],[.38,'#02142ddb'],[.73,'#031f3bd9'],[1,'#04163395']]) g.addColorStop(v,col)
  c.fillStyle = g
  c.fillRect(-5.55,0,12,19.5)

  c.lineJoin = 'round'
  for (const s of sides) {
    c.save()
    c.scale(s,1)
    for (let i=0;i<22;i++) {
      c.beginPath()
      c.moveTo(.05,18.7)
      c.quadraticCurveTo(2.4+i*.19,13.4,5.6,7.5+i*.45)
      c.strokeStyle = i%3 === 0 ? '#45defa75' : '#217ece82'
      c.lineWidth = i%3 === 0 ? .028 : .071
      c.stroke()
    }
    c.restore()
  }
  for(let i=0;i<280;i++) {
    const x = 5.34*Math.sin(i*48.125), y = (i*3.719)%19, r = .014+.048*(.5+.5*Math.sin(i))
    round(c,x,y,r,'#8cfdfc6b',.008)
    round(c,x-r*.35,y-r*.45,.26*r,'#fcffffb0')
  }

  // Blend the full-bleed shark artwork into the printed water.
  const decal = canvas(1024,1024)
  decal.drawImage(shark,0,0,1024,1024)
  decal.globalCompositeOperation = 'destination-in'
  const mask = decal.createRadialGradient(512,512,285,512,512,512)
  mask.addColorStop(0,'#fff')
  mask.addColorStop(.61,'#fff')
  mask.addColorStop(1,'#ffffff00')
  decal.fillStyle = mask
  decal.fillRect(0,0,1024,1024)
  c.drawImage(decal.canvas,-3.82,6.64,7.64,7.82)

  for (const path of [outer, ...guides, orbit,...rampRails]) band(c,path,ice,blue)
  for (const [x,y] of pops) {
    halo(c,x,y,1.68,'#00a7cfcc')
    round(c,x,y,1.08,ink)
    round(c,x,y,1.03,ice,.05)
    round(c,x,y,.92,red,.068)
    c.setLineDash([.085,.093])
    round(c,x,y,1.16,ice,.083)
    c.setLineDash([])
  }
  for (const [i,path] of banks.entries()) {
    const s = sides[i]
    band(c,path,gold,red)
    band(c,[[s*5.26,11],[s*4.51,11.9],[s*4.14,13.98],[s*4,15.17],[s*2.51,16.19]],white,blue)
    band(c,[[s*4.86,11.12],[s*3.49,11.93],[s*2.08,15.35]],gold,red)
    fillPath(c,slings[i],ink,0,true)
    for (let j=0;j<3;j++) {
      badge(c,s*(3.49-.31*j),11.87+.68*j,.276,['1K','2K','3K'][j],j===2?gold:ice)
    }
    label(c,s*4.92,14.55,.27,'OUT',gold)
    for (let j=0;j<4;j++) {
      const x=s*4.93,y=12.9+.32*j
      fillPath(c,[[x-.21,y],[x,y+.13],[x+.21,y]],gold,.08)
    }
    label(c,s*4.09,14.4,.27,'750')
  }
  const locations = [[-3,8.08,-.86],[.58,7.66,.25],[2.98,8.21,.91]]
  for(const [i,[x,y,angle]] of locations.entries()) {
    fillPath(c,targets[i],ink,.39)
    arrow(c,x,y,angle,red)
  }
  arrow(c,2,7.33,0,ice)
  label(c,2.02,7.86,.31,'RAMP',ice)
  arrow(c,-3.39,6.32,-.32,ice)
  label(c,-3.38,6.84,.31,'DIVE',ice)
  for (const s of sides) {
    c.save()
    c.scale(s,1)
    for (let j=0;j<3;j++) {
      const x=1.94+.35*j,y=13.94-.76*j
      fillPath(c,[[x-.09,y-.28],[x+.19,y-.2],[x+.08,y+.37],[x-.24,y+.21]],j===0?red:gold)
    }
    c.restore()
  }
  halo(c,0,14.78,2.95,'#021026f2')
  c.save()
  c.shadowColor = '#020c28'
  c.shadowBlur = 14
  c.drawImage(logo,-2.04,13.93,4.08,1.36)
  c.restore()
  for (let j=0;j<5;j++) {
    const offset=j-2
    badge(c,offset*.708,15.61+.105*offset*offset,.3,(j+1)+'X',j===0?gold:ice)
  }
  label(c,0,16.29,.28,'MULTIPLIER',white)
  label(c,0,17.28,.3,'BALL SAVE',white)

  const chute = c.createLinearGradient(5.36,0,6.32,0)
  for (const [v,col] of [[0,'#030f21'],[.42,'#145070'],[.71,'#0f314c'],[1,'#040a17']]) chute.addColorStop(v,col)
  c.fillStyle = chute
  c.fillRect(5.36,3.49,.94,16)
  for (let j=0;j<21;j++) {
    const y=4.3+j*.56
    fillPath(c,[[5.57,y],[5.83,y-.18],[6.09,y]],j%6<3 ? '#46e7f7' : '#147aa0',.129)
  }
  // Contact and cast shadows baked under fixed hardware.
  c.save()
  c.translate(.052,.11)
  c.shadowColor = '#010510'
  c.shadowBlur = 19
  for (const line of [outer,orbit,...guides,...rampRails,...targets,...banks]) fillPath(c,line,'#01071bbf',.2)
  for (const line of slings) fillPath(c,line,ink,.32,true)
  for (const [x,y] of pops) round(c,x,y,.84,'#000716')
  c.restore()
  return texture(c)
}

export function capPrint(kind,number) {
  const c = canvas(256,256)
  c.translate(128,128)
  c.scale(100,100)
  round(c,0,0,1.29,ink)
  if (kind==='target') {
    round(c,0,0,1.22,white)
    round(c,0,0,1.105,red)
    label(c,0,-.08,2.1,String(number))
  } else {
    round(c,0,0,1.23,ice,.08)
    c.setLineDash([.11,.09])
    round(c,0,0,1.065,ice,.1)
    c.setLineDash([])
    round(c,0,0,.93,'#0672a0')
    round(c,0,0,.86,ink)
    label(c,-.025,-.05,1.08,'500')
  }
  return texture(c)
}

// A sheet of silkscreened plastic above each slingshot.
export function plasticPrint(shark,side) {
  const c = canvas(384,640)
  c.drawImage(shark,80,30,900,1150,0,0,384,640)
  c.fillStyle = '#00305172'
  c.fillRect(0,0,384,640)
  if (side<0) { c.translate(384,0); c.scale(-1,1) }
  fillPath(c,[[0,630],[350,0],[380,0],[0,660]],ink)
  for (let i=0;i<4;i++) {
    const x = 252-i*41, y=164+i*82
    fillPath(c,[[x-28,y+66],[x+3,y],[x+51,y+1],[x+17,y+65]],i<3?gold:red)
  }
  return texture(c)
}

export function lightMap() {
  const c = canvas(128,128)
  const glow = c.createRadialGradient(64,64,0,64,64,64)
  for (const [t,a] of [[0,1],[.15,.68],[.33,.29],[.55,.11],[1,0]]) glow.addColorStop(t,'rgba(255,255,255,'+a+')')
  c.fillStyle = glow
  c.fillRect(0,0,128,128)
  return texture(c)
}
