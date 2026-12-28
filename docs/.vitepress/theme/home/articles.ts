import { withBase } from 'vitepress'

// @sugarat/theme 已经把 Markdown 元数据写入 theme.blog.pagesData。
export interface BlogEntry {
  route: string
  meta: {
    title: string
    date: string
    tag: string[]
    top?: number
    description?: string
    book?: string
    chapter?: number
    knowledgeMap?: boolean
    draft?: boolean
    publish?: boolean
    hidden?: boolean
  }
}

export const categories = [
  {
    id: 'android-system',
    name: '系统',
    title: 'Android 系统',
    description: '系统原理、系统定制与驱动开发',
  },
  {
    id: 'android-app',
    name: '应用',
    title: 'Android 应用',
    description: '应用组件、Jetpack 与架构实践',
  },
  { id: 'ai', name: 'AI', title: 'AI 专栏', description: 'AI Native 实战、AI 视频创作与编程工具' },
  {
    id: 'tech-notes',
    name: '杂谈',
    title: '技术杂谈',
    description: '博客手记、跨平台开发、编程语言与读书笔记',
  },
  {
    id: 'resources',
    name: '资源',
    title: '资源收藏',
    description: 'Git 使用技巧、常用命令和工具手册',
  },
]

// Preserve published links while grouping the original AI articles under /ai/.
export function categoryId(route: string) {
  const path = route.replace(/^\//, '')
  return path.startsWith('resources/ai/') ? 'ai' : path.split('/')[0]
}

export function isArticle({ route, meta }: BlogEntry) {
  return !meta.book && !route.endsWith('/index') && route !== '/AboutMe'
}

export function pageLink(route: string) {
  return withBase(route.endsWith('/index') ? route.slice(0, -5) : route + '.html')
}

export function articles(pages: BlogEntry[]) {
  return pages
    .filter(
      ({ meta }) => meta.title?.trim() && !meta.hidden && !meta.draft && meta.publish !== false,
    )
    .sort((a, b) => {
      // 与原列表一致，置顶数字越小越靠前。日期在主题中已标准化为 yyyy/MM/dd hh:mm:ss。
      const rank = (a.meta.top || Number.MAX_SAFE_INTEGER) - (b.meta.top || Number.MAX_SAFE_INTEGER)
      return rank || (b.meta.date || '').localeCompare(a.meta.date || '')
    })
}
