import * as T from 'three'
import { fieldPrint, capPrint, plasticPrint, canvas, texture, lightMap, ink, ice, gold } from './art.js'
import { FLIPPER, SHOOTER, sides, outer, orbit, divider, guides, pops, slings, targets, banks, rampRails, ramp, arc } from './layout.js'
import { mesh, box, cylinder, circle, tube, hoop, plate, decal, post, screw, paint, batch, lit,
  black, dark, alloy, steel, amber, brass, ivory, sea, orange, enamel, cyan, bulb } from './model.js'

const darkGlass = paint(0x005a80,.4,.2)
const ruby = paint(0xad1802,.28,.2,{emissive:0x760e01})
const diode = lit(0xeaffff)

function buildCabinet(group,glow) {
  box(group,black,.46,9.47,-.53,12.83,20.25,.93,.18)
  box(group,alloy,.46,9.47,-.16,12.69,20.15,.24,.08)
  box(group,dark,.46,9.32,-.04,12.4,20.05,.066)
  for (const s of sides) {
    const x=.46+s*6.077
    box(group,dark,x,9.41,.19,.52,20.1,1.14,.093)
    box(group,steel,x+s*.13,9.41,.71,.154,19.94,.133,.046)
    box(group,alloy,x-s*.187,9.41,.65,.102,19.94,.103,.024)
    box(group,black,x-s*.046,9.41,.763,.198,19.91,.034)
    box(group,cyan,x-s*.056,9.32,.786,.056,19.4,.015)
    for (let j=0;j<6;j++) {
      const y=.39+j*3.64
      box(group,alloy,x,y,.784,.442,.415,.076,.031)
      screw(group,x,y,.843,.109)
      glow(x,y+.56,.83,.73,0x00baff,.45)
    }
    for (let j=0;j<4;j++) {
      box(group,orange,x+s*.279,2.65+4.51*j,.36,.022,3.08,.055)
    }
  }
  box(group,dark,.46,-.28,.45,12.78,.79,1.9,.13)
  box(group,steel,.46,-.57,1.362,12.6,.137,.122,.05)
  box(group,alloy,.46,.035,.89,12.42,.24,1.05,.055)
  box(group,black,.46,.175,.91,12.22,.105,.77)
  box(group,cyan,.46,.243,1.17,11.81,.042,.046)
  for(const s of sides) {
    for(let i=0;i<13;i++) {
      const x=.46+s*(2.63+i*.234)
      box(group,i%4===0?cyan:alloy,x,.251,.79,.115,.071,.418).rotation.z=-s*.37
    }
    const x=.46+s*4.78
    cylinder(group,dark,x,.52,.65,.78,1.32)
    hoop(group,steel,x,.52,1.31,.66,.067)
    cylinder(group,black,x,.52,1.35,.543,.145)
    hoop(group,brass,x,.52,1.39,.474,.055)
    cylinder(group,ruby,x,.52,1.47,.388,.15)
    mesh(group,new T.SphereGeometry(.367,20,12),orange,x,.52,1.51).scale.y=.76
    hoop(group,amber,x,.52,1.53,.353,.027)
    glow(x,.56,1.76,2.11,0xff4509,.78)
    for(let i=0;i<5;i++) {
      const xx=x-s*(.97+.285*i)
      cylinder(group,black,xx,.013,1.44,.115,.06,12)
      circle(group,i%2?amber:bulb,xx,.013,1.481,.083)
      glow(xx,.013,1.51,.59,0xff781f,.44)
    }
  }
  box(group,dark,.45,19.37,.03,12.7,.407,1.01,.09)
  box(group,steel,.45,19.3,.53,12.58,.26,.125,.05)
  box(group,alloy,.45,19.556,.19,12.55,.036,.13)
  box(group,cyan,.45,19.58,.17,11.96,.024,.029)
}

