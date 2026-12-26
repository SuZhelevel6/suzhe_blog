import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { SiteConfig } from 'vitepress'

// GitHub Pages cannot push styles with the HTML. Keep the rest of the site on
// the shared cacheable stylesheet, but remove the blocking round trip on these
// two entry points. Vite has already resolved font and image URLs against base.
export function inlineEntryStyles({ outDir, site }: SiteConfig) {
  for (const entry of ['index.html', 'android-system/index.html']) {
    const file = join(outDir, entry)
    const html = readFileSync(file, 'utf8')
    const result = html.replace(
      /<link rel="preload stylesheet" href="([^"]+)" as="style">/g,
      (tag, href: string) => {
        if (!href.startsWith(site.base)) return tag
        const asset = href.slice(site.base.length)
        if (!/^(?:assets\/style\.[\w-]+|vp-icons)\.css$/.test(asset)) return tag
        const css = readFileSync(join(outDir, asset), 'utf8')
        if (!css.trim()) return ''
        if (/<\/style/i.test(css) || /url\(["']?\.\.?\//.test(css)) return tag
        return `<style>${css}</style>`
      },
    )
    if (result !== html) writeFileSync(file, result)
  }
}
