import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { comparePlans, requestSteps } from '../docs/.vitepress/theme/native/labs/design.ts'
import {
  attend,
  binaryStep,
  decode,
  sampleIndex,
  recognise,
} from '../docs/.vitepress/theme/native/labs/foundation.ts'
import {
  inspectCandidate,
  sampleCandidates,
  assemble,
  newer,
  correction,
  removal,
  previous,
  memoryInput,
} from '../docs/.vitepress/theme/native/labs/context.ts'
import { retrieve } from '../docs/.vitepress/theme/native/labs/retrieval.ts'
import {
  authorize,
  accept,
  schedule,
  inspectPath,
  collaboration,
} from '../docs/.vitepress/theme/native/labs/execution.ts'
import {
  review,
  initialReview,
  filterScope,
  deliver,
  capacity,
} from '../docs/.vitepress/theme/native/labs/runtime.ts'
import { paired, assess, releaseGate } from '../docs/.vitepress/theme/native/labs/quality.ts'

const bench = JSON.parse(readFileSync('docs/public/ai-native/bench.json', 'utf8'))
const near = (value, expected, tolerance = 1e-4) =>
  assert.ok(Math.abs(value - expected) < tolerance, value + ' ≠ ' + expected)

test('2–3　授权先于成本选择，回执丢失不会导致多一次提交', () => {
  const normal = comparePlans(10, 30, 75, true, false)
  assert.deepEqual([normal.direct, normal.review], [300, 275])
  assert.equal(comparePlans(0, 120, 75, true, true).recommendation, '按制度先复核')
  assert.match(comparePlans(0, 120, 75, false, true).recommendation, /停止/)
  const duration = (mode) => requestSteps(mode).reduce((t, s) => t + s[4], 0)
  assert.equal(duration(0), 402)
  assert.equal(duration(3), 927)
  for (const mode of [0, 1, 2, 3]) {
    assert.equal(
      requestSteps(mode).filter((row) => row[1] === '提交草稿').length,
      [1, 0, 0, 1][mode],
    )
  }
})

test('4–7　手算与模型实验相同，遮挡、梯度、采样边界和点阵碰撞可复查', () => {
  const masked = attend(true, 2)[1]
  assert.equal(masked.weights[2], 0)
  near(masked.output[0], 0.6605)
  assert.deepEqual(masked.output, attend(true, 10)[1].output)
  near(attend(false, 10)[1].output[0], 4.4067)
  near(binaryStep(0.1, 1, 1).next, 0.2146)
  for (const y of [0, 1])
    for (const p of [0.01, 0.5, 0.99]) {
      const { gradient, loss, next } = binaryStep(p, y, 1)
      near(gradient, p - y)
      assert.ok(binaryStep(next, y, 0).loss < loss)
    }
  const scores = [6, 3, 1].map(Math.log)
  const probs = (temp, p) => decode(scores, temp, p).map((x) => x.prob)
  near(probs(1, 0.9)[1], 1 / 3)
  assert.equal(probs(1, 0.9)[2], 0)
  assert.deepEqual(probs(0.5, 0.75), [1, 0, 0])
  assert.deepEqual(probs(0, 1), [1, 0, 0])
  assert.equal(sampleIndex([0.6, 0.4, 0], 0.6), 1)
  assert.equal(sampleIndex([0.6, 0.4, 0], 0.9999), 1)
  for (let i = 0; i < 10; i++) assert.deepEqual(recognise(String(i), 0).candidates, [String(i)])
  assert.deepEqual(recognise('8', 1).candidates, ['0', '5', '8'])
  assert.deepEqual(recognise('4', 1).candidates, ['4', '9'])
})

