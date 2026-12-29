import test from 'node:test'
import assert from 'node:assert/strict'
import { writingIssues } from '../scripts/check-writing.mjs'

const post = [
  '---', 'title: 朗读控制', '---', '# 朗读控制 {#原题}', '',
  '[[toc]]', '', '## 一、背景', '', '### 1.1 播放状态', '',
  '> ## 引语？', '', '```sh', '# 注释？', '```', '',
  '## 二、验证 {#tests}', '', '### 2.1 JVM 测试', '',
].join('\n')

test('识别正文标题，保留代码、引文、锚点及教程专用格式', () => {
  assert.deepEqual(writingIssues(post), [])
  assert.deepEqual(writingIssues(post.replace('title:', 'book: /guide\ntitle:').replace('二、', '')), [])
})

test('拦截问句标题、缺失目录、跳号、错误层级和元数据不一致', () => {
  for (const [before, after] of [
    ['# 朗读控制', '# 朗读控制？'], ['二、验证', '二、验证？'],
    ['[[toc]]', '```\n[[toc]]\n```'], ['二、', '三、'], ['2.1', '1.2'],
    ['title: 朗读控制', 'title: 播放状态'], ['## 一、背景', '### 1.0 背景'],
    ['### 1.1', '#### 1.1.1'], ['二、验证', '二、如何做？看这里'],
  ]) assert.ok(writingIssues(post.replace(before, after)).length, before)
})
