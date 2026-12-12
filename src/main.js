import './style.css'
import { createView } from './render.js'
import { Game } from './game.js'
import { STEP } from './physics.js'
import { CabinetSound } from './audio.js'

const $ = selector => document.querySelector(selector)
const menu = $('#menu')
const loading = $('#loading')
const stage = $('#stage')
const targets = [...document.querySelectorAll('#targets i')]
const lives = [...document.querySelectorAll('#balls i')]
const digits = n => n.toString().padStart(8,'0')
const storage = {
  read(key) {
    try { return localStorage.getItem('riptide.'+key) } catch { return null }
  },
  write(key,value) {
    try { localStorage.setItem('riptide.'+key,String(value)) } catch { /* Private or offline session */ }
  },
}
let best = Number(storage.read('best')) || 0
let personalBest = false
const sound = new CabinetSound(storage.read('muted') === 'true')
const game = new Game(onEvent)
let view, lastTime, tick = 0, mode, previousMode
let accumulator = 0
const controls = new Map()
const setText = (el,value) => {
  if (el.textContent !== value) el.textContent = value
}

$('#notice').addEventListener('animationend',e=>e.target.classList.remove('show'))

function notice(text) {
  const label = $('#notice')
  label.classList.remove('show')
  label.textContent = text
  if (text) {
    // Restart for successive awards, even if the same award repeats.
    void label.offsetWidth
    label.classList.add('show')
  }
}

function onEvent({type,index,points}) {
  view.flash(type,index,tick)
  sound.play(type)
  if (game.score>best) {
    personalBest = true
    best = game.score
    storage.write('best',best)
  }
  const reward = points ? ' +'+points.toLocaleString('en-US') : ''
  switch (type) {
    case 'saved': notice('Ball saved!'); break
    case 'skill': notice('Skill shot'+reward); break
    case 'multiply': notice(game.multiplier+'X multiplier'); break
    case 'multiball': notice('Multiball!'+reward); break
    case 'jackpot': notice('Jackpot!'+reward); break
    case 'ramp': notice('Ramp'+reward); break
    case 'drain': notice('Ball lost'); break
    case 'ready': notice('Ball '+game.number); break
    case 'over': openMenu('over'); break
    case 'nudge':
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        stage.animate([{translate:'0 0'},{translate:'0 -5px'},{translate:'0 2px'},{translate:'0 0'}],155)
      }
      break
  }
}

function hud() {
  setText($('#score'),digits(game.score))
  setText($('#best'),digits(best))
  setText($('#ball-index'),game.number+' / 3')
  setText($('#multiplier'),game.multiplier+'X')
  lives.forEach((el,i)=>el.classList.toggle('spent',i>3-game.number))
  targets.forEach((el,i)=>el.classList.toggle('lit',game.targets[i]))
  const count = game.targets.filter(Boolean).length
  $('#targets').setAttribute('aria-label',count+' of 3 targets lit')
  const multi = game.balls.length>1
  setText($('#objective'),multi?'Multiball':'Deep Rescue')
  if (multi !== $('#mission').classList.contains('multi')) {
    $('#mission').classList.toggle('multi',multi)
    $('#instructions').innerHTML=multi
      ? 'Shoot the right ramp for a <strong>50,000 point jackpot!</strong>'
      : 'Hit all three orange targets to activate <strong>multiball.</strong>'
  }
  $('#launch-area').hidden=game.phase!=='ready'
  $('#power').hidden=!game.charging
  $('#power span').style.transform='scaleX('+game.charge+')'
  $('#launch-hint').hidden=game.charging
  setText($('#launch span'),game.charging?'Release to launch':'Launch ball')
  $('#save').hidden=game.save<=0
  setText($('#save b'),Math.ceil(game.save)+'s')
  for (const el of document.querySelectorAll('[data-hold]')) {
    el.classList.toggle('active',pressed(el.dataset.hold))
    el.classList.toggle('cooldown',el.dataset.hold==='nudge' && game.time<game.nudgeUntil)
  }
}

function icon(button,label,asset,key) {
  button.setAttribute('aria-label',label)
  button.title = label+' ('+key+')'
  button.querySelector('use').setAttribute('href','#'+asset)
}
function soundIcon() {
  icon($('#audio'),sound.muted?'Enable sound':'Mute sound',sound.muted?'silent':'volume','M')
}
function toggleSound() {
  sound.muted=!sound.muted
  storage.write('muted',sound.muted)
  sound.unlock()
  sound.volume(menu.open)
  soundIcon()
}
function toggleScreen() {
  if (document.fullscreenElement) document.exitFullscreen().catch(()=>{})
  else if (document.fullscreenEnabled) document.documentElement.requestFullscreen().catch(()=>notice('Full screen unavailable'))
}

