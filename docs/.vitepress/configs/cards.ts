import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { SiteConfig } from 'vitepress'
import { openSync, type Font } from 'fontkit'
import sharp from 'sharp'
import { cardLines } from './headlines'
import { cards } from './publication'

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
  function typeset(text: string, x: number, y: number, size: number, ink: string) {
    let left = x
    const paths = [...text].map((char) => {
      const cp = char.codePointAt(0)!
      const font = fonts.find((f) => f.hasGlyphForCodePoint(cp)) || fonts[0]
      const glyph = font.glyphForCodePoint(cp)
      const scale = size / font.unitsPerEm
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
  const queue = Array.from(cards.values())
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let entry; (entry = queue.pop()); ) {
        const { file, title, section } = entry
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
        const target = join(outDir, file)
        mkdirSync(dirname(target), { recursive: true })
        await sharp(Buffer.from(svg))
          .composite([{ input: signature, left: 776, top: 469 }])
          .jpeg({ quality: 90, chromaSubsampling: '4:4:4' })
          .toFile(target)
      }
    }),
  )
}
