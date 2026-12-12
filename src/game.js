import { STEP, simulate, makeBall, rotateBats, separate } from './physics.js'
import { SHOOTER, FLIPPER, sides } from './layout.js'

export class Game {
  constructor(emit = () => {}) {
    this.emit = emit
    this.reset()
  }

  reset() {
    this.time = 0
    this.bats = sides.map(side => ({side, angle:FLIPPER.rest, omega:0}))
    this.held = [false,false]
    this.strokeUntil = [0,0]
    this.score = 0
    this.number = 1
    this.targets = [false,false,false]
    this.nudgeUntil = 0
    this.save = 0
    this.serve()
  }

  serve() {
    this.phase = 'ready'
    this.balls = [makeBall()]
    this.charge = 0
    this.charging = false
    this.multiplier = 1
    this.pops = 0
  }

  startCharge() {
    if (this.phase === 'ready') this.charging = true
  }

  cancelCharge() {
    if (!this.charging) return
    this.charging = false
    this.charge = 0
    this.balls[0].y = SHOOTER.y
  }

  launch() {
    if (!this.charging) return
    this.charging = false
    this.phase = 'playing'
    this.save = 12
    this.shoot(this.charge)
    if (this.charge >= .67 && this.charge <= .84) this.award('skill',10000)
    this.charge = 0
  }

  shoot(power) {
    const b = makeBall()
    b.vy = -(26 + power * 4)
    this.balls = [b]
    this.emit({type:'launch'})
  }

  // Latch a short tap for one upstroke, including taps between frames.
  flip(index) {
    this.held[index] = true
    this.strokeUntil[index] = this.time+.064
  }

  nudge() {
    if (this.phase !== 'playing' || this.nudgeUntil > this.time) return
    this.nudgeUntil = this.time+1.5
    for (const b of this.balls) {
      if (b.rail || b.shooting) continue
      b.vx += b.x > 0 ? -3.25 : 3.25
      b.vy -= 4.9
    }
    this.emit({type:'nudge'})
  }

  award(type,value,ball,index) {
    const points = value*this.multiplier
    this.score += points
    this.emit({type,points,ball,index})
  }

  hit = (kind,index,ball) => {
    switch (kind) {
      case 'pop':
        this.award(kind,500,ball,index)
        if (++this.pops % 5 === 0 && this.multiplier < 5) {
          this.multiplier++
          this.emit({type:'multiply'})
        }
        break
      case 'target':
        this.award(kind,this.targets[index] ? 500 : 2500,ball,index)
        this.targets[index] = true
        if (this.targets.every(Boolean) && this.balls.length === 1) {
          this.balls.push(makeBall(-4.72,3.84,.1,6.4),makeBall(3.45,2.29,.7,7))
          this.award('multiball',15000)
        }
        break
      case 'ramp':
        if (this.balls.length>1) this.award('jackpot',50000,ball)
        else this.award(kind,7500,ball)
        break
      case 'lane':
        this.award(kind,750,ball,index)
        break
      case 'sling':
        this.award(kind,150,ball,index)
        break
      default:
        this.emit({type:kind})
    }
  }

  step() {
    this.time += STEP
    rotateBats(this.bats,this.held.map((down,i)=>down || this.time < this.strokeUntil[i]))
    if (this.phase === 'ready') {
      if (this.charging) {
        this.charge = Math.min(1,this.charge + STEP/1.18)
        this.balls[0].y = SHOOTER.y + this.charge*.88
      }
      return
    }
    if (this.phase === 'between') {
      if (this.time >= this.nextAt) {
        if (this.number === 3) {
          this.phase = 'over'
          this.emit({type:'over'})
        } else {
          this.number++
          this.serve()
          this.emit({type:'ready'})
        }
      }
      return
    }
    if (this.phase !== 'playing') return
    this.save = Math.max(0,this.save-STEP)
    for (let i=0;i<this.balls.length;i++) {
      const ball = this.balls[i]
      simulate(ball,this.bats,this.time,this.hit)
      for (let j=0;j<i;j++) separate(ball,this.balls[j])
    }
    const multi = this.balls.length>1
    this.balls = this.balls.filter(b => b.y < 18.96)
    if (multi && this.balls.length<=1) {
      this.targets.fill(false)
      this.emit({type:'single'})
    }
    if (this.balls.length) return
    if (this.save > 0) {
      this.save = 0
      this.shoot([.38,.73,.52][this.number-1])
      this.emit({type:'saved'})
    } else {
      this.phase = 'between'
      this.nextAt = this.time+1.15
      this.emit({type:'drain'})
    }
  }
}
