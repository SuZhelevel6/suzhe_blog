// 冻结的教学索引。terms 是已分好词的索引字段，cost 包含段落和引用标签。
export const library = [
  {
    id: 'A',
    text: '设备借用登记表。延期一栏填写申请编号。',
    terms: '设备 借用 设备 借用 延期 登记',
    vector: [0.6, 0.8, 0],
    cost: 96,
  },
  {
    id: 'B',
    text: '仪器续期须在到期前两天提交申请。',
    terms: '仪器 续期 到期 两天 提交 申请',
    vector: [1, 0, 0],
    cost: 128,
  },
  {
    id: 'C',
    text: '设备借用结束后，配件一起归还。',
    terms: '设备 借用 配件 归还',
    vector: [0.45, 0.9, 0],
    cost: 64,
  },
  {
    id: 'D',
    text: 'E42 表示登记版本冲突，请刷新再核对。',
    terms: 'E42 登记 版本 冲突 刷新 核对',
    vector: [0, 0.75, 0.65],
    cost: 112,
  },
  {
    id: 'E',
    text: '借用申请提交失败时，记录错误并联系管理员。',
    terms: '借用 申请 提交 失败 记录 错误 联系 管理员',
    vector: [0.1, 0, 1],
    cost: 80,
  },
]
export const queries = [
  {
    query: '设备借用延期应提前多久？',
    terms: ['设备', '借用', '延期'],
    vector: [1, 0, 0],
    gold: 'B',
  },
  { query: 'E42 对应的错误是什么？', terms: ['E42'], vector: [0, 0, 1], gold: 'D' },
]
const docs = library.map((item) => ({ ...item, tokens: item.terms.split(' ') }))
const avgLength = docs.reduce((n, d) => n + d.tokens.length, 0) / docs.length
function bm25(tokens: string[], query: string[]) {
  const k1 = 1.2,
    b = 0.75
  return query.reduce((score, word) => {
    const df = docs.filter((d) => d.tokens.includes(word)).length
    const idf = Math.log1p((docs.length - df + 0.5) / (df + 0.5))
    const tf = tokens.filter((t) => t === word).length
    return score + (idf * tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * tokens.length) / avgLength))
  }, 0)
}
export function retrieve(question: number, mode: number, k: number, budget: number) {
  const q = queries[question]
  const scored = docs.map((d) => ({
    ...d,
    lex: bm25(d.tokens, q.terms),
    cos:
      d.vector.reduce((n, x, i) => n + x * q.vector[i], 0) /
      Math.hypot(...d.vector) /
      Math.hypot(...q.vector),
  }))
  const rank = (key: 'lex' | 'cos') =>
    scored.filter((x) => x[key] > 0).sort((a, b) => b[key] - a[key])
  const lexical = rank('lex')
  const vector = rank('cos')
  const fused = scored
    .map((d) => {
      const l = lexical.indexOf(d) + 1,
        v = vector.indexOf(d) + 1
      const rrf = (l ? 1 / (60 + l) : 0) + (v ? 1 / (60 + v) : 0)
      return { ...d, l, v, score: [d.lex, d.cos, rrf][mode] }
    })
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
  let used = 0
  const rows = fused.map((d, i) => {
    const selected = i < k && d.cost + used <= budget
    if (selected) used += d.cost
    return { ...d, selected, position: i + 1 }
  })
  const target = rows.find((d) => d.id === q.gold)
  const hit = target !== undefined && target.position <= k
  const loaded = !!target?.selected
  return {
    rows,
    used,
    hit,
    loaded,
    rank: target?.position,
    mrr: target && hit ? 1 / target.position : 0,
  }
}
