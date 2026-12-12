// Exercise the distributable with network access disabled. A controllable
// animation clock lets us replay the same skill shot regardless of GPU speed.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const browser = await chromium.launch({
  channel:'chrome',
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({viewport:{width:800,height:510},offline:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,240))})
  page.on('request',r=>{if (/^https?:/.test(r.url())) errors.push('Network request '+r.url())})
  await page.addInitScript(()=>{
    const frames=[]
    let time=0
    window.requestAnimationFrame = fn=>frames.push(fn)
    window.advance = ms=>{
      do {
        const dt=Math.min(100,ms)
        ms-=dt
        time+=dt
        for (const fn of frames.splice(0)) fn(time)
      } while (ms>0)
    }
  })
  const advance = ms=>page.evaluate(n=>window.advance(n),ms)
  const text = sel=>page.locator(sel).textContent()
  const visible = sel=>page.locator(sel).isVisible()
  const click = sel=>page.locator(sel).click()
  const key = page.keyboard
  async function boot() {
    await page.locator('#loading').waitFor({state:'hidden',timeout:30000})
    await advance(0)
    assert.equal(await text('#score'),'00000000')
    assert.ok(await visible('#launch'))
  }
  await page.goto(pathToFileURL(resolve('dist/Riptide.html')).href)
  await boot()

  await click('#help')
  assert.ok(await visible('#rules'))
  await key.press('Escape')
  await click('#audio')
  assert.equal(await page.locator('#audio').getAttribute('aria-label'),'Enable sound')
  await key.press('m')
  await key.down('Space')
  await advance(480)
  assert.ok(await visible('#power'))
  await key.press('p')
  await key.up('Space')
  await click('#show-rules')
  await click('#resume')
  assert.equal(await text('#menu-title'),'Paused')
  await click('#resume')
  await advance(0)
  assert.ok(await visible('#launch-hint'))
  await key.down('Space')
  await advance(810)
  await key.up('Space')
  await advance(50)
  assert.equal(await text('#score'),'00010000')
  assert.ok(await visible('#save'))
  assert.ok(!await visible('#launch'))
  await key.press('Escape')
  const score=await text('#score')
  await advance(3200)
  assert.ok(await visible('dialog'))
  assert.equal(await text('#score'),score)
  await key.press('Escape')
  await advance(0)
  await advance(3000)
  assert.equal(await text('#notice'),'Ball saved!')
  assert.ok(!await visible('#save'))
  await advance(8500)
  assert.equal(await text('#objective'),'Multiball')
  assert.equal(await page.locator('#targets i.lit').count(),3)
  assert.ok(Number(await text('#score'))>30000)
  await advance(7200)
  assert.equal(await text('#ball-index'),'2 / 3')
  assert.equal(await text('#objective'),'Deep Rescue')
  assert.equal(await page.locator('#targets i.lit').count(),0)
  await click('#launch')
  await advance(100)
  assert.ok(!await visible('#launch'))
  await advance(16000)
  assert.equal(await text('#ball-index'),'3 / 3')
  await key.down('Space')
  await advance(1200)
  await key.up('Space')
  await advance(16000)
  assert.ok(await visible('dialog'))
  assert.equal(await text('#resume'),'Play again')
  const best=await text('#best')
  assert.equal(best,await text('#score'))
  await click('#resume')
  await advance(0)
  assert.equal(await text('#ball-index'),'1 / 3')
  assert.equal(await text('#score'),'00000000')
  assert.equal(await text('#best'),best)
  console.log('Offline game, skill shot, save, multiball, three drains and replay passed')

  await key.press('m')
  await page.setViewportSize({width:390,height:844})
  await page.reload()
  await boot()
  assert.equal(await text('#best'),best)
  assert.equal(await page.locator('#audio').getAttribute('aria-label'),'Enable sound')
  const touch=await page.context().newCDPSession(page)
  await touch.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:47,bottom:34}})
  const bounds=async sel=>{
    const b=await page.locator(sel).boundingBox()
    assert.ok(b,sel+' is missing')
    return {...b,bottom:b.y+b.height,right:b.x+b.width}
  }
  assert.ok((await bounds('nav')).y>=47)
  assert.ok((await bounds('#touchpad')).bottom<=810.1)
  const point=async (sel,id)=>{
    const {x,y,width,height}=await page.locator(sel).boundingBox()
    return {x:x+width/2,y:y+height/2,id}
  }
  const send=(type,...touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints})
  const left=await point('#touchpad [data-hold=left]',0)
  const right=await point('#touchpad [data-hold=right]',1)
  await send('touchStart',left,right)
  await advance(80)
  assert.equal(await page.locator('#touchpad .active').count(),2)
  await send('touchEnd')
  await advance(120)
  assert.equal(await page.locator('#touchpad .active').count(),0)
  const launch=await point('#launch',0)
  await send('touchStart',launch)
  await advance(810)
  const power=await bounds('#power')
  assert.ok((await bounds('#mission')).bottom < power.y)
  assert.ok((await bounds('#targets')).bottom < power.y)
  assert.ok(power.bottom < (await bounds('#touchpad')).y)
  assert.ok((await bounds('#table')).bottom < (await bounds('#mission')).y)
  await send('touchEnd')
  await advance(100)
  assert.equal(await text('#score'),'00010000')
  const save=await bounds('#save')
  assert.ok(save.bottom < (await bounds('#touchpad')).y)
  assert.ok((await bounds('#targets')).right < save.x)
  await advance(1400)
  await page.locator('#touchpad [data-hold=nudge]').tap()
  await advance(80)
  assert.ok(await visible('#touchpad .cooldown'))
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  assert.equal(await text('#menu-title'),'Paused')
  await click('#restart')
  await click('#resume')
  await advance(0)
  assert.equal(await text('#score'),'00000000')
  assert.ok(await visible('#launch'))
  for (const [width,inset] of [[844,47],[480,0]]) {
    await touch.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:inset,right:inset,bottom:inset?21:0,top:0}})
    await page.setViewportSize({width,height:390})
    const table=await bounds('#stage')
    for(const sel of ['#score','#balls i:first-child','.bonus','.controls']) {
      const b=await bounds(sel)
      assert.ok(b.x>=inset && b.right<=table.x,sel+' exceeds the left column at '+width)
    }
    for (const sel of ['#mission','#launch']) {
      const b=await bounds(sel)
      assert.ok(b.x>=table.right && b.right<=width-inset,sel+' exceeds the right column at '+width)
    }
  }
  assert.deepEqual(errors,[])
  console.log('Offline high score and mute persistence, multitouch, nudge, auto-pause and restart passed')
} finally {
  await browser.close()
}
