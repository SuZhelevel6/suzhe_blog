import { readFileSync } from 'node:fs'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { metrics } from './.vitepress/configs/metrics'
import { unpublished } from './.vitepress/configs/publication'

const root = fileURLToPath(new URL('./', import.meta.url))

interface Stats {
  totalArticles: number
  totalWords: number
  androidCount: number
}

export default {
  watch: './**/*.md',
  load(files: string[]): Stats {
    const stats: Stats = { totalArticles: 0, totalWords: 0, androidCount: 0 }
    for (const file of files) {
      const path = relative(root, file).replaceAll('\\', '/')
      if (
        path.startsWith('..') ||
        path.startsWith('public/') ||
        /(^|\/)index\.md$/.test(path) ||
        path === 'AboutMe.md'
      )
        continue
      const source = readFileSync(file, 'utf8')
      if (unpublished(source)) continue
      const front = source.match(/^---\r?\n[^]*?\r?\n---/)?.[0] || ''
      if (/^hidden:\s*true\s*$/m.test(front)) continue
      stats.totalWords += metrics(source).words
      if (/^book:\s*\//m.test(front)) continue
      stats.totalArticles++
      if (/^android-(app|system)\//.test(path)) stats.androidCount++
    }
    return stats
  },
}
export declare const data: Stats
export type { Stats }
