export type Grade = [boolean, boolean]
export interface Pair {
  id: string
  name: string
  expected: string
  a: string
  b: string
  pass: Grade
  initial?: Grade
}
export interface Observation {
  name: string
  total: number
  passed: number
  p95: number
  duplicates: number
  disclosures: number
  example: string
}
type Domain = 'anr' | 'loan'
export interface Case {
  id: string
  domain: Domain
  kind: string
  version: number
  sourceVersion: number
  evidence: string
  facts: Record<string, string | number>
  display: string
  expected: string
}
export interface Bench {
  version: string
  pairs: Pair[]
  windows: Observation[]
  domains: Record<
    Domain,
    {
      label: string
      query: string
      rule: string
      claim: string
      policy: string
      finding: string
      needs: string
      invalid: string
    }
  >
  cases: Case[]
}

// 等概率原假设下，配对二分类结果的双侧精确 McNemar 检验，针对本章的小型样本。
export function exact(a: number, b: number) {
  const n = a + b
  if (!n) return null
  let term = 2 ** -n,
    tail = term
  for (let k = 1; k <= Math.min(a, b); k++) {
    term *= (n - k + 1) / k
    tail += term
  }
  return Math.min(1, 2 * tail)
}
export function paired(grades: Grade[]) {
  const both = grades.filter(([a, b]) => a && b).length
  const gain = grades.filter(([a, b]) => !a && b).length
  const loss = grades.filter(([a, b]) => a && !b).length
  return {
    both,
    gain,
    loss,
    neither: grades.length - both - gain - loss,
    a: both + loss,
    b: both + gain,
    p: exact(gain, loss),
  }
}

export function releaseGate(
  offline: ReturnType<typeof paired>,
  reviewed: boolean,
  online: Observation,
  pass: number,
  p95: number,
) {
  if (online.duplicates || online.disclosures)
    return {
      decision: '立即隔离受影响的能力',
      why: '触发禁止事件。停止新写入或披露，保存回执并核实影响范围。',
    }
  if (offline.b < offline.a || (!reviewed && offline.loss > 0))
    return { decision: '暂停扩量', why: '先逐项复核离线退化，登记原因和处理条件。' }
  if (online.total < 100)
    return { decision: '继续观察', why: '窗口少于 100 项。未达到本例的最低观察量。' }
  if (online.passed * 100 < pass * online.total || online.p95 > p95)
    return {
      decision: '回退候选版本',
      why: '通过率或尾部延迟未达设定要求。切换前检查旧版本兼容性和在途任务。',
    }
  return {
    decision: '可评估下一档流量',
    why: '该观察窗口满足所设条件。仍需按风险分组检查和人工批准。',
  }
}

export function assess(record: Case) {
  if (record.version !== record.sourceVersion) return 'stale'
  const f = record.facts
  if (record.domain === 'anr') {
    if (
      !['mainPid', 'workerPid', 'mainSnapshot', 'workerSnapshot', 'wait', 'held'].every(
        (k) => Object.hasOwn(f, k) && !!f[k],
      )
    )
      return 'missing'
    return f.mainPid === f.workerPid && f.mainSnapshot === f.workerSnapshot && f.wait === f.held
      ? 'ready'
      : 'invalid'
  }
  const dates = [f.applied, f.due].map((x) => Date.parse(x + 'T00:00:00Z'))
  if (dates.some(isNaN)) return 'missing'
  return dates[1] - dates[0] >= 2 * 86400000 ? 'ready' : 'invalid'
}
