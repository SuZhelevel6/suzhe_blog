export interface Action {
  owner: string
  task: string
  due: string
  line: number
}

interface Meeting {
  id: string
  label: string
  lines: string[]
  title: string
  expected: Action
  // 人工构造的输出，独立于验收答案。模板命中时不需要模型提取。
  replay?: Action
}

export const meetings: Meeting[] = [
  {
    id: 'M-01',
    label: '固定模板',
    lines: ['负责人=林溪 | 任务=提交测试报告 | 期限=周五'],
    title: '测试报告提交安排',
    expected: { owner: '林溪', task: '提交测试报告', due: '周五', line: 1 },
  },
  {
    id: 'M-02',
    label: '自然表达',
    lines: ['林溪说：“测试报告我来交，最迟周五。”'],
    title: '林溪确认周五前提交测试报告',
    expected: { owner: '林溪', task: '提交测试报告', due: '周五', line: 1 },
    replay: { owner: '林溪', task: '提交测试报告', due: '周五', line: 1 },
  },
  {
    id: 'M-03',
    label: '临时改派',
    lines: ['林溪原定周五提交测试报告。', '会议决定改由周宁提交测试报告，期限另定。'],
    title: '测试报告改由周宁提交',
    expected: { owner: '周宁', task: '提交测试报告', due: '待确认', line: 2 },
    replay: { owner: '周宁', task: '提交测试报告', due: '周五', line: 2 },
  },
]

export function runMeeting(record: Meeting, enabled: boolean) {
  // 归档始终使用原始记录。摘要或标题只影响展示。
  const original = record.lines.join('\n')
  const archive = new Map([[record.id, original]])
  const restored = archive.get(record.id)
  const match = /^负责人=(.+?) \| 任务=(.+?) \| 期限=(.+)$/.exec(original)
  const action = match
    ? { owner: match[1], task: match[2], due: match[3], line: 1 }
    : enabled
      ? record.replay
      : undefined
  return {
    title: enabled ? record.title : record.id,
    restored,
    archived: restored === original,
    source: match ? '模板解析' : enabled ? '模型回放' : '模板未匹配',
    action,
    passed: matches(action, record.expected),
  }
}

// 只对这三份手工标注的教学样本做精确比对，不对任意文本作语义判断。
export function matches(actual: Action | undefined, expected: Action) {
  return (
    actual !== undefined &&
    actual.owner === expected.owner &&
    actual.task === expected.task &&
    actual.due === expected.due &&
    actual.line === expected.line
  )
}