test('8–11　格式和依据独立，容量始终守恒，撤销不回流，融合可能降低名次', () => {
  assert.deepEqual(
    sampleCandidates.map((raw) => inspectCandidate(raw).stage),
    [0, 1, 2, 3],
  )
  for (const raw of ['null', '[]', '{}', '{"owner":"林溪"}', '{"constructor":1}']) {
    assert.equal(inspectCandidate(raw).stage, 1)
  }
  for (const mode of [0, 1, 2])
    for (const reclaim of [true, false])
      for (let n = 0; n <= 2048; n += 64) {
        const r = assemble(n, mode, reclaim)
        assert.equal(r.unused + r.referenceUsed + r.historyUsed, 2048)
        assert.ok(r.unused >= 0 && r.historyUsed <= n && r.referenceUsed <= r.remaining)
      }
  assert.deepEqual(assemble(1024, 0, false).missing, ['H1'])
  assert.deepEqual(assemble(1408, 1, true).missing, [])
  assert.deepEqual(assemble(1792, 1, true).missing, ['R1'])
  assert.equal(newer(removal, correction), removal)
  assert.equal(newer(correction, previous), correction)
  assert.equal(memoryInput(correction, false, false, true).effective, null)
  assert.equal(memoryInput(removal, true, true, true).effective, correction.value)
  assert.equal(memoryInput(removal, false, true, true).effective, null)
  near(retrieve(0, 0, 2, 128).rows[0].score, 3.33118)
  assert.equal(retrieve(0, 1, 2, 128).rank, 1)
  assert.equal(retrieve(0, 2, 4, 352).rank, 4)
  assert.equal(retrieve(0, 2, 4, 352).loaded, false)
  assert.equal(retrieve(0, 2, 4, 368).loaded, true)
  assert.equal(retrieve(1, 1, 2, 128).loaded, false)
  assert.equal(retrieve(1, 0, 2, 128).loaded, true)
})

test('12–15　权限、回执和停机条件独立，依赖与交接成本改变关键路径', () => {
  for (const canWrite of [false, true])
    for (const approved of [false, true])
      for (const current of [false, true]) {
        assert.equal(
          !authorize({ canWrite, approved, current, write: true }),
          canWrite && approved && current,
        )
        assert.equal(!authorize({ canWrite, approved, current, write: false }), current)
      }
  assert.ok(!accept(0, true).matched)
  assert.ok(accept(1, false).matched && !accept(1, false).success)
  assert.ok(accept(2, true).success)
  assert.deepEqual(
    [0, 1, 2].map((i) => schedule(i, true, false, 200).total),
    [380, 380, 260],
  )
  assert.equal(schedule(2, true, true, 200).total, 380)
  assert.equal(schedule(2, false, false, 200).total, 180)
  const moves = ['device', 'manual', 'deliver']
  assert.equal(inspectPath(0, 2, moves).status, '已达决策上限')
  assert.equal(inspectPath(0, 3, moves).status, '已交付')
  assert.equal(inspectPath(2, 4, moves).suggestion, 'handoff')
  assert.equal(inspectPath(1, 4, moves).version, false)
  assert.deepEqual(
    [0, 1, 2, 3].map((mode) => collaboration(mode, 30, true, false).total),
    [390, 420, 330, 270],
  )
  assert.ok(collaboration(2, 30, false, true).conflict)
})

test('16–19　离线草稿冲突、组织隔离、迟到写入和显存临界点', () => {
  const pending = ['remove', 'old', 'update', 'send'].reduce(review, initialReview())
  assert.equal(pending.revision, 8)
  assert.equal(pending.base, 7)
  assert.ok(pending.conflict)
  const resolved = review(review(pending, 'rebase'), 'send')
  assert.equal(resolved.supported, false)
  assert.equal(resolved.revision, 9)
  const ids = (who, revoked = false, share = false) =>
    filterScope(who, revoked, share).map((x) => x.id)
  assert.deepEqual(ids(0), ['K1'])
  assert.deepEqual(ids(1), ['K1', 'K2'])
  assert.deepEqual(ids(1, false, true), ['K1'])
  assert.deepEqual(ids(2), ['K3'])
  assert.deepEqual(ids(3), ['K4'])
  assert.deepEqual(ids(3, true), [])
  for (const scenario of [0, 1, 2]) {
    assert.equal(deliver(scenario, true, ['lookup', 'same', 'arrive', 'same']).tickets.length, 1)
  }
  assert.equal(deliver(2, false, ['same', 'arrive']).tickets.length, 2)
  assert.equal(deliver(1, true, ['new']).tickets.length, 2)
  assert.equal(deliver(2, true, ['cancel', 'arrive', 'new']).tickets.length, 1)
  const memory = capacity(16, 8, 7168, 8, 24)
  assert.equal(memory.kvPerPosition, 131072)
  assert.equal(memory.fits, 7)
  near(memory.total, 24.038516)
  assert.equal(capacity(4, 32, 7168, 8, 24).cache, 32)
})

