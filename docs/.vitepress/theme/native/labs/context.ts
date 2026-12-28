export interface ActionCandidate {
  owner: string
  task: string
  due: string | null
  line: number
}
const expected: ActionCandidate = { owner: '周宁', task: '提交测试报告', due: null, line: 2 }
export const sampleCandidates = [
  '{"owner":"周宁","task":',
  JSON.stringify({ ...expected, line: '2' }, null, 2),
  JSON.stringify({ ...expected, due: '周五' }, null, 2),
  JSON.stringify(expected, null, 2),
]

// 对照第 8 章的具体契约实现，故意不将这个函数当作通用 Schema 验证器。
export function inspectCandidate(raw: string) {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { stage: 0, problems: ['JSON 无法解析。检查引号、逗号与括号。'] }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
    return { stage: 1, problems: ['顶层需要一个对象。'] }
  const record = parsed as Record<string, unknown>
  const shape: string[] = []
  for (const key of Object.keys(expected)) {
    if (!Object.hasOwn(record, key)) shape.push('缺少字段 ' + key)
  }
  for (const key of Object.keys(record)) {
    if (!Object.hasOwn(expected, key)) shape.push('未约定的字段 ' + key)
  }
  if ('owner' in record && record.owner !== '周宁' && record.owner !== '林溪')
    shape.push('owner 只能是林溪或周宁')
  if ('task' in record && (typeof record.task !== 'string' || record.task.length === 0))
    shape.push('task 需要非空字符串')
  if ('due' in record && record.due !== null && typeof record.due !== 'string')
    shape.push('due 需要字符串或 null')
  if ('line' in record && record.line !== 1 && record.line !== 2) shape.push('line 需要整数 1 或 2')
  if (shape.length) return { stage: 1, problems: shape }
  const evidence: string[] = []
  if (record.owner !== expected.owner) evidence.push('最终接手人是周宁。')
  if (record.task !== expected.task)
    evidence.push('本例采用规范任务名“提交测试报告”，其他措辞需另行判断。')
  if (record.due !== null) evidence.push('第 2 行的“期限另定”要求把 due 设为 null。')
  if (record.line !== 2) evidence.push('第 1 行是旧安排，应引用第 2 行。')
  return { stage: evidence.length ? 2 : 3, problems: evidence }
}

export const historyItems = [
  { id: 'H1', cost: 320, content: '项目身份与会议编号 M-03', required: true },
  { id: 'H2', cost: 896, content: '讨论过程与多份候选文案', required: false },
  { id: 'H3', cost: 448, content: '最终改派周宁，期限另定', required: true },
  { id: 'H4', cost: 128, content: '用户希望使用表格展示', required: false },
]
export const referenceItems = [
  { id: 'R1', cost: 768, content: '有效规程，未定期限填空值', required: true },
  { id: 'R2', cost: 640, content: '会议排版范例', required: false },
]
export function assemble(historyBudget: number, strategy: number, reclaim: boolean) {
  const history = historyItems.map((item, i) =>
    strategy === 2 && i === 1 ? { ...item, cost: 128, content: '摘要，仅保留讨论范围' } : item,
  )
  const chosen = new Set<string>()
  let historyUsed = 0
  const order = strategy === 1 ? [0, 2, 3, 1] : [3, 2, 1, 0]
  for (const index of order) {
    const item = history[index]
    if (historyUsed + item.cost > historyBudget) {
      if (strategy === 1) continue
      break
    }
    chosen.add(item.id)
    historyUsed += item.cost
  }
  const remaining = 2048 - (reclaim ? historyUsed : historyBudget)
  let referenceUsed = 0
  for (const item of referenceItems) {
    if (referenceUsed + item.cost > remaining) continue
    chosen.add(item.id)
    referenceUsed += item.cost
  }
  const items = [...history, ...referenceItems].map((item) => ({
    ...item,
    selected: chosen.has(item.id),
  }))
  const missing = items.filter((x) => x.required && !x.selected).map((x) => x.id)
  return {
    historyUsed,
    remaining,
    referenceUsed,
    items,
    missing,
    unused: 2048 - historyUsed - referenceUsed,
  }
}

export interface MemoryRecord {
  revision: number
  value: string | null
}
export const correction: MemoryRecord = { revision: 2, value: '周四 14:00' }
export const previous: MemoryRecord = { revision: 1, value: '周五 14:00' }
export const removal: MemoryRecord = { revision: 3, value: null }
export function newer(old: MemoryRecord | undefined, incoming: MemoryRecord) {
  return old && old.revision >= incoming.revision ? old : incoming
}
export function memoryInput(
  record: MemoryRecord | undefined,
  originalThread: boolean,
  sameProject: boolean,
  read: boolean,
) {
  const local = originalThread && sameProject ? correction.value : null
  const retrieved = read && sameProject && record?.value ? record.value : null
  const conflict = Boolean(local && retrieved && local !== retrieved)
  return { local, retrieved, conflict, effective: local || retrieved }
}
