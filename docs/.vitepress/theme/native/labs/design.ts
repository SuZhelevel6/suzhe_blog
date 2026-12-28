export const policies = [
  { name: '保存私人草稿', loss: 4, approval: false },
  { name: '分派组内任务', loss: 30, approval: false },
  { name: '向外部发通知', loss: 120, approval: true },
]
export function comparePlans(
  errors: number,
  loss: number,
  caught: number,
  allowed: boolean,
  approval: boolean,
) {
  const direct = errors * loss
  const check = 2 * 100
  const residual = direct * (1 - caught / 100)
  const review = check + residual
  const recommendation = !allowed
    ? '停止执行，申请授权'
    : approval
      ? '按制度先复核'
      : Math.abs(direct - review) < 1e-8
        ? '两条路径期望代价相同'
        : review < direct
          ? '优先复核'
          : '可考虑直接执行'
  return { direct, check, residual, review, recommendation }
}

type Stage = [actor: string, event: string, detail: string, state: string, ms: number]
export function requestSteps(mode: number) {
  const stages: Stage[] = [
    ['客户端', '提交任务', '携带任务 M-02 与原文版本 v3，申请生成草稿。', '已接收', 12],
    ['应用服务', '建立任务记录', '生成任务 T7，校验范围并固定输入版本。', '处理中', 8],
  ]
  if (mode === 1) {
    stages.push([
      '数据服务',
      '访问受限',
      '未获得读取授权。终止流程，不把原文发给模型。',
      '已拒绝',
      15,
    ])
    return stages
  }
  stages.push(
    ['数据服务', '读取指定版本', '取回 M-02@v3 的第 1 行，附带可引用行号。', '材料就绪', 15],
    ['模型服务', '收到首段输出', '缓冲区出现“林溪”，记录草稿仍不完整。', '生成中', 210],
  )
  if (mode === 2) {
    stages.push([
      '模型服务',
      '达到输出限制',
      '输出在期限字段前结束。隔离残片，记录停止原因。',
      '需补全',
      58,
    ])
    return stages
  }
  stages.push(
    ['模型服务', '收到结束事件', '获得包含负责人、任务、期限、依据的完整候选。', '待校验', 120],
    [
      '应用服务',
      '核验来源和字段',
      '第 1 行属于 M-02@v3，字段形状符合约定，仍需核对语义。',
      '可保存',
      9,
    ],
    ['存储服务', '提交草稿', '草稿 D9 与版本 v3 已关联，尚未向他人分派任务。', '草稿已保存', 16],
  )
  if (mode === 3)
    stages.push(
      ['客户端', '没有收到回执', '本地只能确认请求已发出，页面显示待核实。', '客户端未知', 500],
      ['应用服务', '查询任务 T7', '按原任务编号回查到草稿 D9，复用已有结果。', '草稿已保存', 25],
    )
  stages.push([
    '客户端',
    '显示可核对的草稿',
    '显示草稿 D9 和依据行号，保留用户修改入口。',
    '草稿已交付',
    12,
  ])
  return stages
}
