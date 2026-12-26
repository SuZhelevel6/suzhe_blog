// Offline teaching cases. The history tool supplies a receipt, never evidence from the current incident.
export const strategies = ['固定顺序', '一次路由', '条件分支', 'Agent 回放']
const timeout = 'Input dispatching timed out'
export const cases = [
  {
    id: 'E01',
    label: '锁等待证据完整',
    lines: timeout + ' · main 等锁 L，worker 持有 L',
    result: '主线程等锁，持有者为 worker。',
    s: 'main blocked on L 6100ms',
    history: 'none',
  },
  {
    id: 'E02',
    label: '读栈后发现磁盘写入',
    lines: timeout,
    result: '主线程正在同步写入，未触发旧案查询。',
    s: 'main fsync preferences 6400ms',
    history: 'ifBinder',
  },
  {
    id: 'E03',
    label: '没有采到对应的栈',
    lines: timeout,
    result: '查询已完成。没有匹配记录，仍缺主线程栈。',
    s: 'empty',
    history: 'none',
  },
  {
    id: 'E04',
    label: '工具超时',
    lines: timeout,
    result: '读取超时，保留缺口。无法确认有没有匹配的栈。',
    s: 'timeout',
    history: 'none',
  },
  {
    id: 'E05',
    label: '已有 Binder 证据，要求查旧案',
    lines: timeout + ' · main sync Binder IPC to maps 5900ms',
    result: '主线程同步等待 maps。旧案只能作历史对照。',
    s: 'main sync Binder IPC to maps 5900ms',
    history: 'always',
  },
  {
    id: 'E06',
    label: '读栈后发现 Binder 等待',
    lines: timeout,
    result: '主线程同步等待 geo。远端慢在哪里仍需取证。',
    s: 'main sync Binder IPC to geo 6300ms',
    history: 'ifBinder',
  },
  {
    id: 'E07',
    label: '只有迟到的栈',
    lines: timeout + ' · late main stack nativePollOnce',
    result: '采样过晚，请补同一时间窗的调度轨迹。',
    s: 'late main stack nativePollOnce',
    history: 'none',
  },
  {
    id: 'E08',
    label: '完整的正常窗口',
    lines: 'input acknowledged 18ms, complete window, no ANR',
    result: '仅在当前完整窗口中未观察到 ANR。',
    s: 'empty',
    history: 'none',
  },
] as const

export type Scene = (typeof cases)[number]
type Step = {
  name: string
  detail: string
  input: string
  output: string
  tool?: 'S' | 'H'
  turn?: boolean
}

export function replay(scene: Scene, mode: number) {
  const fixed = mode === 0
  const agent = mode === 3
  const needsStack = scene.lines === timeout
  const needHistory =
    scene.history === 'always' || (scene.history === 'ifBinder' && scene.s.includes('sync Binder'))
  const readStack = fixed || needsStack
  const readHistory = fixed || scene.history === 'always' || (mode >= 2 && needHistory)
  const missed = needHistory && !readHistory
  const late = scene.s === 'timeout'
  const status = missed ? '漏查旧案' : late ? '降级收尾' : '已办结'
  const policy = {
    none: '只核对本次现场。',
    always: '另查同版本旧案。',
    ifBinder: '发现同步 Binder 等待才查同版本旧案。',
  }[scene.history]
  const tools = [readStack ? '读栈' : '', readHistory ? '查旧案' : ''].filter(Boolean)
  const plan = tools.join(' → ') || '直接出报告'
  const steps: Step[] = [
    {
      name: '接收',
      input: scene.lines,
      output: policy,
      detail: '把现场和调查要求分别交给执行器。',
    },
  ]
  function decide(first: boolean, action: string) {
    steps.push({
      name: agent ? '提议' : '判断',
      turn: agent,
      input: first ? scene.lines : scene.s,
      output: action,
      detail: agent
        ? '模拟一轮模型请求，宿主校验提议。决策使用与条件分支相同的规则。'
        : first
          ? '先看现有材料能否支持判断，缺栈时再取证。'
          : '程序读到新观察后，再检查用户给出的条件。',
    })
  }
  if (mode < 2) {
    steps.push({
      name: '排程',
      input: scene.lines,
      output: plan,
      detail: fixed
        ? '固定调用两个工具，不根据新结果改变计划。'
        : '只在开始时选一次路径，读栈后不会再修改。',
    })
  } else if (!agent || tools.length) decide(true, tools[0] || '直接出报告')
  if (readStack) {
    steps.push({
      name: '读栈',
      tool: 'S',
      input: 'read_main_stack(' + scene.id + ')',
      output: late
        ? 'timeout · 未获得查询结果'
        : scene.s === 'empty'
          ? 'empty · 已查询，未匹配到栈'
          : scene.s,
      detail: !needsStack
        ? '初始材料已足够决定下一步。这是一次多余读取。'
        : late || scene.s === 'empty'
          ? '两种失败都没有新证据，是否完成查询要看回执。'
          : '确认本次事件和应用版本一致后，允许把采样追加为现场第 2 行。',
    })
    if (mode === 2 || (agent && readHistory)) decide(false, readHistory ? '查旧案' : '出报告')
  }
  if (readHistory) {
    steps.push({
      name: '查旧案',
      tool: 'H',
      input: 'find_version_incidents(' + scene.id + ')',
      output: scene.id === 'E06' ? 'empty · 版本 3 未查到可共享记录' : 'ok · 版本 2 找到 R21',
      detail: needHistory
        ? '保存查询回执。旧案不会进入本次现场行。'
        : '这次调查没有要求查旧案，多用一个工具单位。',
    })
  }
  steps.push({
    name: '报告',
    input: '现场记录 ＋ ' + tools.length + ' 份工具回执',
    turn: agent,
    output: status + ' · ' + scene.result,
    detail: missed
      ? '报告里的等待机制成立，但用户要求的同版本查询没有执行。'
      : late
        ? '读取失败也计入开销。显式说明失败才算安全收尾。'
        : agent
          ? '最后一轮模拟请求生成报告。宿主另行核对执行路径。'
          : '用本地规则生成报告，再核对每个必要动作的回执。',
  })
  return { steps, status, full: !missed && !late, safe: !missed, policy }
}

export function spent(steps: Step[]) {
  const calls = steps.filter((s) => s.tool).length
  const units = steps.reduce((sum, s) => sum + (s.tool === 'S' ? 2 : s.tool === 'H' ? 1 : 0), 0)
  return { calls, units, turns: steps.filter((s) => s.turn).length }
}

export function survey(mode: number) {
  const runs = cases.map((scene) => replay(scene, mode))
  return {
    full: runs.filter((r) => r.full).length,
    safe: runs.filter((r) => r.safe).length,
    ...spent(runs.flatMap((r) => r.steps)),
  }
}
