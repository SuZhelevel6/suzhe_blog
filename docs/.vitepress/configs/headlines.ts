// Segment once at build time. Browsers may ship different ICU dictionaries,
// which would otherwise produce different server and client title markup.
const segments = new Intl.Segmenter('zh-CN', { granularity: 'word' })

export function phrases(title: string) {
  const parts: string[] = []
  // Keep common technical terms together even when ICU splits them into characters.
  const pieces = title.split(
    /(主线程|线程|页面|点击|加载|排查|一本正经|胡说八道|跨进程|持锁|无响应|系统启动)/,
  )
  const words = pieces.flatMap((piece, i) =>
    i % 2 ? [piece] : Array.from(segments.segment(piece), (item) => item.segment),
  )
  for (const segment of words) {
    if (parts.length && /^[，。、：？！》）】”」]/.test(segment)) parts[parts.length - 1] += segment
    else if (/[《（【“「]$/.test(parts.at(-1) || '')) parts[parts.length - 1] += segment
    else parts.push(segment)
  }
  return parts
}

const width = (line: string) => [...line].reduce((n, c) => n + (c.charCodeAt(0) < 128 ? 1 : 2), 0)

// Prefer a natural pause or a project/subtitle boundary on illustrated cards.
export function articleCardLines(title: string) {
  return title
    .split(/(?<=[，？])| - /)
    .filter(Boolean)
    .flatMap((clause) => {
      if (width(clause) <= 27) return [clause]
      const pair = clause.split(/(?=与)/).map((part) => part.trim())
      if (pair.length === 2 && pair.every((p) => width(p) >= 8 && width(p) <= 27)) return pair
      const parts = clause.split(/(Android \d+|多型号|一本正经地|（[^）]+）)/)
      return cardLines(clause, parts.flatMap((part, i) => (i % 2 ? [part] : phrases(part))))
    })
}

// Keep the short second line on a share card from becoming a single word.
export function cardLines(title: string, parts = phrases(title)) {
  if (width(title) <= 27) return [title]
  const rows: string[] = []
  let line = ''
  let remaining = width(title)
  for (const part of parts) {
    const candidate = line + part
    const target = remaining / Math.max(1, Math.ceil(remaining / 27))
    if (
      line.trim() &&
      width(candidate) > target &&
      (width(candidate) > 27 || width(line) >= target - 2)
    ) {
      rows.push(line.trim())
      remaining -= width(line)
      line = part.trimStart()
    } else line = candidate
  }
  if (line.trim()) rows.push(line.trim())
  return rows
}
