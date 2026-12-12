import { RADIUS, FLIPPER, SHOOTER, slings, pops, targets, guides, outer, divider, banks, orbit, rampRails, ramp } from './layout.js'

export const STEP = 1 / 240
export const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value))

// Resolve contacts against a line swept by a disc. Flipper surface velocity
// varies along the bat and is zero at its pivot.
function contact(ball, a, b, radius, bounce, omega = 0, taper = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const u = clamp(((ball.x-a[0])*dx + (ball.y-a[1])*dy) / (dx*dx + dy*dy || 1), 0, 1)
  const ox = ball.x - a[0] - dx*u, oy = ball.y - a[1] - dy*u
  const separation = RADIUS + radius - taper*u
  if (ox*ox + oy*oy >= separation*separation) return
  const distance = Math.hypot(ox,oy)
  const nx = distance ? ox/distance : 0, ny = distance ? oy/distance : 1
  ball.x += nx*(separation - distance)
  ball.y += ny*(separation - distance)
  const attack = (ball.vx + omega*dy*u)*nx + (ball.vy - omega*dx*u)*ny
  if (attack >= 0) return
  const impulse = -attack * (1+bounce)
  ball.vx += impulse*nx
  ball.vy += impulse*ny
  return { nx, ny, speed: -attack, u }
}

const walls = []
function wall(points,radius,bounce,kind,index) {
  for (let i=1;i<points.length;i++) {
    const a = points[i-1], b = points[i]
    const pad = RADIUS + radius
    walls.push({ a,b,radius,bounce,kind,index,
      left: Math.min(a[0],b[0])-pad, right: Math.max(a[0],b[0])+pad,
      top: Math.min(a[1],b[1])-pad, bottom: Math.max(a[1],b[1])+pad })
  }
}
wall(outer,.065,.32)
wall(divider,.075,.44)
wall(orbit,.08,.55)
for (const path of rampRails) wall(path,.082,.41)
for (const path of guides) wall(path,.079,.26)
for (const bank of banks) {
  wall(bank.slice(0,3),.092,.58)
  wall(bank.slice(3),.092,.63)
}
for (const [i,points] of targets.entries()) wall(points,.124,.81,'target',i)
for (const [i,p] of pops.entries()) wall([p,p],.69,.86,'pop',i)
for (const [i,[a,b,c]] of slings.entries()) {
  wall([a,b],.133,.78,'sling',i)
  wall([b,c,a],.133,.37)
}

export function makeBall(x=SHOOTER.x, y=SHOOTER.y, vx=0, vy=0) {
  return { x,y,vx,vy, height:0, rail:0, locks:{}, quiet:0, lane:false, shooting:x>5.36 }
}

export function rotateBats(bats,held) {
  for (const [index,bat] of bats.entries()) {
    const target = held[index] ? FLIPPER.up : FLIPPER.rest
    const delta = clamp(target-bat.angle,-15.8*STEP,10.5*STEP)
    bat.angle += delta
    bat.omega = -bat.side*delta/STEP
  }
}

function onRail(ball) {
  ball.rail += STEP / 1.55
  const point = ramp.getPointAt(Math.min(1,ball.rail))
  ball.x = point.x
  ball.y = point.z
  ball.height = point.y
  if (ball.rail >= 1) {
    ball.rail = 0
    ball.height = 0
    ball.vx = -.55
    ball.vy = 7.2
  }
}

