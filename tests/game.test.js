import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { STEP, makeBall, separate } from '../src/physics.js'
import { RADIUS, FLIPPER, SHOOTER, pops, sides } from '../src/layout.js'

function step(game,count=1) {
  for (let i=0;i<count;i++) game.step()
}
function launch(game,ticks=0) {
  game.startCharge()
  step(game,ticks)
  game.launch()
}
function drain(game) {
  game.balls.forEach(ball=>{ball.y=19.1})
  game.step()
}
function running(events=[]) {
  const game = new Game(event=>events.push(event.type))
  launch(game)
  return game
}

test('launch input is gated by the plunger and can be canceled',()=>{
  const game=new Game()
  game.launch()
  assert.equal(game.phase,'ready')
  game.startCharge()
  step(game,500)
  assert.equal(game.charge,1)
  assert.ok(game.balls[0].y>SHOOTER.y)
  game.cancelCharge()
  assert.equal(game.balls[0].y,SHOOTER.y)
  launch(game,210)
  assert.equal(game.score,10000)
  assert.equal(game.phase,'playing')
  const ball = game.balls[0]
  launch(game)
  assert.equal(game.balls[0],ball)
  assert.equal(game.charge,0)
})

test('the first early drain relaunches only one ball and keeps progress',()=>{
  const events=[]
  const game=running(events)
  game.hit('target',0,game.balls[0])
  drain(game)
  assert.equal(game.phase,'playing')
  assert.equal(game.number,1)
  assert.equal(game.save,0)
  assert.equal(game.balls.length,1)
  assert.ok(game.balls[0].vy<0)
  assert.deepEqual(game.targets,[true,false,false])
  drain(game)
  assert.equal(game.phase,'between')
  step(game,300)
  assert.equal(game.phase,'ready')
  assert.equal(game.number,2)
  assert.equal(game.score,2500)
  assert.deepEqual(game.targets,[true,false,false])
  assert.equal(events.filter(e=>e==='saved').length,1)
})

test('12 second save expires, and a three-ball game ends and restarts cleanly',()=>{
  const game=new Game()
  for (let n=1;n<=3;n++) {
    launch(game)
    assert.equal(game.save,12)
    // An inlane feed can be cradled indefinitely by a raised flipper.
    game.balls=[makeBall(4.1,13.5,0,4)]
    game.flip(1)
    step(game,Math.ceil(12/STEP)+1)
    assert.equal(game.save,0)
    assert.equal(game.number,n)
    assert.ok(Math.abs(game.balls[0].x-FLIPPER.x)<.1)
    game.held[1]=false
    step(game,1200)
    assert.equal(game.phase,n<3?'ready':'over')
  }
  assert.ok(game.score>0)
  game.reset()
  assert.deepEqual(game.targets,[false,false,false])
  assert.equal(game.score,0)
  assert.equal(game.number,1)
  assert.equal(game.phase,'ready')
})

test('short taps drive both flippers through a full upstroke, then release',()=>{
  for (const [index,side] of sides.entries()) {
    const game=running()
    game.balls=[makeBall(side*1.25,16.45,0,6)]
    game.flip(index)
    game.held[index]=false
    step(game,15)
    assert.equal(game.bats[index].angle,FLIPPER.up)
    assert.equal(game.bats[1-index].angle,FLIPPER.rest)
    assert.ok(game.balls[0].vy < -20)
    step(game,36)
    assert.equal(game.bats[index].angle,FLIPPER.rest)
  }
})

test('each pop bumper kicks the ball away and repeated hits award up to 5X',()=>{
  const game=running()
  for (let i=0;i<25;i++) {
    const [x,y]=pops[i%3]
    game.balls=[makeBall(x,y+.94,0,-7)]
    step(game)
    assert.ok(game.balls[0].vy>10)
  }
  assert.equal(game.multiplier,5)
  assert.equal(game.score,37500)
  game.save=0
  drain(game)
  step(game,300)
  assert.equal(game.multiplier,1)
  assert.equal(game.pops,0)
})

