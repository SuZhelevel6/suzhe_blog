// Apply edits to source ranges, never round-trip a document through a serializer.
// VitePress containers, Vue components, whitespace and code must survive a pass.
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { fromMarkdown } from 'mdast-util-from-markdown'
import { gfmTableFromMarkdown } from 'mdast-util-gfm-table'
import { gfmTable } from 'micromark-extension-gfm-table'

const protectedText =
  /(#!|https?:\/\/[^\s，。、！？；：〈〉《》“”‘’【】（）<>`]+|[\w.+-]+@[\w.-]+|\{#[^}\n]+\}|\{\{[^}\n]+\}\}|&(?:#\d+|[a-z]+);|<[^>\n]+>)/gi
const boundary = /(?<=\p{Script=Han})(?=[a-zA-Z0-9])|(?<=[a-zA-Z0-9])(?=\p{Script=Han})/gu

function spaceText(text) {
  return text
    .split(protectedText)
    .map((piece, index) => {
      if (index % 2 || !/\p{Script=Han}/u.test(piece)) return piece
      return piece
        .replace(boundary, ' ')
        .replace(/(?<=\p{Script=Han})\(([^()\n]{1,60})\)/gu, '（$1）')
        .replace(/(?<=C\+\+|[A-Za-z]\(\))(?=\p{Script=Han})/gu, ' ')
        .replace(/(?<=\p{Script=Han}) +(?=[，。！？；、：])/gu, '')
        .replace(
          /(?<=\p{Script=Han})[,;!?]|(?<![#\\$])[,;!?](?=\p{Script=Han})/gu,
          (mark) => ({ ',': '，', ';': '；', '!': '！', '?': '？' })[mark],
        )
        .replace(/(?<=\p{Script=Han}):(?![:/])/gu, '：')
        .replace(/([，。！？；、：]) +(?=[\p{Script=Han}a-zA-Z0-9])/gu, '$1')
    })
    .join('')
}

export function formatProse(source) {
  const header = source.match(/^---\r?\n[^]*?\r?\n---(?:\r?\n|$)/)?.[0] || ''
  const body = source.slice(header.length)
  const tree = fromMarkdown(body, {
    extensions: [gfmTable()],
    mdastExtensions: [gfmTableFromMarkdown()],
  })
  const edits = []
  function visit(node) {
    // A quoted passage may intentionally preserve the typography of the original.
    if (['blockquote', 'linkReference', 'definition', 'html', 'code', 'image'].includes(node.type))
      return
    const { start, end } = node.position
    const raw = body.slice(start.offset, end.offset)
    if (node.type === 'link' && raw === node.url) return
    if (node.type === 'text') {
      // Work on the raw spelling so entities and escaped punctuation stay intact.
      const next = raw
        .split(/(\r?\n)/)
        .map(spaceText)
        .join('')
      if (next !== raw) edits.push([start.offset, end.offset, next])
      return
    }
    if (
      node.type === 'inlineCode' ||
      node.type === 'strong' ||
      node.type === 'link' ||
      node.type === 'emphasis'
    ) {
      const left = node.type === 'inlineCode' || /^[a-zA-Z0-9]/.test(node.children[0]?.value || '')
      const right =
        node.type === 'inlineCode' || /[a-zA-Z0-9]$/.test(node.children.at(-1)?.value || '')
      if (left && /\p{Script=Han}/u.test(body[start.offset - 1] || ''))
        edits.push([start.offset, start.offset, ' '])
      for (const child of node.children || []) visit(child)
      if (right && /\p{Script=Han}/u.test(body[end.offset] || ''))
        edits.push([end.offset, end.offset, ' '])
      return
    }
    for (const child of node.children || []) visit(child)
  }
  visit(tree)
  let value = header,
    pos = 0
  for (const [start, end, text] of edits) {
    value += body.slice(pos, start) + text
    pos = end
  }
  return value + body.slice(pos)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const write = process.argv.includes('--write')
  const files = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
  if (!files.length) files.push(...globSync('docs/**/*.md', { exclude: ['docs/public/**'] }))
  let changed = 0,
    lines = 0
  for (const file of files.sort()) {
    const original = readFileSync(file, 'utf8')
    const formatted = formatProse(original)
    if (original === formatted) continue
    changed++
    const before = original.split('\n')
    formatted.split('\n').forEach((line, i) => {
      if (before[i] === line) return
      lines++
      if (!write && lines <= 20) console.error(file + ':' + (i + 1), line.trim().slice(0, 110))
    })
    if (write) writeFileSync(file, formatted)
  }
  console.log(
    `排版检查共 ${files.length} 个文件，${write ? '已调整' : '待调整'} ${changed} 个文件中的 ${lines} 行。`,
  )
  if (!write && changed) {
    console.error('用 pnpm format:prose 调整间距和标点，提交前请复核改动。')
    process.exitCode = 1
  }
}