export function simulate(ball,bats,time,hit) {
  if (ball.rail) return onRail(ball)
  const fromY = ball.y
  ball.vy += 15.8*STEP
  ball.vx *= 1 - .104*STEP
  ball.vy *= 1 - .104*STEP
  ball.x += ball.vx*STEP
  ball.y += ball.vy*STEP

  if (ball.shooting && ball.x < 4.3) ball.shooting = false
  // Spring gate above the plunger closes after the ball clears the launch lane.
  if (!ball.shooting && ball.x > 5.23 && ball.y < 4) {
    contact(ball,[5.19,2.9],[6.3,2.9],.04,.57)
  }

  if (fromY >= 7.16 && ball.y < 7.16 && ball.x > 1.54 && ball.x < 2.47 && ball.vy < -6) {
    ball.rail = .0001
    ball.vx = ball.vy = 0
    hit('ramp',0,ball)
    return
  }

  let cradled = false
  for (let pass=0;pass<2;pass++) {
    for (const w of walls) {
      if (ball.x<w.left || ball.x>w.right || ball.y<w.top || ball.y>w.bottom) continue
      const impact = contact(ball,w.a,w.b,w.radius,ball.shooting ? .015 : w.bounce)
      if (!impact || !w.kind || impact.speed < .7) continue
      const key = w.kind + w.index
      if (ball.locks[key] > time) continue
      ball.locks[key] = time + .115
      if (w.kind === 'pop' || w.kind === 'sling' && impact.u > .05 && impact.u < .94) {
        const {nx,ny} = impact
        const power = w.kind === 'pop' ? 13.7 : 8 + 3*impact.u
        const kick = Math.max(0, power - (ball.vx*nx + ball.vy*ny))
        ball.vx += nx*kick
        ball.vy += ny*kick
        if (w.kind === 'sling') ball.vy -= 3 + 6*impact.u
      }
      hit(w.kind,w.index,ball)
    }
    if (ball.y > 15) for (const {side,angle,omega} of bats) {
      const {x,y,length,base,tip,up} = FLIPPER
      const a = [side*x,y]
      const b = [side*(x-length*Math.cos(angle)), y+length*Math.sin(angle)]
      const impact = contact(ball,a,b,base,omega ? .52 : .23,omega,base-tip)
      if (!impact) continue
      if (impact.speed > 3 && !(ball.locks.bat > time)) {
        hit('bat',0,ball)
        ball.locks.bat = time+.09
      }
      if (angle === up && impact.ny < 0) cradled = true
    }
  }
  const speed = Math.hypot(ball.vx,ball.vy)
  if (speed>30) {
    ball.vx *= 30/speed
    ball.vy *= 30/speed
  }
  if (!ball.lane && fromY<14 && ball.y>=14 && Math.abs(ball.x)>3.86) {
    ball.lane = true
    hit('lane',ball.x<0?0:1,ball)
  }
  if (ball.y<12) ball.lane = false
  // Free a ball resting against a post. A deliberate flipper catch can be held.
  ball.quiet = speed < .9 && !cradled && ball.y < 16.45 ? ball.quiet+STEP : 0
  if (ball.quiet > 1.6) {
    ball.vx = ball.x>0 ? -4 : 4
    ball.vy = -6
    ball.quiet = 0
  }
}

export function separate(a,b) {
  if (a.rail || b.rail) return
  const dx = a.x-b.x, dy = a.y-b.y
  const d = Math.hypot(dx,dy)
  if (d>=2*RADIUS) return
  // At coincident centers there is no separation normal. Reconstruct the
  // approaching side from the dominant component of relative motion.
  let nx, ny
  if (d) {
    nx = dx/d
    ny = dy/d
  } else if (Math.abs(a.vx-b.vx) >= Math.abs(a.vy-b.vy)) {
    nx = Math.sign(b.vx-a.vx) || 1
    ny = 0
  } else {
    nx = 0
    ny = Math.sign(b.vy-a.vy)
  }
  const shift = RADIUS - d*.5
  a.x += nx*shift
  a.y += ny*shift
  b.x -= nx*shift
  b.y -= ny*shift
  const impulse = Math.min(0, (a.vx-b.vx)*nx + (a.vy-b.vy)*ny)*.93
  a.vx -= nx*impulse
  a.vy -= ny*impulse
  b.vx += nx*impulse
  b.vy += ny*impulse
}
