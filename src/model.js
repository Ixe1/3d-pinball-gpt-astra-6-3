import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvas, texture } from './art.js'

export const paint = (color,metalness=.2,roughness=.26,params={}) =>
  new T.MeshStandardMaterial({color,metalness,roughness,...params})
export const lit = color => new T.MeshBasicMaterial({color})
export const steel = paint(0xc2d6eb,.91,.167)
export const dark = paint(0x112339,.67,.26)
export const black = paint(0x06101e,.28,.39)
export const alloy = paint(0x435e74,.79,.27)
export const brass = paint(0xff9b37,.74,.22)
export const enamel = paint(0xff4b0a,.21,.23)
export const ivory = paint(0xfff9e4,.18,.22)
export const sea = paint(0x008cb1,.44,.22)
export const cyan = lit(0x66ffff)
export const amber = lit(0xff9328)
export const orange = lit(0xff4816)
export const bulb = lit(0xfffbcf)

export function mesh(parent,geo,mat,x=0,y=0,h=0) {
  const object = new T.Mesh(geo,mat)
  object.position.set(x,h,y)
  parent.add(object)
  return object
}

export function box(parent,m,x,y,h,w,d,t,r=0) {
  return mesh(parent,r?new RoundedBoxGeometry(w,t,d,2,r):new T.BoxGeometry(w,t,d),m,x,y,h)
}

export function cylinder(parent,m,x,y,h,r,t,n=28) {
  return mesh(parent,new T.CylinderGeometry(r,r,t,n),m,x,y,h)
}

export function circle(parent,m,x,y,h,r) {
  const disc = mesh(parent,new T.CircleGeometry(r,32),m,x,y,h)
  disc.rotation.x = -Math.PI/2
  return disc
}

export function hoop(parent,m,x,y,h,r,wire) {
  const ring = mesh(parent,new T.TorusGeometry(r,wire,8,40),m,x,y,h)
  ring.rotation.x = Math.PI/2
  return ring
}

export function tube(parent,m,points,r,h=0,smooth=false) {
  const verts = points.map(([x,y,z=h]) => new T.Vector3(x,z,y))
  const curve = new T.CatmullRomCurve3(verts)
  if (!smooth) {
    // TubeGeometry samples by distance. Keep the exact corner positions for
    // short segments on a long guide instead of skipping over the bends.
    curve.getPointAt = curve.getPoint
    curve.getTangentAt = curve.getTangent
  }
  return mesh(parent,new T.TubeGeometry(curve,smooth ? verts.length*5 : verts.length-1,r,8,false),m)
}

export function plate(parent,m,points,h,depth,bevel=.02) {
  const shape = new T.Shape(points.map(([x,y]) => new T.Vector2(x,-y)))
  const geo = new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,
    bevelThickness:bevel,bevelSize:bevel,bevelSegments:2})
  geo.rotateX(-Math.PI/2)
  return mesh(parent,geo,m,0,0,h)
}

export function decal(parent,map,points,h) {
  const geo = new T.ShapeGeometry(new T.Shape(points.map(([x,y])=>new T.Vector2(x,-y))))
  geo.computeBoundingBox()
  const {min,max} = geo.boundingBox
  const {uv,position} = geo.attributes
  for(let i=0;i<uv.count;i++) {
    uv.setXY(i,(position.getX(i)-min.x)/(max.x-min.x),(position.getY(i)-min.y)/(max.y-min.y))
  }
  geo.rotateX(-Math.PI/2)
  return mesh(parent,geo,new T.MeshBasicMaterial({map}),0,0,h)
}

export function screw(parent,x,y,h,r=.065) {
  cylinder(parent,steel,x,y,h,r,.044,8)
  box(parent,dark,x,y,h+.023,r*1.4,r*.27,.005).rotation.y = x+y
}

export function post(parent,x,y,h=.47,r=.121) {
  cylinder(parent,alloy,x,y,h*.5,r,h,12)
  cylinder(parent,black,x,y,h*.56,r*1.18,h*.45,16)
  cylinder(parent,steel,x,y,h-.01,r*1.15,.064,16)
  screw(parent,x,y,h+.037,r*.71)
}

// Bake fixed hardware into material batches, retaining each movable assembly.
export function batch(group) {
  group.updateWorldMatrix(true,true)
  const inverse = group.matrixWorld.clone().invert()
  const batches = new Map()
  group.traverse(o => {
    if (!o.isMesh) return
    let geo = o.geometry
    if (geo.index) geo = geo.toNonIndexed()
    else geo = geo.clone()
    if (!geo.attributes.uv) geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2))
    for (const attr of Object.keys(geo.attributes)) if (!['position','uv','normal'].includes(attr)) geo.deleteAttribute(attr)
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld))
    if (!batches.has(o.material)) batches.set(o.material,[])
    batches.get(o.material).push(geo)
    o.geometry.dispose()
  })
  group.clear()
  for (const [material,parts] of batches) {
    mesh(group,mergeGeometries(parts),material)
    for (const g of parts) g.dispose()
  }
}

// Surround the polished metal with a dark studio and broad strip lights.
export function studio() {
  const c = canvas(1024,512)
  const g = c.createLinearGradient(0,0,0,512)
  for (const [t,color] of [[0,'#49789e'],[.19,'#263345'],[.33,'#081626'],[.42,'#152d42'],
    [.48,'#8cbedd'],[.49,'#021427'],[.6,'#061829'],[.9,'#427390'],[1,'#15416c']]) g.addColorStop(t,color)
  c.fillStyle=g
  c.fillRect(0,0,1024,512)
  for (const [x,y,w,h,col] of [
    [40,113,130,36,'#eefaff'],[230,89,9,97,'#7cefff'],[290,65,175,61,'#ffffff'],
    [508,72,54,128,'#67cfff'],[661,18,162,99,'#ffffff'],[907,86,67,125,'#8ecbff'],
    [15,176,202,8,'#ffffff'],[398,174,218,12,'#ffffff'],[645,146,220,8,'#ffebb9'],
    [69,283,116,20,'#005a7f'],[695,260,69,35,'#fe6809'],[292,274,42,64,'#25bbc6'],
  ]) {
    c.fillStyle=col
    c.fillRect(x,y,w,h)
  }
  const tex = texture(c)
  tex.mapping = T.EquirectangularReflectionMapping
  return tex
}
