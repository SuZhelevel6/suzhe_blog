import { phrases } from './headlines'
import type MarkdownIt from 'markdown-it'

// The reader draws the title above the byline. Transfer the Markdown heading's
// permanent id to that visible title instead of indexing an invisible second h1.
export function configureReader(md: MarkdownIt) {
  md.core.ruler.push('suzhe-title', ({ tokens, env }) => {
    const meta = env.frontmatter
    if (!meta || meta.layout === false) return
    if (meta.title?.length > 10) meta.titleParts = phrases(meta.title)
    const heading = tokens.findIndex((t) => t.type === 'heading_open')
    if (heading < 0 || tokens[heading].tag !== 'h1') return
    const title = tokens[heading + 1].content.replace(/\s*\{#[^}]+\}\s*$/, '').trim()
    if (meta.title && title !== meta.title) return
    meta.title ||= title
    meta.titleId = tokens[heading].attrGet('id')
    tokens.splice(heading, 3)
  })
  const toc = md.renderer.rules.toc_body!
  md.renderer.rules.toc_body = (tokens, ...args) =>
    toc(
      tokens.filter((token) => !token.attrGet('class')?.split(' ').includes('ignore-header')),
      ...args,
    )
  md.renderer.rules.toc_open = () =>
    '<nav class="table-of-contents" aria-label="正文目录" data-pagefind-ignore="all">'
}
