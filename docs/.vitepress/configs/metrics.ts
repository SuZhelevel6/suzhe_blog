import { fromMarkdown } from 'mdast-util-from-markdown'
import { gfmTableFromMarkdown } from 'mdast-util-gfm-table'
import { gfmTable } from 'micromark-extension-gfm-table'

// Read the same text for both article estimates and the site footer. URLs,
// heading IDs, Vue bindings and fenced examples are not prose.
export function metrics(markdown: string) {
  const body = markdown.replace(/^---\r?\n[^]*?\r?\n---\s*/, '')
  const tree = fromMarkdown(body, {
    extensions: [gfmTable()],
    mdastExtensions: [gfmTableFromMarkdown()],
  })
  let words = 0
  let lines = 0
  function visit(node: { type: string; value?: string; children?: { type: string }[] }) {
    if (node.type === 'code') {
      lines += node.value?.split('\n').filter((line) => line.trim()).length || 0
    } else if (node.type === 'text' || node.type === 'inlineCode') {
      const text = node.value?.replace(/\{[.#][^}\n]+\}|\[\[toc\]\]|:::\s*\w*/g, '')
      words += text?.match(/\p{Script=Han}|[A-Za-z0-9_]+/gu)?.length || 0
    }
    node.children?.forEach(visit)
  }
  visit(tree)
  return { words, minutes: Math.max(1, Math.round(words / 350 + lines / 35)) }
}
