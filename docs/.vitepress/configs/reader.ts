import { phrases } from './headlines'
import { articleFeatures } from './articleFeatures'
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
  // Place a curated reading cue after the opening paragraph in the static
  // HTML. A tip already present in the introduction takes precedence.
  md.core.ruler.push('suzhe-reading-note', ({ tokens, env, Token }) => {
    const note = articleFeatures[env.relativePath]?.note
    if (!note || env.frontmatter?.layout === false) return
    const section = tokens.findIndex((t) => t.type === 'heading_open' && t.tag === 'h2')
    const intro = section < 0 ? tokens : tokens.slice(0, section)
    const lead = intro.findIndex((t) => t.type === 'paragraph_close' && !t.level)
    if (lead < 0 || intro.some((t) => t.type === 'container_tip_open')) return
    const block = new Token('html_block', '', 0)
    block.content = `<aside class="custom-block tip" data-pagefind-ignore="all" v-pre>
      <p class="custom-block-title">${md.utils.escapeHtml(note.title)}</p>
      <p>${md.utils.escapeHtml(note.text)}</p>
    </aside>\n`
    tokens.splice(lead + 1, 0, block)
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
