// Check the structure we can verify. Voice, technical judgment and sources require review.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { fromMarkdown } from 'mdast-util-from-markdown'

const examples = ['android-dev-lessons', 'repo-behavior-map', 'aether'].map(
  (name) => 'docs/ai/' + name + '.md',
)

function candidates() {
  const base = process.env.WRITING_BASE || 'HEAD'
  const git = (...args) =>
    execFileSync('git', [...args, '--', 'docs/**/*.md'], { encoding: 'utf8' }).split('\0')
  const changed = git(
    'diff', '--name-only', '-z', '--diff-filter=ACMR', /^0+$/.test(base) ? 'HEAD' : base,
  )
  const added = git('ls-files', '--others', '--exclude-standard', '-z')
  return [...new Set([...examples, ...changed, ...added])].filter(
    (file) => file && !/(^docs\/(public|\.vitepress)\/|\/index\.md$)/.test(file),
  )
}

function chapter(n) {
  const digits = '〇一二三四五六七八九'
  if (n < 10) return digits[n]
  return (n >= 20 ? digits[Math.floor(n / 10)] : '') + '十' + (n % 10 ? digits[n % 10] : '')
}

export function writingIssues(source) {
  const header = source.match(/^---\r?\n[^]*?\r?\n---(?:\r?\n|$)/)?.[0] || ''
  if (/^(?:book:|draft:\s*true|publish:\s*false|layout:\s*false)/m.test(header)) return []
  const body = source.slice(header.length)
  if (!body.trim()) return []
  const title = header.match(/^title:[ \t]*(.+)$/m)?.[1].trim().replace(/^(["'])(.*)\1$/, '$2')
  const nodes = fromMarkdown(body).children
  const headings = nodes.filter((node) => node.type === 'heading')
  const raw = (node) => body.slice(node.position.start.offset, node.position.end.offset)
  const issues = []
  const headerLines = header.split('\n').length - 1
  let section = 0
  let sub = 0
  let previousDepth = 0
  if (headings[0]?.depth !== 1 || headings.filter((h) => h.depth === 1).length !== 1)
    issues.push('请以唯一的一级标题开始文章')
  for (const h of headings) {
    const text = raw(h).replace(/^#+\s*/, '').replace(/\s*\{#[^}]+\}\s*$/, '').trim()
    const line = headerLines + h.position.start.line
    const report = (message) => issues.push('第 ' + line + ' 行，' + message)
    if (h.depth > previousDepth + 1) report('标题层级不可跳级')
    previousDepth = h.depth
    if (/？|\?(?:\s|$)/.test(text)) report('用陈述式标题直接说明技术主题')
    if (h.depth === 1 && title !== text) report('一级标题须与 frontmatter 的 title 一致')
    if (h.depth === 2) {
      const prefix = chapter(++section) + '、'
      sub = 0
      if (!text.startsWith(prefix) || !text.slice(prefix.length).trim())
        report('本章应以「' + prefix + '」编号并写明主题')
    }
    if (h.depth === 3) {
      const prefix = section + '.' + ++sub + ' '
      if (!section || !text.startsWith(prefix))
        report('请按所属章节连续编号，如「' + (section ? prefix : '1.1 ') + '技术选型」')
    }
  }
  if (!section) issues.push('请按「一、背景」等二级标题组织文章')
  if (section > 1 && !nodes.some((n) => n.type === 'paragraph' && raw(n).trim() === '[[toc]]'))
    issues.push('多章文章需提供 [[toc]] 目录')
  return issues
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = process.argv.length > 2 ? process.argv.slice(2) : candidates()
  for (const file of files) {
    const issues = writingIssues(readFileSync(file, 'utf8'))
    for (const issue of issues) console.error(file + ' · ' + issue)
    if (issues.length) process.exitCode = 1
  }
  if (process.exitCode) console.error('请按 AGENTS.md 修订文章结构。')
  else console.log('文章结构检查通过。请按 AGENTS.md 复核技术内容和个人表达。')
}
