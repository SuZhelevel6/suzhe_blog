import test from 'node:test'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  chapters,
  dependencies,
  volumes,
  sectionCount,
} from '../docs/.vitepress/theme/native/course.ts'
import { meetings, runMeeting, matches } from '../docs/.vitepress/theme/native/records.ts'

test('全书图谱、章节目次和已发布正文共用同一套编号', () => {
  assert.deepEqual([volumes.length, chapters.length, sectionCount], [6, 22, 111])
  assert.deepEqual(
    volumes.flatMap((v) => v.chapters),
    chapters,
  )
  const guide = readFileSync('docs/ai/native/guide.md', 'utf8')
  assert.ok(guide.includes('knowledgeMap: true'))
  for (const [i, c] of chapters.entries()) {
    assert.equal(c.id, i + 1)
    assert.equal(new Set(c.requires).size, c.requires.length)
    assert.ok(c.id === 1 || c.requires.length > 0)
    assert.ok(c.goal && c.experiment && c.concepts.length === 7 && c.concepts.every(Boolean))
    assert.ok(c.id === chapters.length || dependencies(c).after.length > 0)
    for (const id of c.requires) {
      assert.ok(id >= 1 && id < c.id)
      assert.ok(dependencies(chapters[id - 1]).after.includes(c))
    }
    assert.ok(c.route)
    const body = readFileSync('docs' + c.route + '.md', 'utf8')
    assert.ok(body.includes('book: /ai/native/guide'))
    assert.match(body, new RegExp('^chapter: ' + c.id + '$', 'm'))
    assert.ok(body.includes('# 第 ' + c.id + ' 章　' + c.title))
    assert.equal(body.match(/\{#lab\}/g)?.length, 1)
    assert.equal(body.match(/<CheckPoint question=/g)?.length, 3)
    assert.equal(body.match(/^## \d+\.\d+ /gm)?.length, c.sections.length)
    assert.ok(body.includes('### 术语索引'))
    for (const [, json] of body.matchAll(/^```json\n([\s\S]*?)^```/gm)) {
      assert.doesNotThrow(() => JSON.parse(json), c.title)
    }
    c.sections.forEach((name, j) => {
      const num = j + 1
      assert.ok(
        body.includes('## ' + c.id + '.' + num + ' ' + name + ' {#section-' + num + '}'),
        name,
      )
    })
  }
})

test('模型移除实验保留规则和原文，独立评定自动提取与人工修订', () => {
  const baseline = meetings.map((r) => runMeeting(r, false))
  const augmented = meetings.map((r) => runMeeting(r, true))
  for (const runs of [baseline, augmented]) {
    assert.ok(runs.every((r, i) => r.archived && r.restored === meetings[i].lines.join('\n')))
  }
  assert.deepEqual(
    baseline.map((r) => r.passed),
    [true, false, false],
  )
  assert.deepEqual(
    augmented.map((r) => r.passed),
    [true, true, false],
  )
  assert.equal(augmented[0].source, '模板解析')
  assert.equal(baseline[1].action, undefined)
  const revised = { ...augmented[2].action, due: '待确认' }
  assert.ok(matches(revised, meetings[2].expected))
  assert.ok(!matches({ ...revised, line: 1 }, meetings[2].expected))
  assert.equal(runMeeting(meetings[2], true).passed, false)
})

test('全书 Python 示例在没有第三方包的独立进程中运行', (t) => {
  for (const c of chapters) {
    const source = readFileSync('docs' + c.route + '.md', 'utf8')
    const examples = [...source.matchAll(/^```python\n([\s\S]*?)^```/gm)]
    assert.ok(examples.length > 0, c.title)
    for (const [, sample] of examples) {
      const result = spawnSync('python3', ['-I', '-'], {
        input: sample,
        encoding: 'utf8',
        timeout: 5000,
      })
      if (result.error?.code === 'ENOENT') return t.skip('未安装 Python 3')
      assert.equal(result.status, 0, c.title + ' ' + result.stderr)
      if (c.id === 1) assert.equal(result.stdout.trim(), 'True\nFalse')
    }
  }
})
