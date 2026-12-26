// Validate what will actually be uploaded, including generated anchors and
// the GitHub Pages prefix. No network, dev server or GitHub credentials needed.
import { existsSync, globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'parse5'
import { SaxesParser } from 'saxes'
import { imageSize } from 'image-size'

const dist = 'docs/.vitepress/dist'
const site = new URL('https://suzhelevel6.github.io/suzhe_blog/')
const html = globSync('**/*.html', { cwd: dist })
const read = (file) => readFileSync(join(dist, file), 'utf8')
const pages = new Map()
const links = []
const errors = []
let pictures = 0,
  fragments = 0,
  chapters = 0
function check(ok, reason) {
  if (!ok) errors.push(reason)
}
function collect(node, page, inArticle = false) {
  const attrs = Object.fromEntries((node.attrs || []).map(({ name, value }) => [name, value]))
  const classes = (attrs.class || '').split(' ')
  if (node.tagName === 'h1') page.headings++
  if (
    inArticle &&
    node.nodeName === '#text' &&
    node.value.includes('**') &&
    /[\u3400-\u9fff]/.test(node.value)
  ) {
    check(false, page.file + ' 有未渲染的 Markdown 加粗标记 ' + node.value.slice(0, 35))
  }
  if (attrs.id) {
    check(!page.ids.has(attrs.id), page.file + ' 重复 ID ' + attrs.id)
    page.ids.add(attrs.id)
  }
  if (classes.includes('reader-unpublished')) errors.push(page.file + ' 文章没有正文')
  if (node.tagName === 'meta') page.meta[attrs.name || attrs.property] = attrs.content
  if (node.tagName === 'link') {
    if (attrs.rel === 'canonical') page.canonical = attrs.href
    if (attrs.type === 'application/rss+xml') page.feed = attrs.href
  }
  if (node.tagName === 'a' && attrs.href) links.push([page.file, attrs.href])
  if (node.tagName === 'img' && attrs.src) {
    links.push([page.file, attrs.src])
    if (inArticle) {
      pictures++
      check(
        attrs.alt && !/^(img|image-\d+)$/i.test(attrs.alt),
        page.file + ' 图片缺少说明 ' + attrs.src,
      )
      if (attrs.src.startsWith(site.pathname)) {
        check(
          Number(attrs.width) > 0 && Number(attrs.height) > 0,
          page.file + ' 图片缺少尺寸 ' + attrs.src,
        )
        check(
          ['lazy', 'eager'].includes(attrs.loading),
          page.file + ' 缺少图片加载策略 ' + attrs.src,
        )
      }
      for (const entry of attrs.srcset?.split(',') || [])
        links.push([page.file, entry.trim().split(/\s+/)[0]])
    }
  }
  for (const child of node.childNodes || [])
    collect(
      child,
      page,
      (inArticle || classes.includes('vp-doc')) &&
        !['code', 'pre', 'script', 'style', 'kbd'].includes(node.tagName),
    )
}
function local(url) {
  return (
    decodeURIComponent(url.pathname.slice(site.pathname.length)) +
    (url.pathname.endsWith('/') ? 'index.html' : '')
  )
}
function inspect(from, href) {
  const url = new URL(href, new URL(from, site))
  if (url.origin !== site.origin) return
  check(url.pathname.startsWith(site.pathname), from + ' 链接缺少站点路径 ' + href)
  const file = local(url)
  if (!existsSync(join(dist, file))) {
    errors.push(from + ' 链接不存在 ' + href)
    return
  }
  if (file.endsWith('.html') && file !== '404.html')
    check(pages.has(file), from + ' 路径大小写不匹配 ' + file)
  if (url.hash && pages.has(file)) {
    fragments++
    const id = decodeURIComponent(url.hash.slice(1))
    check(pages.get(file).ids.has(id), from + ' 目标锚点不存在 ' + decodeURI(href))
  }
}
const previewUrls = new Set()
for (const file of html) {
  const page = { file, ids: new Set(), meta: {}, headings: 0 }
  collect(parse(read(file)), page)
  if (file === '404.html') continue
  check(page.headings === 1, file + ' 应只有一个主标题')
  pages.set(file, page)
  const expected = new URL(file.replace(/(^|\/)index\.html$/, '$1'), site).href
  const m = page.meta
  check(page.canonical === expected, file + ' canonical 错误 ' + page.canonical)
  check(m['og:url'] === expected, file + ' og:url 错误')
  check(m['og:title'] && m['twitter:title'] === m['og:title'], file + ' 分享标题错误')
  check(
    m.description &&
      m.description === m['og:description'] &&
      m.description === m['twitter:description'],
    file + ' 分享摘要错误',
  )
  check(page.feed === site.pathname + 'feed.xml', file + ' 未声明 RSS')
  const preview = m['og:image']
  check(
    preview?.startsWith(site.href + 'cards/') && preview === m['twitter:image'],
    file + ' 分享图地址错误',
  )
  check(!previewUrls.has(preview), file + ' 分享图重复')
  previewUrls.add(preview)
  if (preview) {
    const size = imageSize(readFileSync(join(dist, local(new URL(preview)))))
    check(size.width === 1200 && size.height === 630, file + ' 分享图尺寸错误')
  }
}
for (const entry of links) inspect(...entry)
for (const file of globSync('**/*.chapters.json', { cwd: dist })) {
  const map = JSON.parse(read(file))
  check(Object.keys(map).length > 0, file + ' 章节映射为空')
  for (const [id, route] of Object.entries(map)) {
    inspect(file, site.pathname + route.slice(1) + '.html#' + encodeURIComponent(id))
  }
  chapters += new Set(Object.values(map)).size
}
function fields(file, names) {
  const values = Object.fromEntries(names.map((name) => [name, []]))
  const parser = new SaxesParser({ xmlns: true })
  let current = '',
    text = ''
  parser.on('opentag', (tag) => {
    current = tag.name
    text = ''
  })
  parser.on('text', (value) => {
    text += value
  })
  parser.on('closetag', (tag) => {
    if (tag.name === current && names.includes(current)) values[current].push(text.trim())
    current = ''
  })
  parser.write(read(file)).close()
  return values
}
const sitemap = fields('sitemap.xml', ['loc']).loc
check(sitemap.length === pages.size && new Set(sitemap).size === pages.size, '站点地图缺页或重复')
for (const link of sitemap) {
  const url = new URL(link)
  check(
    url.href.startsWith(site.href) && pages.get(local(url))?.canonical === url.href,
    '站点地图地址错误 ' + link,
  )
}
const rss = fields('feed.xml', ['guid', 'pubDate'])
check(
  rss.guid.length > 0 &&
    rss.guid.length === new Set(rss.guid).size &&
    rss.guid.length === rss.pubDate.length,
  'RSS 文章或日期数量错误',
)
for (const [i, entry] of rss.guid.entries()) {
  check(sitemap.includes(entry), 'RSS 非正式地址 ' + entry)
  const time = Date.parse(rss.pubDate[i])
  check(
    Number.isFinite(time) && (!i || time <= Date.parse(rss.pubDate[i - 1])),
    'RSS 日期或顺序错误 ' + entry,
  )
}
const count = read('index.html').match(/(\d+) 篇文章 ·/)?.[1]
check(Number(count) === rss.guid.length, '首页文章数与 RSS 收录数量不同')
const index = JSON.parse(read('pagefind/pagefind-entry.json'))
check(index.languages?.['zh-cn']?.page_count >= rss.guid.length, '中文全文索引缺失或收录数量异常')
check(read('robots.txt').includes(site.href + 'sitemap.xml'), 'robots.txt 中的站点地图地址错误')
console.log(
  `校验 ${pages.size} 页 · ${fragments} 个锚点引用 · ${pictures} 张正文插图 · ${chapters} 个分章页面 · ${rss.guid.length} 篇订阅文章`,
)
if (errors.length) {
  console.error(errors.slice(0, 45).join('\n'))
  throw new Error('站点检查发现 ' + errors.length + ' 个问题')
}
