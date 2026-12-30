import { globSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { HeadConfig, PageData, SiteConfig } from 'vitepress'
import type { BlogEntry } from '../theme/home/articles'

export const siteUrl = 'https://suzhelevel6.github.io/suzhe_blog/'
export const base = new URL(siteUrl).pathname
export const siteTitle = 'SuZhe Blog · 苏柘的技术知识库'
export const siteDescription =
  '苏柘的 Android 系统与应用开发笔记、AI 编程实践、Kotlin 和 Flutter 项目总结'

export function unpublished(markdown: string) {
  const header = markdown.match(/^---\r?\n[^]*?\r?\n---(?:\r?\n|$)/)?.[0] || ''
  return (
    /^(?:publish:\s*false|draft:\s*true)\s*$/m.test(header) || !markdown.slice(header.length).trim()
  )
}

export function drafts(dir: string) {
  return globSync('**/*.md', { cwd: dir, exclude: ['public/**'] }).filter((file) =>
    unpublished(readFileSync(join(dir, file), 'utf8')),
  )
}

function location(file: string) {
  const relative = file.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '.html')
  return new URL(relative, siteUrl).href
}

export interface Card {
  file: string
  title: string
  section: string
  article?: { path: string; tags: string[]; book?: string; chapter?: number }
}
export const cards = new Map<string, Card>()

export function pageHead(page: PageData): HeadConfig[] {
  if (page.isNotFound || page.relativePath === '404.md') {
    return [['meta', { name: 'robots', content: 'noindex' }]]
  }
  const path = page.relativePath
  const url = location(path)
  const title = page.frontmatter.title || page.title || siteTitle
  const description = page.frontmatter.description || page.description || siteDescription
  const post = !/(^|\/)index\.md$/.test(path) && path !== 'AboutMe.md'
  const file = 'cards/' + path.replace(/\.md$/, '.jpg')
  const section = path.startsWith('resources/ai/') ? 'ai' : path.split('/')[0]
  const { tags, book, chapter, layout } = page.frontmatter
  const article =
    post && layout !== false
      ? { path, tags: Array.isArray(tags) ? tags : [], book, chapter }
      : undefined
  cards.set(file, { file, title, section, article })
  const image = new URL(file, siteUrl).href
  return [
    ['link', { rel: 'canonical', href: url }],
    ['meta', { property: 'og:type', content: post ? 'article' : 'website' }],
    ['meta', { property: 'og:site_name', content: 'SuZhe Blog' }],
    ['meta', { property: 'og:title', content: title }],
    ['meta', { property: 'og:description', content: description }],
    ['meta', { property: 'og:url', content: url }],
    ['meta', { property: 'og:image', content: image }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { property: 'og:image:alt', content: title }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:title', content: title }],
    ['meta', { name: 'twitter:description', content: description }],
    ['meta', { name: 'twitter:image', content: image }],
  ]
}

function xml(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

// The theme formats the publication time in the build timezone (Asia/Shanghai).
export function writeFeed({ outDir, site }: SiteConfig) {
  const pages: BlogEntry[] = site.themeConfig.blog.pagesData
  const entries = pages
    .filter(
      ({ route, meta }) =>
        !route.endsWith('/index') &&
        route !== '/AboutMe' &&
        meta.title &&
        !meta.book &&
        !meta.hidden &&
        meta.publish !== false &&
        !meta.draft,
    )
    .sort((a, b) => b.meta.date.localeCompare(a.meta.date))
  const items = entries.map(({ route, meta }) => {
    const link = xml(location(route.slice(1) + '.md'))
    const time = new Date(meta.date.replaceAll('/', '-').replace(' ', 'T') + '+08:00')
    return [
      '<item>',
      '<title>' + xml(meta.title) + '</title>',
      '<link>' + link + '</link>',
      '<guid isPermaLink="true">' + link + '</guid>',
      '<pubDate>' + time.toUTCString() + '</pubDate>',
      '<description>' + xml(meta.description || meta.title) + '</description>',
      ...(meta.tag || []).map((tag) => '<category>' + xml(tag) + '</category>'),
      '</item>',
    ].join('\n')
  })
  const output = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
    '<title>' + xml(siteTitle) + '</title>',
    '<link>' + siteUrl + '</link>',
    '<atom:link href="' + siteUrl + 'feed.xml" rel="self" type="application/rss+xml"/>',
    '<language>zh-CN</language>',
    '<description>' + xml(siteDescription) + '</description>',
    ...items,
    '</channel></rss>',
  ].join('\n')
  writeFileSync(join(outDir, 'feed.xml'), output)
}

// Keep bookmarks made before an article was split. This index is requested
// only on an old fragment URL, never on an ordinary visit to a book.
export function writeChapterMaps({ outDir, site }: SiteConfig) {
  const pages: BlogEntry[] = site.themeConfig.blog.pagesData
  const books = new Map<string, Map<string, string>>()
  for (const { route, meta } of pages) {
    if (!meta.book || !meta.chapter) continue
    const html = readFileSync(join(outDir, route + '.html'), 'utf8')
    const ids = books.get(meta.book) || new Map<string, string>()
    for (const match of html.matchAll(/<h[1-6]\b[^>]*\bid="([^"]+)"/g)) {
      if (match[1] !== 'type-heading' && !ids.has(match[1])) ids.set(match[1], route)
    }
    books.set(meta.book, ids)
  }
  for (const [book, ids] of books) {
    if (!pages.some((p) => p.route === book)) throw new Error('找不到章节所属的文章 ' + book)
    writeFileSync(join(outDir, book + '.chapters.json'), JSON.stringify(Object.fromEntries(ids)))
  }
}