function lanes(group,glow) {
  for (const path of [outer,divider,orbit,...guides,...rampRails]) {
    tube(group,alloy,path,.086,.156)
    tube(group,steel,path,.077,.317)
    tube(group,path===outer||path===orbit?cyan:steel,path,.042,.432)
    if (path!==outer) for(const [x,y] of [path[0],path[path.length-1]]) post(group,x,y,.457,.093)
  }
  for (const [i,path] of banks.entries()) {
    const s=sides[i]
    plate(group,dark,path,.03,.365,.055)
    plate(group,alloy,path,.416,.065,.042)
    plate(group,darkGlass,path,.51,.014,.01)
    tube(group,steel,path,.088,.237)
    tube(group,cyan,path.slice(0,3),.047,.54)
    tube(group,cyan,path.slice(3),.047,.54)
    for(let j=0;j<3;j++) {
      const x=s*(4.24+j*.361)
      cylinder(group,black,x,8.96,.56,.155,.092,12)
      circle(group,bulb,x,8.96,.61,.09)
      glow(x,8.96,.65,.66,0xff7c0b,.77)
    }
    for(const [x,y] of [path[1],path[4]]) screw(group,x,y,.57,.097)
    for(const [a,b] of [[path[0],path[1]],[path[4],path[5]]]) {
      tube(group,steel,[[...a,.367],[...b,.367]],.062)
    }
  }
  for(const s of sides) {
    const x=s*4.54
    post(group,x,15.14)
    post(group,x,12.79)
    tube(group,steel,[[x,12.93,.34],[x,13.24,.62],[x,14.77,.62],[x,15.12,.34]],.04,0,true)
    for(const y of [11.24,11.65,12.06]) {
      circle(group,brass,s*4.91,y,.02,.147)
      circle(group,amber,s*4.91,y,.033,.108)
      glow(s*4.91,y,.055,.54,0xff9221,.5)
    }
  }
  // One-way gate above the shooter channel.
  tube(group,steel,[[5.19,2.9,.53],[6.29,2.9,.53]],.04)
  for(let i=0;i<6;i++) box(group,i%2?black:amber,5.39+i*.14,2.9,.39,.14,.038,.208)
  // Elevated rail around the orbit, tied to the lower guides at the sleepers.
  const left = [[-3.77,7.36,.28],[-4.48,6.54,.63],[-4.76,5.39,.78],[-4.76,3.58,.82],
    ...arc(-2.12,3.58,2.64,Math.PI,Math.PI*1.5,12).slice(1).map(p=>[...p,.82]),[-1.31,.94,.82]]
  for(const d of [-.424,.424]) {
    tube(group,steel,offset(left,d),.055,0,true)
    tube(group,d<0?cyan:amber,offset(left,d,.075),.024,0,true)
  }
  for(let j=1;j<left.length-1;j+=2) {
    const [x,y,h]=left[j]
    const cross=offset(left,-.43)[j], end=offset(left,.43)[j]
    tube(group,alloy,[cross,end],.042)
    glow(x,y,h+.031,.8,0x00aeff,.27)
  }
}

function offset(p,d,h=0) {
  return p.map(([x,y,z],i)=>{
    const a=p[Math.max(i-1,0)], b=p[Math.min(i+1,p.length-1)]
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
    return [x-Math.sin(angle)*d,y+Math.cos(angle)*d,z+h]
  })
}

function wireRamp(group,glow) {
  const track = ramp.getSpacedPoints(100).map(v=>[v.x,v.z,v.y])
  for(const side of sides) {
    tube(group,steel,offset(track,side*.152,.015),.045)
    tube(group,steel,offset(track,side*.37,.29),.056)
    tube(group,cyan,offset(track,side*.373,.367),.027)
    tube(group,brass,offset(track,side*.36,.135),.037)
  }
  for(let j=3;j<100;j+=7) {
    const cross=[[-.37,.316],[-.37,.02],[-.24,-.045],[.24,-.045],[.37,.02],[.37,.316]]
    tube(group,steel,cross.map(([d,h])=>offset(track,d,h)[j]),.031,0,true)
    if (j%3===0) {
      const [x,y,h]=offset(track,-.37)[j]
      post(group,x,y,h+.25,.087)
      glow(x,y,h+.39,.75,0x00ebff,.48)
    }
  }
  for(const side of sides) {
    const x=1.98+side*.62
    post(group,x,7.123,.66,.136)
    cylinder(group,cyan,x,7.123,.73,.093,.09)
    glow(x,7.13,.77,.82,0x00edff,.73)
  }
}

function apron(group,glow,logo) {
  box(group,black,0,18.76,.055,10.56,.89,.093)
  for(const s of sides) {
    const shape=[[5.28,15.76],[4.72,15.76],[4.16,16.39],[1.31,18.38],[1.31,19.25],[5.28,19.25]].map(([x,y])=>[x*s,y])
    plate(group,black,shape,.025,.35,.043)
    plate(group,alloy,shape,.41,.032,.034)
    plate(group,dark,shape,.469,.064,.014)
    tube(group,steel,shape.slice(0,5),.052,.524)
    tube(group,cyan,shape.slice(1,4),.025,.588)
    for(const x of [1.61,4.99]) screw(group,x*s,18.92,.58,.074)
    for(let i=0;i<5;i++) {
      const x=(1.915+i*.352)*s
      box(group,i<3?cyan:orange,x,18.83,.557,.193,.237,.022).rotation.y=-.49*s
    }
    const ctx=canvas(640,160)
    ctx.fillStyle=ink
    ctx.fillRect(0,0,640,160)
    ctx.strokeStyle=ice
    ctx.lineWidth=9
    ctx.strokeRect(5,5,630,150)
    if (s<0) {
      ctx.drawImage(logo,132,16,376,128)
    } else {
      ctx.textAlign='center'
      ctx.fillStyle=gold
      ctx.font='italic 800 88px "Barlow Condensed"'
      ctx.fillText('DEEP RESCUE',320,90)
      ctx.fillStyle=ice
      ctx.font='700 34px Barlow'
      ctx.fillText('1  +  2  +  3     /     MULTIBALL',320,133)
    }
    const sign=mesh(group,new T.PlaneGeometry(2.425,.61),new T.MeshBasicMaterial({map:texture(ctx)}),3.915*s,17.9,.562)
    sign.rotation.order='YXZ'
    sign.rotation.x=-Math.PI/2
    sign.rotation.y=.31*s
    for(let i=0;i<3;i++) {
      const x=s*(4.46+i*.213)
      box(group,i<2?amber:orange,x,18.78,.563,.11,.32,.032).rotation.y=-s*.37
      glow(x,18.78,.58,.46,0xff660b,.36)
    }
  }
}