test('three distinct targets start one multiball, ramp awards jackpot, partial drains use no life',()=>{
  const events=[]
  const game=running(events)
  const hit = i=>game.hit('target',i,game.balls[0])
  hit(1); hit(0); hit(1)
  assert.equal(game.balls.length,1)
  hit(2); hit(0)
  assert.equal(game.balls.length,3)
  assert.equal(events.filter(e=>e==='multiball').length,1)
  const score=game.score
  game.balls[0]=makeBall(2,7.19,0,-15)
  step(game)
  assert.equal(game.score-score,50000)
  assert.ok(events.includes('jackpot'))
  game.balls[1].y=19
  step(game)
  assert.equal(game.balls.length,2)
  assert.ok(game.targets.every(Boolean))
  game.balls[1].y=19
  step(game)
  assert.equal(game.balls.length,1)
  assert.ok(!game.targets.some(Boolean))
  assert.ok(game.save>11)
  assert.equal(game.number,1)
  // Complete the ramp return before positioning all three in the drain.
  step(game,375)
  assert.equal(game.balls[0].rail,0)
  hit(2); hit(0); hit(1)
  assert.equal(game.balls.length,3)
  drain(game)
  assert.equal(events.filter(e=>e==='saved').length,1)
  assert.ok(!game.targets.some(Boolean))
  assert.equal(game.balls.length,1)
  assert.equal(game.save,0)
  assert.equal(game.number,1)
})

test('normal ramp shot travels above the board and returns to the right inlane',()=>{
  const game=running()
  game.balls=[makeBall(2,7.2,0,-19)]
  step(game,140)
  assert.ok(game.balls[0].height>1)
  assert.equal(game.score,7500)
  step(game,240)
  const b=game.balls[0]
  assert.equal(b.rail,0)
  assert.equal(b.height,0)
  assert.ok(b.x>3.8 && b.x<4.4 && b.vy>0)
})

test('ball collisions conserve linear momentum and separate coincident centers',()=>{
  for (const x of [0,.33]) {
    const a=makeBall(0,4,6,2), b=makeBall(x,4,-2,0)
    separate(a,b)
    assert.equal(a.vx+b.vx,4)
    assert.equal(a.vy+b.vy,2)
    assert.ok(b.vx>a.vx)
    assert.ok(Math.abs(a.x-b.x)>=2*RADIUS-1e-9)
  }
})

test('nudging has a cooldown and cannot dislodge a ball on the ramp',()=>{
  const game=running()
  const b=makeBall(1,10,0,6)
  const other=makeBall()
  other.rail=.25
  game.balls=[b,other]
  game.nudge()
  assert.ok(b.vx<0 && b.vy<6)
  assert.equal(other.vx,0)
  const vx=b.vx
  game.nudge()
  assert.equal(b.vx,vx)
  step(game,361)
  assert.ok(game.time>=game.nudgeUntil)
})

test('hands-off launches clear the shooter and drain without endless sling rebounds or pivot traps',()=>{
  const events=new Set()
  for (let ticks=0;ticks<=284;ticks++) {
    const game=new Game(e=>events.add(e.type))
    launch(game,ticks)
    for (let i=0;i<60/STEP && game.phase==='playing';i++) {
      game.step()
      for (const b of game.balls) {
        assert.ok(b.x>=-5.38 && b.x<=6.3 && b.y>=0 && b.y<19,'out of bounds at '+ticks)
        assert.ok(Number.isFinite(b.vx+b.vy))
        if (i===240) assert.ok(b.x<5.36)
      }
    }
    assert.equal(game.phase,'between','stuck after charge of '+ticks+' steps')
  }
  for(const event of ['multiball','single','sling','pop','target','bat','saved','drain']) {
    assert.ok(events.has(event),event)
  }
})
