import { getThemeConfig } from '@sugarat/theme/node'

const blogTheme = getThemeConfig({
  mermaid: true,
  search: { manual: true },
  timeZone: 0, // Frontmatter already includes the time zone.
  author: '苏柘',
  footer: { message: '山河远阔，人间烟火' },
  themeColor: 'el-blue',
  darkTransition: false,
  recommend: false,
  hotArticle: false,
  friend: [
    {
      nickname: '粥里有勺糖',
      url: 'https://sugarat.top',
      des: '博客主题作者',
      avatar: 'https://sugarat.top/logo.png',
    },
    {
      nickname: 'VitePress',
      url: 'https://vitepress.dev/',
      des: '静态站点生成器',
      avatar: 'https://vitepress.dev/vitepress-logo-large.webp',
    },
  ],
})

// Keep Mermaid's virtual config and Markdown syntax, but defer the renderer
// until a page actually contains a diagram.
for (const plugin of blogTheme.vite.plugins) {
  if (plugin.name === 'vite-plugin-mermaid') delete plugin.transform
}

export { blogTheme }