test('20–22　从配对样本和观察窗口到两类不同的领域判据', () => {
  const final = paired(bench.pairs.map((x) => x.pass))
  assert.deepEqual(final, { a: 7, b: 10, gain: 4, loss: 1, both: 6, neither: 1, p: 0.375 })
  const initial = paired(bench.pairs.map((x) => x.initial || x.pass))
  assert.deepEqual([initial.a, initial.b, initial.p], [9, 8, 1])
  assert.equal(
    paired([
      [true, true],
      [false, false],
    ]).p,
    null,
  )
  assert.deepEqual(
    bench.windows.map((window) => releaseGate(final, true, window, 92, 1800).decision),
    ['继续观察', '可评估下一档流量', '回退候选版本', '立即隔离受影响的能力'],
  )
  assert.equal(releaseGate(final, false, bench.windows[1], 92, 1800).decision, '暂停扩量')
  assert.equal(
    releaseGate(final, false, bench.windows[3], 80, 3500).decision,
    '立即隔离受影响的能力',
  )
  assert.equal(bench.cases.length, 8)
  for (const row of bench.cases) assert.equal(assess(row), row.expected, row.id)
})

test('综合项目用独立进程恢复原业务键，稿件不符时不写入', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'native-book-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  const run = (...args) =>
    spawnSync('python3', ['-I', 'docs/public/ai-native/workshop.py', ...args], {
      encoding: 'utf8',
      timeout: 8000,
    })
  const check = run('check')
  if (check.error?.code === 'ENOENT') return t.skip('未安装 Python 3')
  assert.equal(check.status, 0, check.stderr)
  assert.equal(JSON.parse(check.stdout).tickets, 1)
  for (const c of bench.cases) {
    const r = run('run', c.id, '--state', directory)
    assert.equal(r.status, 0, r.stderr)
    assert.equal(JSON.parse(r.stdout).status, assess(c))
    const prompt = JSON.parse(run('prompt', c.id).stdout)
    assert.equal(prompt.hits[0].id, bench.domains[c.domain].rule)
    assert.equal('expected' in prompt, false)
  }
  const key = ['AN1', '--state', directory]
  const output = (...args) => {
    const r = run(...args)
    assert.equal(r.status, 0, r.stderr)
    return JSON.parse(r.stdout)
  }
  const candidate = join(directory, 'invalid.json')
  writeFileSync(
    candidate,
    JSON.stringify({ case_id: 'AN1', snapshot: 4, claim: 'monitor_wait', evidence: ['P4', 'S1'] }),
  )
  assert.notEqual(run('run', ...key, '--approve', '--proposal', candidate).status, 0)
  assert.notEqual(run('reconcile', ...key).status, 0)
  assert.equal(output('run', ...key, '--approve', '--lose-receipt').status, 'unknown')
  assert.equal(output('reconcile', ...key).ticket, 'R1')
  assert.equal(output('run', ...key, '--approve').ticket, 'R1')
})

test('可选的本地模型接口检查请求体、错误状态、引用范围与弃答', (t) => {
  const result = spawnSync('python3', ['-I', '-B', 'tests/native_adapter.py'], {
    encoding: 'utf8',
    timeout: 8000,
  })
  if (result.error?.code === 'ENOENT') return t.skip('未安装 Python 3')
  assert.equal(result.status, 0, result.stderr)
})
