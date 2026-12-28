export interface CallRequest {
  write: boolean
  canWrite: boolean
  approved: boolean
  current: boolean
}
export function authorize(input: CallRequest) {
  if (!input.current) return '版本已变更，重新读取目标'
  if (!input.write) return ''
  if (!input.canWrite) return '当前身份没有写入权限'
  if (!input.approved) return '缺少针对草稿 D9 第 3 版的批准'
  return ''
}

export const replies = [
  { id: 40, failed: false, text: '另一请求的成功结果' },
  { id: 41, failed: true, text: '业务检查失败，未执行' },
  { id: 41, failed: false, text: '执行成功' },
]

export function accept(index: number, write: boolean) {
  const reply = replies[index]
  if (!reply || reply.id !== 41)
    return {
      matched: false,
      success: false,
      message: 'ID 不属于当前请求，隔离该回执并继续等待 41。',
    }
  if (reply.failed)
    return {
      matched: true,
      success: false,
      message: '41 已配对，工具报告业务失败。向 call_7 返回错误状态。',
    }
  return {
    matched: true,
    success: true,
    message: write
      ? '41 已配对。登记记录 R8，向 call_7 返回工单编号。'
      : '41 已配对。向 call_7 返回 M-02 第 3 版的原文。',
  }
}

export interface Stage {
  name: string
  start: number
  duration: number
}
export function schedule(style: number, need: boolean, depends: boolean, duration: number) {
  const begin = 20,
    left = 120,
    right = duration,
    join = 40
  const included = need || style === 0
  const parallel = style === 2 && !depends
  const rightStart = begin + (parallel ? 0 : left)
  const joinStart = Math.max(begin + left, included ? rightStart + right : 0)
  const stages: Stage[] = [
    { name: '解析请求', start: 0, duration: begin },
    { name: '查规程', start: begin, duration: left },
  ]
  if (included) stages.push({ name: '查台账', start: rightStart, duration: right })
  stages.push({ name: '汇总结果', start: joinStart, duration: join })
  return {
    stages,
    total: joinStart + join,
    work: stages.reduce((n, s) => n + s.duration, 0),
    calls: included ? 2 : 1,
  }
}

export type Action = 'device' | 'manual' | 'deliver' | 'handoff'
export const actions: Record<Action, string> = {
  device: '读设备版本',
  manual: '查对应规程',
  deliver: '交付答复',
  handoff: '请求接管',
}
export function inspectPath(scenario: number, budget: number, decisions: Action[]) {
  const history: { action: Action; observation: string }[] = []
  let version = false,
    reference = false,
    problem = false
  let status = '调查中'
  for (const action of decisions) {
    if (status !== '调查中') break
    let observation = ''
    if (action === 'device') {
      if (scenario === 1) {
        observation = '登记表没有版本，需向用户补充确认。'
        problem = true
      } else {
        observation = '版本为 3.2，依据为设备登记 D1。'
        version = true
      }
    } else if (action === 'manual') {
      if (!version) observation = '缺少已核验的版本，未执行查询。'
      else if (scenario === 2) {
        observation = '3.2 版资料查询成功，匹配记录为零。'
        problem = true
      } else {
        observation = '3.2 版规程 P4 要求先导出运行记录。'
        reference = true
      }
    } else if (action === 'deliver') {
      if (version && reference) {
        observation = '答复附带 D1 与 P4，完成条件满足。'
        status = '已交付'
      } else observation = '验收未通过，缺少版本或规程依据。'
    } else {
      observation = version ? '移交设备版本和规程查询记录。' : '请补充版本与可用的规程来源。'
      status = '已转人工'
    }
    history.push({ action, observation })
    if (status === '调查中' && history.length >= budget) status = '已达决策上限'
  }
  const suggestion: Action = problem
    ? 'handoff'
    : !version
      ? 'device'
      : !reference
        ? 'manual'
        : 'deliver'
  return { history, version, reference, status, suggestion, stopped: status !== '调查中' }
}

export function collaboration(mode: number, cost: number, share: boolean, changed: boolean) {
  const parallel = mode === 2 || mode === 3
  const exchanges = mode === 1 ? 1 : mode === 2 ? 2 : 0
  const repeat = exchanges > 0 && !share
  const lookup = 40,
    rules = 120,
    field = 180,
    merge = 50
  const first = lookup + rules
  const second = (repeat ? lookup : 0) + field
  const work = first + second + exchanges * cost + merge
  const total = parallel ? lookup + Math.max(rules, field) + exchanges * cost + merge : work
  const conflict = repeat && changed
  return {
    total,
    work,
    exchanges,
    reads: repeat ? 2 : 1,
    conflict,
    version: conflict ? 'v4' : 'v3',
  }
}