function slingshots(group,glow,shark) {
  for(const [i,path] of slings.entries()) {
    const loop=[...path,path[0]]
    plate(group,black,path,.048,.286,.071)
    tube(group,ivory,loop,.111,.25)
    plate(group,sea,path,.4,.075,.085)
    plate(group,black,path,.501,.019,.053)
    decal(group,plasticPrint(shark,sides[i]),path,.583)
    tube(group,cyan,loop,.029,.589)
    for(const [x,y] of path) {
      cylinder(group,steel,x,y,.591,.123,.087,16)
      screw(group,x,y,.664,.083)
    }
    const [a,b]=path
    for(let j=1;j<=3;j++) {
      const u = .16+j*.176
      const x = a[0]+(b[0]-a[0])*u, y = a[1]+(b[1]-a[1])*u
      glow(x,y,.54,.941,0x00eaff,.66)
    }
  }
}

function popBumpers(group,glow) {
  const top = new T.MeshBasicMaterial({map:capPrint('pop')})
  return pops.map(([x,y])=>{
    cylinder(group,black,x,y,.05,.806,.095)
    cylinder(group,steel,x,y,.141,.739,.103)
    cylinder(group,sea,x,y,.25,.606,.18)
    hoop(group,cyan,x,y,.236,.693,.06)
    cylinder(group,alloy,x,y,.49,.474,.26)
    cylinder(group,ivory,x,y,.66,.702,.094)
    hoop(group,steel,x,y,.628,.724,.066)
    cylinder(group,sea,x,y,.794,.692,.19)
    hoop(group,cyan,x,y,.776,.707,.066)
    hoop(group,steel,x,y,.857,.663,.038)
    hoop(group,diode,x,y,.892,.587,.04)
    circle(group,top,x,y,.895,.563)
    for(let i=0;i<10;i++) {
      const a=i*Math.PI/5
      const bx=x+.68*Math.sin(a), by=y+.68*Math.cos(a)
      cylinder(group,black,bx,by,.887,.039,.045,8)
      circle(group,bulb,bx,by,.912,.026)
    }
    glow(x,y,.28,3.28,0x00caff,.8)
    return glow(x,y,.94,2.95,0x47faff,.36)
  })
}

function beacons(scene,group,glow) {
  return targets.map(([a,b],i)=>{
    const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2
    const angle=-Math.atan2(b[1]-a[1],b[0]-a[0])
    const lamp = lit(0xff5f13)
    box(group,black,x,y,.32,1.13,.298,.61,.055).rotation.y=angle
    box(scene,lamp,x,y,.472,1.025,.334,.395,.047).rotation.y=angle
    box(group,amber,x,y,.698,1.082,.245,.043).rotation.y=angle
    for(const [px,py] of [a,b]) post(group,px,py,.724,.111)
    cylinder(group,brass,x,y,.709,.434,.084)
    hoop(group,black,x,y,.789,.39,.059)
    hoop(scene,lamp,x,y,.837,.354,.048)
    const sign = circle(scene,new T.MeshBasicMaterial({map:capPrint('target',i+1)}),x,y,.859,.305)
    const halo = glow(x,y,.793,1.97,0xff5707,.87)
    return {lamp,halo,sign}
  })
}

function flipper(scene,side) {
  const group=new T.Group()
  scene.add(group)
  const {x,y,base,tip,length}=FLIPPER
  group.position.set(x*side,0,y)
  function surface(mat,inset,h,d) {
    const path=[...arc(0,0,base-inset,Math.PI/2,1.5*Math.PI,14),
      ...arc(length,0,tip-inset,-Math.PI/2,Math.PI/2,14)]
    plate(group,mat,path,h,d,.015)
  }
  surface(black,0,.033,.089)
  surface(enamel,.003,.119,.226)
  surface(orange,.008,.26,.059)
  surface(ivory,.046,.337,.07)
  surface(enamel,.087,.418,.013)
  screw(group,0,0,.465,.092)
  for(let j=0;j<3;j++) {
    box(group,ivory,.276+j*.134,0,.45,.059,.218-.014*j,.011).rotation.y=.42
  }
  batch(group)
  group.scale.x=-side
  return group
}

