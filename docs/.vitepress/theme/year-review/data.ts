// Anonymous counts only. A conversation can be active in more than one month.
export const sources = [
  {
    name: 'Cursor',
    messages: [0, 0, 0, 0, 107, 683, 876, 1165, 714, 892, 802, 4],
    threads: [0, 0, 0, 0, 26, 100, 117, 75, 77, 65, 56, 3],
    conversations: 484,
  },
  {
    name: 'Codex',
    messages: [0, 0, 0, 0, 40, 0, 0, 0, 5, 0, 0, 314],
    threads: [0, 0, 0, 0, 7, 0, 0, 0, 1, 0, 0, 41],
    conversations: 49,
  },
]
export const days = [0, 0, 0, 0, 11, 22, 24, 22, 22, 18, 21, 7]
export const sum = (counts: number[]) => counts.reduce((a, b) => a + b, 0)
export const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 })
export const pct = (n: number, total: number) => (100 * n / total).toFixed(1) + '%'
function combine(key: 'messages' | 'threads') {
  return sources[0][key].map((n, i) => n + sources[1][key][i])
}
export const messages = combine('messages')
export const threads = combine('threads')
// Number of conversations with 1, 2–4, 5–9, 10–19 and 20+ user messages.
export const depth = [97, 137, 125, 95, 79]
export const total = sum(messages)
export const conversations = sum(depth)
export const indicators = [
  { name: '我的发言', value: total, unit: '条', series: messages, icon: 'chat' },
  { name: '对话总数', value: conversations, unit: '段', series: threads, icon: 'layers' },
  { name: '活跃天数', value: sum(days), unit: '天', series: days, icon: 'calendar' },
  { name: '平均每段发言', value: total / conversations, unit: '条',
    series: messages.map((n, i) => n ? n / threads[i] : 0), icon: 'pulse' },
] as const

// Curated vocabulary. Each count is the number of messages containing the term.
export const words = [
  ['分析', 748, 218], ['问题', 945, 136], ['为什么', 392, 44], ['方案', 422, 48],
  ['修改', 562, 49], ['是否', 516, 79], ['如果', 410, 51], ['先', 481, 67],
  ['再', 621, 52], ['然后', 368, 42], ['检查', 261, 40], ['原因', 202, 42],
  ['看看', 210, 34], ['不要', 246, 15], ['如何', 172, 21], ['建议', 171, 32],
  ['优化', 169, 39], ['确认', 131, 10], ['设计', 167, 26], ['希望', 145, 25],
  ['理解', 143, 16], ['总结', 122, 17], ['验证', 77, 5], ['继续', 128, 12], ['帮我', 110, 23],
] as const
export type Term = typeof words[number]
