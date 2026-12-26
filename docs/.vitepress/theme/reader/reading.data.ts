import { readFileSync } from 'node:fs'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'

interface Reading {
  minutes: number
  words: number
  heading?: string
}

const root = fileURLToPath(new URL('../../../', import.meta.url))

// Only the estimates and initial headings go to the browser, never the Markdown.
export default {
  watch: '../../../**/*.md',
  load(files: string[]) {
    const result: Record<string, Reading> = {}
    for (const file of files) {
      const markdown = readFileSync(file, 'utf8')
      const front = markdown.match(/^---\r?\n[^]*?\r?\n---\s*/)?.[0] || ''
      if (/^layout:\s*false\s*$/m.test(front)) continue
      const source = markdown.slice(front.length).trim()
      if (!source) continue
      const heading = source.match(/^#{1,2}[ \t]+(.+)/)?.[1].trim()
      let lines = 0
      const text = source
        .replace(/<script\b[^>]*>[^]*?<\/script>/g, '')
        .replace(/^`{3}[^\n]*\n([^]*?)^`{3}\s*$/gm, (_, code: string) => {
          lines += code.split('\n').filter((line) => line.trim()).length
          return ''
        })
        .replace(/!?\[([^\]]*)\]\([^)]+\)/g, '$1')
        .replace(/<[^>\n]+>/g, '')
      const words = text.match(/[\u3400-\u9fff]|[\w]+/g)?.length ?? 0
      const minutes = Math.max(1, Math.round(words / 350 + lines / 35))
      result[relative(root, file).replaceAll('\\', '/')] = { minutes, words, heading }
    }
    return result
  },
}

export declare const data: Record<string, Reading>