function plunger(scene) {
  const piston = new T.Group()
  piston.position.set(SHOOTER.x,0,SHOOTER.y+.343)
  scene.add(piston)
  box(piston,black,0,0,.246,.72,.144,.418,.06)
  box(piston,steel,0,.11,.246,.673,.106,.412,.042)
  box(piston,enamel,0,.21,.246,.567,.112,.369,.039)
  const spring=new T.Group()
  spring.position.set(SHOOTER.x,.233,19.19)
  scene.add(spring)
  const helix=Array.from({length:154},(_,i)=>[.224*Math.cos(i*.43),-1.929*i/153,.191*Math.sin(i*.43)])
  tube(spring,steel,helix,.044)
  cylinder(spring,alloy,0,-.948,0,.089,1.955).rotation.x=Math.PI/2
  return {piston,spring}
}

export function buildTable(scene,shark,logo,sub) {
  const fixed=new T.Group()
  scene.add(fixed)
  const glowTexture = lightMap()
  function glow(x,y,h,size,color,strength) {
    const sprite = new T.Sprite(new T.SpriteMaterial({map:glowTexture, color, opacity:strength,
      blending:T.AdditiveBlending, transparent:true, depthWrite:false}))
    sprite.position.set(x,h,y)
    sprite.scale.setScalar(size)
    sprite.material.depthTest=false
    scene.add(sprite)
    return sprite
  }
  const map = fieldPrint(shark,logo)
  const field=mesh(fixed,new T.PlaneGeometry(12,19.5),paint(0xffffff,.035,.48,{map,emissiveMap:map,emissive:0x727272}),.45,9.75,0)
  field.rotation.x = -Math.PI/2
  buildCabinet(fixed,glow)
  lanes(fixed,glow)
  apron(fixed,glow,logo)
  slingshots(fixed,glow,shark)
  wireRamp(fixed,glow)
  const popLights=popBumpers(fixed,glow)
  const lights=beacons(scene,fixed,glow)
  const bats=sides.map(s=>flipper(scene,s))
  const {piston,spring}=plunger(scene)
  sub.position.set(.013,1.722,1.01)
  sub.scale.setScalar(.961)
  sub.rotation.y=.19
  sub.rotation.z=.045
  fixed.add(sub)
  for(const s of sides) {
    post(fixed,s*.806,1.3,.906,.105)
    glow(-1.491,1.29+s*.624,1.341,1.298,0x7dffff,.725)
  }
  const multiplier=sides.flatMap(s=>[1,2].map(i=>i*s))
  multiplier.push(0)
  const bonus=multiplier.map(i=>glow(i*.708,15.61+i*i*.105,.046,.876,0xff9411,.63))
  const saveLamp=lit(0x22ee99)
  circle(fixed,black,0,16.841,.013,.266)
  hoop(fixed,steel,0,16.841,.035,.209,.032)
  circle(scene,saveLamp,0,16.841,.04,.176)
  const saveGlow=glow(0,16.84,.064,1.16,0x00ffbb,.69)
  batch(fixed)
  fixed.traverse(o=>{
    if (!o.isMesh) return
    o.castShadow=true
    o.receiveShadow=true
  })
  const flashes=new Map()
  return {
    fixed,
    flash(type,i,t) { flashes.set(type+i,t) },
    sync(game,t) {
      const litTime=(type,i)=>Math.max(0,1-(t-(flashes.get(type+i)??-1))*3.9)
      bats.forEach((bat,i)=>{bat.rotation.y=game.bats[i].side*game.bats[i].angle})
      piston.position.z=SHOOTER.y+.343+.88*game.charge
      spring.scale.z=1-game.charge*.46
      for (const [i,l] of lights.entries()) {
        const on = game.targets[i]
        l.lamp.color.setHex(on?0x1cffee:0xff5f13)
        l.halo.material.color.setHex(on?0x1dffff:0xff5508)
        l.sign.visible=!on
        l.halo.material.opacity=(on?.52:.8)+.155*Math.cos(t*4-2*i)+litTime('target',i)
      }
      popLights.forEach((l,i)=>{l.material.opacity=.25+.09*Math.cos(t*3+i*2)+litTime('pop',i)*1.6})
      for (const [i,b] of bonus.entries()) b.visible=multiplier[i]+3===game.multiplier
      saveGlow.visible=game.save>0 || game.phase==='ready'
      saveGlow.material.opacity=game.save<3?.47+.22*Math.sin(t*9):.7
      saveLamp.color.setHex(saveGlow.visible?0x14fcac:0x0f424e)
    },
  }
}
