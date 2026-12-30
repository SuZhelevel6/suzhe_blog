import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'
import { exampleArchive, examplePath, writeExamples } from './configs/courseExamples'
import { configureReader } from './configs/reader'
import { articleImages } from './configs/images'
import {
  base,
  siteUrl,
  siteTitle,
  siteDescription,
  drafts,
  pageHead,
  writeFeed,
  writeChapterMaps,
} from './configs/publication'

// 导入主题的配置
import { blogTheme } from './blog-theme'
// 导入导航栏配置
import { nav } from './configs/nav'
import { languages } from './configs/languages'
import { systemLayerHead } from './configs/systemLayer'
import { inlineEntryStyles } from './configs/entryStyles'

const images = articleImages(base)
const srcDir = fileURLToPath(new URL('../', import.meta.url))
const siteKeywords = 'Android开发,AI 编程,Kotlin,Flutter,系统定制,技术博客,嵌入式Android'

// Vitepress 默认配置
// 详见文档：https://vitepress.dev/reference/site-config
export default defineConfig({
  // 继承博客主题(@sugarat/theme)
  extends: blogTheme,
  base,
  srcExclude: drafts(srcDir),
  lang: 'zh-cn',
  title: 'SuZhe Blog',
  description: siteDescription,
  lastUpdated: true,
  appearance: true,
  async buildEnd(config) {
    inlineEntryStyles(config)
    writeFeed(config)
    writeChapterMaps(config)
    writeExamples(config.srcDir, config.outDir)
    const { writeCards } = await import('./configs/cards')
    await writeCards(config)
    await images.write(config.outDir)
  },
  scrollOffset: 112,
  // Index pages link to long code-heavy articles. Fetch only on navigation.
  router: { prefetchLinks: false },
  markdown: {
    config(md) {
      blogTheme.markdown.config(md)
      images.configure(md)
      configureReader(md)
    },
    toc: { level: [2] },
    languages,
    languageAlias: { gradle: 'groovy', kotin: 'kotlin' },
  },
  vite: {
    plugins: [
      images.build,
      {
        name: 'suzhe-course-download',
        configureServer(server) {
          server.middlewares.use(base + examplePath, (_request, response) => {
            response.setHeader('Content-Type', 'application/zip')
            response.end(exampleArchive(srcDir))
          })
        },
      },
    ],
    // A production build can run alongside the local preview. Ignore its transient files.
    server: {
      watch: {
        ignored: [
          '**/.vitepress/.temp/**',
          '**/.vitepress/dist/**',
          '**/.vitepress/config.mts.timestamp-*.mjs',
          // Data loaders also create short-lived modules that are gone before a theme reload.
          '**/*.data.ts.timestamp-*.mjs',
        ],
      },
    },
    css: { preprocessorOptions: { scss: { api: 'modern' } } },
  },

  // Sitemap 配置
  sitemap: {
    hostname: siteUrl,
  },

  // 详见：https://vitepress.dev/zh/reference/site-config#head
  head: [
    // 基础配置
    ['link', { rel: 'icon', href: base + 'logo.svg' }],
    ['meta', { name: 'author', content: '苏柘' }],
    ['meta', { name: 'keywords', content: siteKeywords }],

    [
      'link',
      { rel: 'alternate', type: 'application/rss+xml', title: siteTitle, href: base + 'feed.xml' },
    ],
    ['meta', { property: 'og:locale', content: 'zh_CN' }],

    // 移动端优化
    ['meta', { name: 'theme-color', content: '#0a1423', media: '(prefers-color-scheme: dark)' }],
    ['meta', { name: 'theme-color', content: '#f4f8fc', media: '(prefers-color-scheme: light)' }],
    ['meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }],
    ['meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'default' }],
  ],

  // 动态生成 canonical URL
  transformHead: ({ pageData }) => {
    const links = pageHead(pageData)
    if (pageData.relativePath === 'android-system/index.md') {
      links.push(['script', { id: 'sz-initial-layer' }, systemLayerHead])
    }
    return links
  },
  // VitePress leaves the 404 mount point empty even when the theme rendered it.
  // Keep the return link available on a missing URL before the app starts.
  transformHtml(html, _file, { page, content }) {
    if (page === '404.md') {
      return html.replace('<div id="app"></div>', () => `<div id="app">${content}</div>`)
    }
  },
  themeConfig: {
    // 展示 2,6 级标题在目录中
    outline: {
      level: [2, 6],
      label: '目录',
    },
    // 默认文案修改
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '相关文章',
    lastUpdatedText: '上次更新于',

    // 设置logo
    logo: '/logo.svg',

    // 导航栏配置（从 ./configs/nav.ts 导入）
    nav,
    socialLinks: [
      {
        icon: 'github',
        link: 'https://github.com/SuZhelevel6',
      },
    ],
  },
})
