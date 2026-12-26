import test from 'node:test'
import assert from 'node:assert/strict'
import { formatProse } from '../scripts/prose.mjs'

test('中英文、数值、标点和 Markdown 标记之间留出间距', () => {
  const before =
    '在Android中,点2次!\n进入`onCreate()`的**UI**列表，见[Android说明](../A/B中文.md#abc)。'
  const after =
    '在 Android 中，点 2 次！\n进入 `onCreate()` 的 **UI** 列表，见 [Android 说明](../A/B中文.md#abc)。'
  assert.equal(formatProse(before), after)
  assert.equal(formatProse(after), after)
})
test('保护元数据、逐字引语、代码块、组件、图片、网址和固定锚点', () => {
  const source = [
    '---',
    'title: 原文A',
    '---',
    '',
    '> 引用B不能变',
    '',
    '```kt',
    'val title = "标题C"',
    '```',
    '',
    '    console.log("标题D")',
    '',
    '<script setup>',
    'const s = "保留E"',
    '</script>',
    '',
    '<Lab title="模型F" />',
    '',
    '![旧图G](图H.png)',
    '',
    'https://example.org/原文A#片段B',
    '',
    '## 标题 {#原文I}',
    '',
    '符号 #!不能误改',
    '',
  ].join('\r\n')
  assert.equal(formatProse(source), source)
})
test('行内代码不变，表格、换行和组件周围的文字仍能排版', () => {
  const before = '| 环境 | 名称 |\n|---|---|\n| 版本1 | `原文A` |\n\n一行B  \n下一行C。'
  assert.equal(
    formatProse(before),
    before.replace('版本1', '版本 1').replace('一行B', '一行 B').replace('一行C', '一行 C'),
  )
})
