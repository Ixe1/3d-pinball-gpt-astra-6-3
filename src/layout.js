// Table coordinates: x across the playfield, y downhill, height above the glassy print.
import { CatmullRomCurve3, Vector3 } from 'three'

export const RADIUS = 0.238
export const SHOOTER = { x: 5.83, y: 16.63 }
export const FLIPPER = { x: 2.37, y: 17.02, length: 2, base: .248, tip: .157, rest: .44, up: -.53 }
export const sides = [-1, 1]
export const pops = [[-2.44, 3.66], [-.12, 3.55], [-1.39, 5.68]]
export const targets = [
  [[-4.12, 7.9], [-3.44, 8.88]],
  [[.21, 6.82], [1.26, 7.12]],
  [[3.38, 8.97], [4.01, 7.93]],
]
export const slings = sides.map(s => [[s*3.57, 12.45], [s*2.16, 15.51], [s*3.63, 14.75]])
export const guides = sides.map(s => [[s*4.53, 12.8], [s*4.53, 15.13], [s*4.42, 15.44], [s*4.18, 15.7], [s*2.35, 16.81]])
export const ramp = new CatmullRomCurve3([
  [1.98,.01,7.18],[2.03,.24,6.12],[2.15,.76,4.79],[2.5,1.04,3.48],
  [3.28,1.21,3.04],[4.12,1.23,3.49],[4.53,1.18,5.3],[4.45,1.04,7.66],
  [4.68,.91,9.65],[4.21,.71,11.67],[4.07,.06,13.51],
].map(p => new Vector3(...p)))
export const rampRails = [
  [[1.26, 7.12], [1.49, 5.74], [1.68, 4.56]],
  [[2.74, 7.16], [2.62, 5.8], [2.71, 4.7]],
]
export const banks = [
  [[-5.38, 6.29], [-5, 7.1], ...targets[0], [-4.21, 9.94], [-5.38, 10.98]],
  [[5.36, 6.14], [4.9, 7.08], targets[2][1], targets[2][0], [4.22, 9.94], [5.36, 10.98]],
]
export const arc = (x,y,r,a,b,n=32) => Array.from({length:n+1}, (_,i) => {
  const t = a + (b-a)*i/n
  return [x + r*Math.cos(t), y + r*Math.sin(t)]
})
export const outer = [
  [-5.38,19.4], ...arc(-2.22,3.48,3.16,Math.PI,Math.PI*1.5),
  ...arc(3.14,3.48,3.16,-Math.PI*.5,0), [6.3,19.4],
]
export const divider = [[5.36, 19.4],[5.36, 3.58],[5.21, 2.92],[4.89, 2.31],[4.38, 1.82]]
export const orbit = [[-3.17,7.03], [-3.95,6.12], [-4.13,5.46], [-4.13,3.58],
  ...arc(-2.12,3.58,2.01,Math.PI,Math.PI*1.5,18).slice(1)]
