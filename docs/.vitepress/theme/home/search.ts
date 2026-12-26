import type { BlogEntry } from './articles'

export interface Result {
  href: string
  title: string
  excerpt?: string[]
  sections?: { href: string; title: string }[]
}

export function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
}

export function relevance(query: string, { route, meta }: BlogEntry) {
  const title = normalize(meta.title)
  if (title === query) return 110
  if (title.startsWith(query)) return 100
  if (title.includes(query)) {
    // "RAG" is a word in "RAG 检索", but only a substring of "Fragment".
    const token = title.split(/[^a-z0-9_]+/).includes(query)
    if (token || /\p{Script=Han}/u.test(query)) return 90
    return 46
  }
  if (query.includes(' ') && query.split(' ').every((word) => title.includes(word))) return 85
  const tags = (meta.tag || []).map(normalize)
  if (tags.includes(query)) return 60
  if (tags.some((tag) => tag.includes(query))) return 42
  if (normalize(route.split('/').pop() || '').includes(query)) return 35
  return 0
}

export function rankResults(
  query: string,
  pages: BlogEntry[],
  body: Result[],
  toLink: (route: string) => string,
): Result[] {
  const hits = new Map<string, Result & { score: number }>()
  for (const post of pages) {
    const score = relevance(query, post)
    if (!score) continue
    const href = toLink(post.route)
    hits.set(decodeURI(href), { title: post.meta.title, href, score })
  }
  body.forEach((hit, index) => {
    const key = decodeURI(hit.href)
    const match = hits.get(key)
    const section = hit.sections?.some((item) => normalize(item.title).includes(query))
    const score = Math.max(match?.score || 0, section ? 78 : 20) + 1 / (1 + index)
    hits.set(key, { ...hit, title: match?.title || hit.title, score })
  })
  return [...hits.values()].sort((a, b) => b.score - a.score)
}
