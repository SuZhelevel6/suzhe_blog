import { readFileSync } from 'node:fs'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { metrics } from '../../configs/metrics'
import { unpublished } from '../../configs/publication'

interface Reading {
  minutes: number
  words: number
}

const root = fileURLToPath(new URL('../../../', import.meta.url))

// Only the estimates go to the browser, never the Markdown.
export default {
  watch: '../../../**/*.md',
  load(files: string[]) {
    const result: Record<string, Reading> = {}
    for (const file of files) {
      const markdown = readFileSync(file, 'utf8')
      const front = markdown.match(/^---\r?\n[^]*?\r?\n---\s*/)?.[0] || ''
      if (/^layout:\s*false\s*$/m.test(front)) continue
      if (unpublished(markdown)) continue
      result[relative(root, file).replaceAll('\\', '/')] = metrics(markdown)
    }
    return result
  },
}

export declare const data: Record<string, Reading>
