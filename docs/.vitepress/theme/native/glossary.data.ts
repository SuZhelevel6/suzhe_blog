import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { chapters } from './course'

interface Term {
  chapter: number
  name: string
  english: string
  definition: string
  anchor: string
}

// 术语维护在各章末尾。总览直接使用同一表格，不在浏览器加载整章 Markdown。
export default {
  watch: '../../../ai/native/*.md',
  load(files: string[]) {
    const result: Term[] = []
    for (const chapter of chapters) {
      const path = files.find((file) => chapter.route.endsWith('/' + basename(file, '.md')))
      if (!path) throw new Error('无法找到章节 ' + chapter.route)
      const source = readFileSync(path, 'utf8')
      const table = source.split('### 术语索引')[1]?.split('### 自测')[0] || ''
      const rows = table.matchAll(
        /^\|\s*\[([^\]]+)\]\(#([^)]+)\)\s*\|\s*([^|\n]+)\|\s*([^|\n]+)\|\s*$/gm,
      )
      const count = result.length
      for (const [, name, anchor, english, definition] of rows) {
        result.push({
          chapter: chapter.id,
          name,
          anchor,
          english: english.trim(),
          definition: definition.trim(),
        })
      }
      if (
        result.length - count !==
          table.split('\n').filter((line) => line.startsWith('| [')).length ||
        result.length === count
      )
        throw new Error('请核对术语表 ' + chapter.route)
    }
    return result
  },
}
export declare const data: Term[]
