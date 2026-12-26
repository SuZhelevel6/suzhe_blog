import { mix, smooth } from './model'
export const stageLabels = ['钟面', '琴键', '发条鼠', '片名']
export function defaultLayers() {
  return stageLabels.map((name, i) => ({
    name,
    visible: true,
    x: [0, 0, 0.4, -2.18][i],
    y: [0, -1.36, -1.18, 1.21][i],
    z: [-2.7, -0.16, 0, 0.68][i],
    opacity: 1,
  }))
}
export function defaultLens() {
  return { x: 0, y: 0.66, distance: 8.2, fov: 35, angle: 0, focus: 8.2, aperture: 0, scale: 1.33 }
}
export type Lens = ReturnType<typeof defaultLens>
export interface SceneState {
  lens: Lens
  layers: ReturnType<typeof defaultLayers>
  observer: boolean
  selected: number
  spread: number
  yaw: number
  pitch: number
  zoom: number
  progress: number
  moving: boolean
}
export interface Display {
  draw: (state: SceneState, width: number, height: number) => void
  dispose: () => void
  pick?: (x: number, y: number) => number
}
export function scenePose(s: SceneState, i: number, spread = 0) {
  const layer = s.layers[i]
  return {
    x: layer.x + (i === 2 && s.moving ? mix(-1.7, 1.7, smooth(s.progress)) : 0),
    y: layer.y,
    z: layer.z + [-1.8, -0.86, 0.9, 2.52][i] * spread,
  }
}
export function frameHeight(distance: number, fov: number) {
  return 2 * distance * Math.tan((fov * Math.PI) / 360)
}
export function cameraAt(lens: Lens) {
  const angle = (lens.angle * Math.PI) / 180
  return {
    x: lens.x + Math.sin(angle) * lens.distance,
    y: lens.y,
    z: Math.cos(angle) * lens.distance,
  }
}
export const moves = ['推镜', '拉镜', '平移', '环绕']
export function moveLens(lens: Lens, idx: number, t: number) {
  const u = smooth(t)
  const start = { ...lens }
  if (idx === 0) start.distance = mix(lens.distance, Math.max(lens.distance - 3, 4), u)
  if (idx === 1) start.distance = mix(lens.distance, Math.min(lens.distance + 3, 14), u)
  if (idx === 2) start.x = mix(lens.x, lens.x > 0 ? -2 : 2, u)
  if (idx === 3) start.angle = mix(lens.angle, lens.angle > 0 ? -58 : 58, u)
  return start
}
