import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RADIUS } from './layout.js'
import { buildTable } from './table.js'
import { studio, paint, mesh } from './model.js'
import { canvas, texture, lightMap } from './art.js'

async function picture(path) {
  const image=path ? new Image() : document.querySelector('h1 img')
  if(path) image.src=path
  await image.decode()
  return image
}

export async function createView(element) {
  const renderer=new T.WebGLRenderer({canvas:element,antialias:true,alpha:true,powerPreference:'high-performance'})
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(28,1,.3,90)
  const [shark,logo,model]=await Promise.all([
    picture('./art/shark.png'),picture(),
    new GLTFLoader().loadAsync('./models/rescue.glb'),
    document.fonts.load('italic 800 72px "Barlow Condensed"'), document.fonts.load('700 32px Barlow'),
  ])
  scene.environment=studio()
  scene.environmentIntensity=.75
  const key=new T.DirectionalLight(0xfff5df,2.15)
  key.position.set(-5.3,10,6.55)
  key.target.position.set(0,0,9.5)
  const edge=new T.DirectionalLight(0x63caff,1.25)
  edge.position.set(4,4,-9)
  const sky=new T.HemisphereLight(0xceeaff,0x287dc4,.43)
  scene.add(key,edge,sky,key.target)
  const table=buildTable(scene,shark,logo,model.scene)

  // Render the static meshes and their shadows once per camera change. A
  // depth copy lets the moving ball run both above and below the wireforms.
  const cabinet=new T.Scene()
  cabinet.environment=scene.environment
  cabinet.environmentIntensity=scene.environmentIntensity
  const sun=key.clone()
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-9,right:9,bottom:-12,top:12,near:.5,far:30})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.018
  sun.shadow.bias=-.00016
  sun.shadow.radius=4
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  cabinet.add(table.fixed,sun,sun.target,edge.clone(),sky.clone())
  for (const [x,y,h,col,power] of [
    [-2,4,1.6,0x00dfff,4],[4,6,1.6,0x00aaff,2.4],
    [-4,8.62,1.35,0xff550b,3.2],[3.88,8.62,1.35,0xff550b,3.2],
    [0,6.5,1.13,0xff6611,1.75],[-4.1,1.2,2.35,0xff5108,6],[5,1.2,2.35,0xff5108,6],
    [-3.1,14,1.6,0x00aaff,2.4],[3.1,14,1.6,0x00aaff,2.4],
  ]) {
    const light = new T.PointLight(col,power,3.9)
    light.position.set(x,h,y)
    cabinet.add(light)
  }
  const layer = new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1),samples:4,
    minFilter:T.NearestFilter,magFilter:T.NearestFilter,
  })
  const copy = new T.ShaderMaterial({
    uniforms:{ frame:{value:layer.texture}, z:{value:layer.depthTexture} },
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      uniform sampler2D frame;
      uniform sampler2D z;
      varying vec2 coord;
      void main(){
        gl_FragColor=texture2D(frame,coord);
        gl_FragDepth=texture2D(z,coord).r;
        #include <colorspace_fragment>
      }
    `,
  })
  const surface = mesh(scene,new T.PlaneGeometry(2,2),copy)
  surface.frustumCulled=false
  surface.renderOrder=-10

  const ctx=canvas(128,128)
  const gradient=ctx.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0,'#00020b')
  gradient.addColorStop(.46,'#000519bc')
  gradient.addColorStop(1,'#00051900')
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,128,128)
  const shade=new T.MeshBasicMaterial({map:texture(ctx),transparent:true,depthWrite:false})
  const chrome=paint(0xffffff,.98,.065,{envMapIntensity:1.75})
  const movingChrome=paint(0xf3f9ff,.7,.1,{envMapIntensity:2.08})
  const sparkle=lightMap()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const balls=Array.from({length:3},()=>{
    const ball=mesh(scene,new T.SphereGeometry(RADIUS,32,22),chrome)
    const shadow=mesh(scene,new T.PlaneGeometry(1.02,1.02),shade)
    shadow.rotation.x=-Math.PI/2
    const wake = Array.from({length:6},(_,i)=>{
      const sprite = new T.Sprite(new T.SpriteMaterial({color:0x76efff, map:sparkle,
        opacity:.54-i*.08, transparent:true, blending:T.AdditiveBlending,depthWrite:false}))
      sprite.scale.setScalar(i===0?1.18:.8-i*.064)
      scene.add(sprite)
      return sprite
    })
    return {ball,shadow,wake}
  })

  function resize() {
    const w=element.clientWidth,h=element.clientHeight
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio,2000/h))
    renderer.setSize(w,h,false)
    const angle=Math.max(.3,Math.min(.667,.667 + (w/h - .854)*1.38)), dist=34.5
    const at=new T.Vector3(.46,0,9.47)
    camera.position.set(.46,dist*Math.cos(angle),9.47+dist*Math.sin(angle))
    camera.lookAt(at)
    camera.updateMatrixWorld()
    const project=(x,y,h)=>{
      const v=new T.Vector3(x,h,y).applyMatrix4(camera.matrixWorldInverse)
      return [v.x/-v.z,v.y/-v.z]
    }
    const top=project(0,1,3.39)[1], bottom=project(0,19.6,-1)[1]
    const side=project(6.93,19.53,.85)[0]
    camera.aspect=w/h
    const half=Math.max((top-bottom)/1.91,side/(camera.aspect*.952))
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(half))
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[9]=(top+bottom)*.5/half
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    layer.setSize(element.width,element.height)
    renderer.setRenderTarget(layer)
    renderer.render(cabinet,camera)
    renderer.setRenderTarget(null)
  }
  // A safe-area change can resize the canvas without resizing the window.
  // Redraw the frozen frame here as the animation loop stops while paused.
  function redraw() {
    resize()
    renderer.render(scene,camera)
  }
  resize()
  new ResizeObserver(()=>{
    const size = renderer.getSize(new T.Vector2())
    if (size.x!==element.clientWidth || size.y!==element.clientHeight) redraw()
  }).observe(element)
  element.addEventListener('webglcontextrestored',redraw)
  return {
    flash:table.flash,
    render(game,time) {
      table.sync(game,time)
      balls.forEach(({ball,shadow,wake},i)=>{
        const b=game.balls[i]
        ball.visible=shadow.visible=!!b
        const active = !!b && game.phase==='playing'
        ball.material = active ? movingChrome : chrome
        wake.forEach((s,j)=>{
          s.visible = active && !reduced.matches && (j===0 || Math.hypot(b.vx,b.vy)>6)
          if (!s.visible) return
          const dt = j*.009
          s.position.set(b.x-b.vx*dt, b.height+RADIUS, b.y-b.vy*dt)
        })
        if(!b) return
        ball.position.set(b.x,RADIUS+b.height,b.y)
        shadow.position.set(b.x+.036,.048,b.y+.06)
      })
      renderer.render(scene,camera)
    },
  }
}