function openMenu(next) {
  clearInput()
  sound.volume(next!=='over')
  previousMode = menu.open ? mode : null
  mode = next
  const over = mode==='over'
  const rules = mode==='rules'
  const confirm = mode==='restart'
  $('#rules').hidden=!rules
  $('#summary').hidden=!(over || confirm)
  $('#summary').textContent=confirm?'This will end your current game.':digits(game.score)
  $('#menu-title').textContent=over?(personalBest?'New best!':'Game over'):rules?'How to play':confirm?'Restart game?':'Paused'
  $('#resume').textContent=over?'Play again':rules?'Got it':confirm?'Restart':'Resume'
  $('#show-rules').hidden=rules || confirm || over
  $('#restart').hidden=rules || confirm || over
  $('#close-menu').hidden=over
  if (!menu.open) menu.showModal()
  $('#resume').focus({preventScroll:true})
  menu.scrollTop=0
}
function closeMenu() {
  if (mode==='over') return
  if ((mode==='rules' || mode==='restart') && previousMode==='pause') return openMenu('pause')
  menu.close()
  sound.volume(false)
  document.activeElement.blur()
  lastTime=undefined
}
function resume() {
  if (mode==='over' || mode==='restart') {
    game.reset()
    personalBest=false
    notice('')
    mode='pause'
    hud()
  }
  closeMenu()
}
function pause() {
  if (menu.open) closeMenu()
  else if (view) openMenu('pause')
}
menu.addEventListener('cancel',e=>{ e.preventDefault(); closeMenu() })
$('#resume').onclick=resume
$('#close-menu').onclick=closeMenu
$('#restart').onclick=()=>openMenu('restart')
$('#help').onclick=$('#show-rules').onclick=()=>openMenu('rules')
$('#pause').onclick=pause
$('#audio').onclick=toggleSound
$('#fullscreen').hidden=!document.fullscreenEnabled
$('#fullscreen').onclick=toggleScreen
// Keep Space available for launch after a pointer click on a toolbar button.
document.querySelector('nav').addEventListener('click',e=>{
  if (e.detail>0) e.target.closest('button')?.blur()
})
document.addEventListener('fullscreenchange',()=>{
  const full = document.fullscreenElement
  icon($('#fullscreen'),full?'Exit full screen':'Full screen',full?'exit-full':'full','F')
})

const keys = {ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'nudge',Space:'launch'}
function pressed(action) { return [...controls.values()].includes(action) }
function press(id,action) {
  if (!view || menu.open || controls.has(id)) return
  sound.unlock()
  const already=pressed(action)
  controls.set(id,action)
  if (already) return
  if (action==='launch') game.startCharge()
  else if (action==='nudge') game.nudge()
  else {
    game.flip(action==='left'?0:1)
    sound.play('flip')
  }
}
function release(id,abort=false) {
  const action=controls.get(id)
  controls.delete(id)
  if (!action || pressed(action)) return
  if (action==='launch') {
    if (abort) game.cancelCharge()
    else game.launch()
  } else if (action!=='nudge') {
    game.held[action==='left'?0:1]=false
    if (!abort) sound.play('return')
  }
}
function clearInput() {
  for (const id of controls.keys()) release(id,true)
}

window.addEventListener('keydown',e=>{
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if (menu.open) {
    if (e.code==='KeyP' && !e.repeat) closeMenu()
    return
  }
  if (!view) return
  if (e.code==='Space' && e.target instanceof HTMLButtonElement && e.target.id!=='launch') return
  if (keys[e.code]) {
    e.preventDefault()
    if (!e.repeat) press(e.code,keys[e.code])
  } else if (!e.repeat) {
    if (e.code==='KeyP' || e.code==='Escape') {
      e.preventDefault()
      pause()
    }
    if (e.code==='KeyM') toggleSound()
    if (e.code==='KeyF') toggleScreen()
  }
})
window.addEventListener('keyup',e=>release(e.code))
for (const el of [stage,...document.querySelectorAll('[data-hold]')]) {
  el.addEventListener('pointerdown',e=>{
    if (e.button!==0) return
    e.preventDefault()
    el.setPointerCapture(e.pointerId)
    const action=el.dataset.hold || (e.clientX<innerWidth/2?'left':'right')
    press(e.pointerId,action)
  })
  el.addEventListener('lostpointercapture',e=>release(e.pointerId,true))
  el.addEventListener('pointercancel',e=>release(e.pointerId,true))
  el.addEventListener('pointerup',e=>release(e.pointerId))
  if (el.dataset.hold) el.addEventListener('click',e=>{
    if (e.detail!==0) return
    press('keyboard',el.dataset.hold)
    setTimeout(()=>release('keyboard'),100)
  })
}
function leave() {
  clearInput()
  if (!menu.open && (game.phase==='playing' || game.phase==='between')) openMenu('pause')
}
window.addEventListener('blur',leave)
document.addEventListener('visibilitychange',()=>{ if (document.hidden) leave() })

function frame(ms) {
  if (!menu.open) {
    const dt = lastTime===undefined ? 0 : Math.min(.1,(ms-lastTime)*.001)
    lastTime=ms
    accumulator+=dt
    tick+=dt
    while (accumulator>=STEP) {
      game.step()
      accumulator-=STEP
    }
    hud()
    view.render(game,tick)
  }
  requestAnimationFrame(frame)
}

async function boot() {
  soundIcon()
  hud()
  try {
    view = await createView($('#table'))
    view.render(game,0)
    loading.hidden=true
    requestAnimationFrame(frame)
  } catch (error) {
    loading.textContent='Unable to load the table. Check WebGL 2 and reload.'
    console.error(error)
  }
}
boot()
