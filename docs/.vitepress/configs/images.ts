import type MarkdownIt from 'markdown-it'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { imageSize } from 'image-size'

// The same markup is used by SSR and client-side navigation. Keep src pointing
// to the original so the full-size viewer can always read the source pixels.
export function articleImages(base: string) {
  const previews = new Map<string, { source: string; width: number }>()
  let production = false
  const build = {
    name: 'suzhe-article-images',
    configResolved(config: { command: string }) {
      production = config.command === 'build'
    },
  }
  function configure(md: MarkdownIt) {
    md.core.ruler.push('article-image-priority', ({ tokens }) => {
      // Only a lead illustration in a short introduction is likely to be above the fold.
      for (const block of tokens) {
        if (block.map && block.map[0] >= 14) break
        const first = block.children?.find((item) => item.type === 'image')
        if (first) {
          first.attrSet('loading', 'eager')
          break
        }
      }
    })
    const image = md.renderer.rules.image!
    md.renderer.rules.image = (tokens, index, options, env, renderer) => {
      const token = tokens[index]
      const src = token.attrGet('src')
      if (src && env.path && !/^(?:\w+:|\/)/.test(src)) {
        const source = resolve(dirname(env.path), decodeURIComponent(src.split(/[?#]/)[0]))
        const data = readFileSync(source)
        const { width, height, type } = imageSize(data)
        if (width && height) {
          token.attrSet('width', String(width))
          token.attrSet('height', String(height))
          token.attrSet('decoding', 'async')
          if (!token.attrGet('loading')) token.attrSet('loading', 'lazy')
          if (production && (type === 'png' || type === 'jpg') && data.length > 90 * 1024) {
            const id = createHash('sha256').update(data).digest('hex').slice(0, 16)
            const sizes = new Set([Math.min(768, width), Math.min(1520, width)])
            const candidates = [...sizes].map((w) => {
              const name = id + '-' + w + '.webp'
              previews.set(name, { source, width: w })
              return base + 'media/' + name + ' ' + w + 'w'
            })
            token.attrSet(':srcset', JSON.stringify(candidates.join(', ')))
            const lazy = token.attrGet('loading') === 'lazy'
            token.attrSet('sizes', (lazy ? 'auto, ' : '') + '(max-width: 840px) 90vw, 760px')
          }
        }
      }
      const output = image(tokens, index, options, env, renderer)
      const caption = token.attrGet('alt')?.trim()
      if (tokens.length !== 1 || !caption) return output
      return (
        '<span class="illustration">' +
        output +
        '<span class="caption" data-pagefind-ignore="all" aria-hidden="true" v-pre>' +
        md.utils.escapeHtml(caption) +
        '</span></span>'
      )
    }
  }

  async function write(outDir: string) {
    const { default: sharp } = await import('sharp')
    const folder = join(outDir, 'media')
    mkdirSync(folder, { recursive: true })
    const queue = Array.from(previews)
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let item; (item = queue.pop()); ) {
          const [name, { source, width }] = item
          await sharp(source)
            .resize({ width, withoutEnlargement: true })
            .webp({ quality: 88, effort: 3 })
            .toFile(join(folder, name))
        }
      }),
    )
  }
  return { build, configure, write }
}
