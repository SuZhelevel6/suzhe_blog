import { withBase } from 'vitepress'

// @sugarat/theme 已经把 Markdown 元数据写入 theme.blog.pagesData。
export interface BlogEntry {
  route: string
  meta: {
    title: string
    date: string
    tag: string[]
    top?: number
    publish?: boolean
    hidden?: boolean
  }
}

export const categories = [
  { id: 'android-system', name: '系统' },
  { id: 'android-app', name: '应用' },
  { id: 'tech-notes', name: '杂谈' },
  { id: 'resources', name: '资源' },
]

export function isArticle({ route }: BlogEntry) {
  return !route.endsWith('/index') && route !== '/AboutMe'
}

export function pageLink(route: string) {
  return withBase(route.endsWith('/index') ? route.slice(0, -5) : route + '.html')
}

export function articles(pages: BlogEntry[]) {
  return pages
    .filter(({ meta }) => meta.title?.trim() && !meta.hidden && meta.publish !== false)
    .sort((a, b) => {
      // 与原列表一致，置顶数字越小越靠前。日期在主题中已标准化为 yyyy/MM/dd hh:mm:ss。
      const rank = (a.meta.top || Number.MAX_SAFE_INTEGER) - (b.meta.top || Number.MAX_SAFE_INTEGER)
      return rank || (b.meta.date || '').localeCompare(a.meta.date || '')
    })
}
