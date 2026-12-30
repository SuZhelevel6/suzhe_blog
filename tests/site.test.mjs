import test from 'node:test'
import assert from 'node:assert/strict'
import { articleCardLines } from '../docs/.vitepress/configs/headlines.ts'
import {
  activity,
  initialActivity,
  enqueue,
  nextMessage,
  packet,
  fields,
  schedule,
  boot,
} from '../docs/.vitepress/theme/labs/systems/models.ts'
import { rankResults, normalize } from '../docs/.vitepress/theme/home/search.ts'

test('文章分享图优先按语义断行，保留版本号和英文术语', () => {
  assert.deepEqual(articleCardLines('Room 收藏表加一列，旧数据怎样保住？'), [
    'Room 收藏表加一列，',
    '旧数据怎样保住？',
  ])
  assert.deepEqual(articleCardLines('多智能体系统（Multi-Agent）与协作机制'), [
    '多智能体系统（Multi-Agent）',
    '与协作机制',
  ])
  assert.ok(articleCardLines('对照日志看 Android 14 如何启动').some((s) => s.includes('Android 14')))
})

test('标题匹配优先，并保留全文搜索命中的章节', () => {
  const posts = [
    { route: '/ai', meta: { title: '诊断助手', tag: ['ANR'] } },
    { route: '/文档', meta: { title: '从 ANR 找到持锁线程', tag: [] } },
  ]
  const results = rankResults(
    normalize(' ＡＮＲ '),
    posts,
    [
      { href: '/ai', title: '工具' },
      {
        href: encodeURI('/文档'),
        title: '旧标题',
        sections: [{ href: '/文档#1', title: '线程栈' }],
      },
    ],
    (s) => s,
  )
  assert.equal(results.length, 2)
  assert.equal(results[0].title, posts[1].meta.title)
  assert.equal(results[0].sections[0].href, '/文档#1')
})
test('返回保留实例，旋转创建新实例，切后台不会重复创建', () => {
  const list = initialActivity()
  const back = activity(activity(list, 'open'), 'back')
  assert.equal(back.screens[0].id, 1)
  assert.ok(back.events.includes('列表 #1 · onRestart'))
  const rotated = activity(back, 'rotate')
  assert.equal(rotated.screens[0].id, 3)
  assert.ok(rotated.events.includes('列表 #1 · onDestroy'))
  const resumed = activity(activity(rotated, 'leave'), 'resume')
  assert.equal(resumed.serial, 3)
  assert.deepEqual(list, initialActivity())
})
test('屏障只挡住其后的同步消息，同一时刻保持先入先出', () => {
  const a = { kind: 'sync', id: 1, due: 10 },
    b = { kind: 'barrier', id: 2, due: 10 }
  const c = { kind: 'sync', id: 3, due: 10 },
    d = { kind: 'async', id: 4, due: 20 }
  const queue = [d, b, c, a].reduce(enqueue, [])
  assert.equal(nextMessage(queue), a)
  assert.equal(nextMessage(queue.slice(1)), d)
  assert.equal(nextMessage([b, c]), undefined)
  assert.equal(nextMessage([c]), c)
  assert.equal(nextMessage([]), undefined)
})
test('单线程等待与取消的时序', () => {
  assert.equal(schedule(360, false, false).startB, 20)
  assert.equal(schedule(360, false, false).total, 390)
  assert.equal(schedule(360, true, false).total, 470)
  assert.equal(schedule(360, false, true).total, 100)
  assert.equal(schedule(360, true, true).cancelled, false)
})
test('启动耗时与 TS 包字段均来自实际输入', () => {
  assert.equal(
    boot.reduce((n, x) => n + x.ms, 0),
    5200,
  )
  for (const [i, start] of [4, 8, 188].entries()) {
    const bytes = packet(i)
    assert.equal(bytes[0], 0x47)
    assert.equal(bytes.length, 188)
    assert.equal(fields(bytes).payload, start)
    assert.equal(fields(bytes).pid, 257)
    assert.equal(fields(bytes).afc, [1, 3, 2][i])
    bytes[2] = 2
    assert.equal(fields(bytes).pid, 258)
  }
})
