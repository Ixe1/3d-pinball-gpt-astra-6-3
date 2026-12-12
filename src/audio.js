// Synthesize coil impacts, bells and plunger noise locally. Create the audio
// device on the first gesture so the game also works with autoplay blocked.
export class CabinetSound {
  constructor(muted) {
    this.muted = muted
  }

  unlock() {
    if (!window.AudioContext || this.muted) return
    if (!this.ctx) {
      const ctx = this.ctx = new AudioContext()
      this.output = ctx.createGain()
      this.output.gain.value = .43
      this.output.connect(ctx.destination)
      this.noise = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
      const values = this.noise.getChannelData(0)
      for (let i=0;i<values.length;i++) values[i]=Math.random()*2-1
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(()=>{})
  }

  volume(paused) {
    if (this.ctx) this.output.gain.setTargetAtTime(this.muted || paused ? 0 : .43, this.ctx.currentTime,.012)
  }

  play(event) {
    const ctx = this.ctx
    if (!ctx || this.muted) return
    const start = ctx.currentTime
    const envelope = (source,t,length,level) => {
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0,t)
      gain.gain.linearRampToValueAtTime(level,t+.003)
      gain.gain.exponentialRampToValueAtTime(.0001,t+length)
      source.connect(gain).connect(this.output)
    }
    const tone = (pitch,length,level,end=pitch,delay=0,type='sine') => {
      const t = start+delay
      const wave = ctx.createOscillator()
      wave.type = type
      wave.frequency.setValueAtTime(pitch,t)
      wave.frequency.exponentialRampToValueAtTime(end,t+length)
      envelope(wave,t,length,level)
      wave.start(t)
      wave.stop(t+length+.01)
    }
    const strike = (pitch,length,level) => {
      const buffer = ctx.createBufferSource()
      buffer.buffer = this.noise
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = pitch
      filter.Q.value = 1.1
      buffer.connect(filter)
      envelope(filter,start,length,level)
      buffer.start(start,Math.random()*.4,length)
    }
    const bells = notes => notes.forEach((note,i)=>{
      tone(note,.45,.21,note,i*.094)
      tone(note*2.01,.24,.047,note*2,i*.094)
    })
    switch (event) {
      case 'flip':
        strike(1550,.08,.77)
        tone(204,.085,.54,64,0,'triangle')
        break
      case 'return':
      case 'bat':
        strike(850,.06,.47)
        tone(102,.062,.31,48)
        break
      case 'nudge':
        strike(370,.23,1.4)
        tone(89,.19,.61,40)
        break
      case 'launch':
        strike(2850,.19,.75)
        tone(344,.23,.39,47,0,'triangle')
        tone(73,.36,.22,219)
        break
      case 'sling':
        strike(1800,.082,.52)
        tone(135,.117,.45,411)
        break
      case 'pop':
        strike(900,.078,.7)
        tone(554,.136,.47,119)
        tone(937,.18,.17,954)
        break
      case 'target': bells([587,880]); break
      case 'lane': bells([1046]); break
      case 'multiply': bells([440,554,659,880]); break
      case 'skill':
      case 'saved': bells([659,880,1318]); break
      case 'ramp': bells([523,784,1046,1318]); break
      case 'multiball':
      case 'jackpot': bells([392,523,659,784,880,1046,1318,1568]); break
      case 'drain': tone(277,.65,.36,55,0,'triangle'); break
      case 'over': bells([554,440,370,277]); break
    }
  }
}
