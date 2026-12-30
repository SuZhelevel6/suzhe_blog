import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { SiteConfig } from 'vitepress'
import { openSync, type Font } from 'fontkit'
import sharp from 'sharp'
import { articleFeatures } from './articleFeatures'
import { articleCardLines, cardLines } from './headlines'
import { cards, type Card } from './publication'

const labels: Record<string, string> = {
  ai: 'AI 专栏',
  'android-app': 'Android 应用',
  'android-system': 'Android 系统',
  'tech-notes': '技术杂谈',
  resources: '资源收藏',
  labs: '互动实验室',
}

// Convert our OFL subset glyphs to paths. Builds on Linux and macOS do not
// depend on fontconfig, a browser or the runner having Chinese fonts installed.
export async function writeCards({ srcDir, outDir }: SiteConfig) {
  const fonts = ['text', 'extra'].map(
    (part) => openSync(join(srcDir, 'public/fonts/suzhe-' + part + '-bold.woff2')) as Font,
  )
  const signature = await sharp(
    fileURLToPath(new URL('../theme/home/scene/ink-light.webp', import.meta.url)),
  )
    .resize(380)
    .png()
    .toBuffer()
  const portrait = await sharp(
    fileURLToPath(new URL('../theme/assets/suzhe/reading.webp', import.meta.url)),
  )
    .resize(370)
    .png()
    .toBuffer()
  function glyphFor(char: string) {
    const cp = char.codePointAt(0)!
    const font = fonts.find((f) => f.hasGlyphForCodePoint(cp)) || fonts[0]
    return { glyph: font.glyphForCodePoint(cp), units: font.unitsPerEm }
  }
  function width(text: string) {
    return [...text].reduce((sum, char) => {
      const { glyph, units } = glyphFor(char)
      return sum + glyph.advanceWidth / units
    }, 0)
  }
  function typeset(text: string, x: number, y: number, size: number, ink: string) {
    let left = x
    const paths = [...text].map((char) => {
      const { glyph, units } = glyphFor(char)
      const scale = size / units
      const path =
        '<path transform="translate(' +
        left +
        ' ' +
        y +
        ') scale(' +
        scale +
        ' -' +
        scale +
        ')" d="' +
        glyph.path.toSVG() +
        '"/>'
      left += glyph.advanceWidth * scale
      return path
    })
    return '<g fill="' + ink + '">' + paths.join('') + '</g>'
  }
  function siteCard({ title, section }: Card) {
    const lines = cardLines(title)
    const size = Math.min(62, 210 / lines.length)
    const headline = lines
      .map((line, i) =>
        typeset(line, 78, 316 + (i - (lines.length - 1) / 2) * size * 1.35, size, '#101f34'),
      )
      .join('')
    const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
        <defs><radialGradient id="sky" cx="88%" cy="64%" r="78%"><stop stop-color="#cfe6ff"/><stop offset="1" stop-color="#f4f8fc"/></radialGradient></defs>
        <rect width="1200" height="630" fill="url(#sky)"/>
        <circle cx="88" cy="82" r="7" fill="#164ecc"/>
        ${typeset(labels[section] || '苏柘的技术知识库', 114, 92, 27, '#164ecc')}
        ${headline}
        <path d="M80 470H1120" stroke="#ccdced" stroke-width="2"/>
        ${typeset('SuZhe Blog', 80, 563, 34, '#101f34')}
        ${typeset(' / Android Developer', 290, 563, 23, '#4b5c71')}
      </svg>`
    return { svg, overlay: { input: signature, left: 776, top: 469 } }
  }
  function articleCard({ title, section }: Card, article: NonNullable<Card['article']>) {
    const cover = articleFeatures[article.path]?.cover
    const book = article.book && cards.get('cards' + article.book + '.jpg')
    const chapter = book && article.chapter ? '第 ' + article.chapter + ' 章' : ''
    const prefix = chapter && title.startsWith(chapter + '　') ? chapter + '　' : ''
    const series = prefix && book ? book.title + ' · ' + chapter : labels[section]
    const label = 'SuZhe　/　' + (cover?.section || series || '技术笔记')
    const lines = cover?.lines || articleCardLines(title.slice(prefix.length))
    const tags = cover?.tags || article.tags
    const caption = tags.length
      ? tags.slice(0, 3).join('　·　')
      : book && chapter
        ? book.title + '　·　' + chapter
        : 'SuZhe Blog'

    // Balance the two columns as a unit. Measure the actual glyphs so an
    // unbreakable API name or a long series title never runs into the portrait.
    const maxWidth = 650
    const longest = Math.max(...lines.map(width))
    const size = Math.min(54, maxWidth / longest, 232 / lines.length)
    const labelSize = Math.min(22, maxWidth / width(label))
    const captionSize = Math.min(22, maxWidth / width(caption))
    const column = Math.max(longest * size, width(label) * labelSize, width(caption) * captionSize)
    const x = Math.round((1200 - column - 36 - 370) / 2)
    const step = size * 1.36
    const first = 316 - ((lines.length - 1) * step) / 2
    const last = first + (lines.length - 1) * step
    const headline = lines
      .map((line, i) => typeset(line, x, first + i * step, size, '#172b50'))
      .join('')
    const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <defs><radialGradient id="sky" cx="75%" cy="42%" r="70%" gradientTransform="translate(0 .42) scale(1 .78) translate(0 -.42)"><stop stop-color="#aec9ff"/><stop offset="1" stop-color="#f7faff"/></radialGradient></defs>
      <rect width="1200" height="630" fill="url(#sky)"/>
      ${typeset(label, x, first - size - 12, labelSize, '#245ad3')}
      ${headline}
      ${typeset(caption, x, last + 72, captionSize, '#245ad3')}
    </svg>`
    return { svg, overlay: { input: portrait, left: 1200 - x - 370, top: 130 } }
  }

  const queue = Array.from(cards.values())
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let entry; (entry = queue.pop()); ) {
        const { file, article } = entry
        const { svg, overlay } = article ? articleCard(entry, article) : siteCard(entry)
        const target = join(outDir, file)
        mkdirSync(dirname(target), { recursive: true })
        await sharp(Buffer.from(svg))
          .composite([overlay])
          .jpeg({ quality: 90, chromaSubsampling: '4:4:4' })
          .toFile(target)
      }
    }),
  )
}
