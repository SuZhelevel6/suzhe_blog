import { categoryId, isArticle, type BlogEntry } from '../home/articles'
import { readingOrder } from './readingOrder'

interface Item {
  post: BlogEntry
  title: string
  summary: string
}

export function topicsFor(collection: string, pages: BlogEntry[]) {
  const remaining = new Map(
    pages
      .filter((post) => isArticle(post) && categoryId(post.route) === collection)
      .map((post) => [post.route, post]),
  )
  const order = readingOrder[collection]
  const groups = order.map(({ title, items }) => {
    const articles: Item[] = []
    for (const [route, label, summary] of items) {
      const post = remaining.get(route)
      if (!post) continue
      articles.push({ post, title: label || post.meta.title, summary })
      remaining.delete(route)
    }
    return { title, articles }
  })

  // 保留首页的置顶与日期顺序。更具体的子目录优先，未知目录也会自动收录。
  const fallback = { title: collection === 'ai' ? 'AI 实践' : '更多笔记', articles: [] as Item[] }
  const folders = order
    .flatMap(({ folders }, index) => (folders || []).map((path) => ({ path, group: groups[index] })))
    .sort((a, b) => b.path.length - a.path.length)
  for (const post of remaining.values()) {
    const group = folders.find(({ path }) => post.route.startsWith(path))?.group || fallback
    group.articles.push({ post, title: post.meta.title, summary: post.meta.tag?.join(' · ') || '' })
  }
  return [...groups, fallback].filter((group) => group.articles.length)
}
