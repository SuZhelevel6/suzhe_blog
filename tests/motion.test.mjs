import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  bezier,
  defaultHandles,
  defaults,
  eased,
  entrance,
  evaluateLanding,
  frameAt,
  readCard,
  stride,
  timeLabel,
} from '../docs/.vitepress/theme/labs/motion/model.ts'
import { tailProjection } from '../docs/.vitepress/theme/labs/motion/project.ts'
import { normalize, rankResults } from '../docs/.vitepress/theme/home/search.ts'

test('完整英文短语命中总览标题，排在只命中标签的章节前面', () => {
  const posts = [
    { route: '/lesson', meta: { title: '第一章', tag: ['Vibe Motion', 'RAG'] } },
    { route: '/book', meta: { title: '用 Vibe Motion 做动画', tag: ['Vibe Motion'] } },
    { route: '/android', meta: { title: 'Fragment', tag: [] } },
  ]
  const first = (query) => rankResults(normalize(query), posts, [], (route) => route)[0].href
  assert.equal(first('VIBE   motion'), '/book')
  assert.equal(first('RAG'), '/lesson')
})

const near = (actual, expected, epsilon = 1e-5) =>
  assert.ok(Math.abs(actual - expected) < epsilon, `${actual} ≠ ${expected}`)

test('音乐检测、原片帧号和 2 秒练习各自从 0 起算', () => {
  const score = JSON.parse(readFileSync('docs/.vitepress/theme/labs/motion/score.json', 'utf8'))
  assert.equal(score.frames, Math.ceil(score.duration_s * 60))
  assert.equal(score.events.length, 28)
  assert.equal(score.events.at(-1).frame, 747)
  for (const e of score.events) assert.equal(frameAt(e.s, score.fps, score.frames), e.frame)
  assert.equal(frameAt(770 / 60, 30, 482), 385)
  assert.equal(frameAt(2, 24, 48), 47)
  assert.equal(frameAt(-1, 60, 120), 0)
  assert.equal(timeLabel(770, 60), '12.833 s')
})

test('撞击前后位置连续，身体越过目标时尾尖固定', () => {
  const land = (s) => evaluateLanding(s, 1, 1.25)
  assert.equal(land(59 / 60).pinned, false)
  assert.equal(land(1).pinned, true)
  near(land(1 - 1e-9).x, land(1).x)
  near(land(1 + 1e-9).toe, land(1 - 1e-9).toe)
  assert.ok(land(1.25).x > land(2).x)
  assert.notEqual(stride(1, 1), stride(1.1, 1))
  assert.equal(stride(1.6, 1), 23)
  assert.equal(stride(1.95, 1.6), 23)
  for (let j = 60; j < 120; j++) assert.equal(land(j / 60).tip, 146)
})

test('控制点在对角线上时运动应线性，欠阻尼允许越过终点', () => {
  const handles = defaultHandles()
  near(eased(1, 0.3, handles, 5), 0.09)
  near(eased(2, 0.3, handles, 5), 0.51)
  assert.ok(eased(4, 0.3, handles, 5) > 1)
  for (let i = 0; i <= 100; i++) {
    const p = i / 100
    near(
      bezier(p, [
        { x: 0.15, y: 0.15 },
        { x: 0.72, y: 0.72 },
      ]),
      p,
    )
  }
  assert.ok(bezier(0.3, handles) > 0.5)
  assert.ok(bezier(0.3, [{ ...handles[0], x: 0.63 }, handles[1]]) < 0.3)
  near(bezier(0, handles), 0)
  near(bezier(1, handles), 1)
})

test('片尾配置可往返，只接收编辑器能生成的值', () => {
  const spec = defaults()
  const packet = { ...spec, width: 960, height: 540, fps: 30 }
  assert.deepEqual(readCard(JSON.stringify(packet)), spec)
  assert.equal(readCard('invalid'), null)
  for (const edit of [
    { ink: 'red' },
    { fps: 0 },
    { title: 2 },
    { order: 'unknown' },
    { duration: 5.1 },
    { delay: -0.2 },
    { size: 250 },
  ]) {
    assert.equal(readCard(JSON.stringify({ ...packet, ...edit })), null)
  }
  assert.equal(entrance(spec, 0.6, 'title').alpha, 0)
  assert.ok(entrance(spec, 0.6, 'mouse').alpha > 0)
  for (const move of ['pop', 'lift', 'slide', 'fade']) {
    const p = entrance({ ...spec, move }, 2.9, 'title')
    near(p.x, 0)
    near(p.y, 0)
    near(p.scale, 1)
    near(p.alpha, 1)
  }
})

test('实际缓存节选的切点截断、实例掩码、尾扣坐标和屏幕投影', () => {
  const blob = readFileSync('docs/public/ai-video/probe.bin')
  assert.equal(blob.length, 51200)
  const record = (index, tap) => (k) => blob.readFloatLE((index * 10 + tap) * 320 + k * 4)
  for (let j = 0; j < 5; j++) assert.equal(record(8, j)(8), 578)
  assert.equal(tailProjection(record(8, 0)), undefined)
  assert.equal(tailProjection(record(1, 5)).inside, false)
  for (const index of [11, 12, 13]) {
    for (let j = 0; j < 10; j++) {
      const r = record(index, j)
      near(r(60), -3.18)
      assert.equal(r(63), 1)
      assert.equal(r(79), 1)
    }
  }
  const hit = record(11, 5),
    rebound = record(12, 5)
  near(hit(8), 770.0175, 0.0001)
  assert.ok(rebound(12) > hit(12))
  near(1920 * (tailProjection(hit).left - tailProjection(rebound).left), 104, 0.1)
})
