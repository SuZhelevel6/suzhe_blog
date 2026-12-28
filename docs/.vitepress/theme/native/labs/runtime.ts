export interface ReviewState {
  revision: number
  supported: boolean
  base?: number
  conflict: boolean
  notice: string
}
export const initialReview = (): ReviewState => ({
  revision: 7,
  supported: true,
  conflict: false,
  notice: '报告 v7 引用了 E2。',
})
export type Edit = 'remove' | 'undo' | 'old' | 'update' | 'send' | 'rebase'
export function review(s: ReviewState, event: Edit): ReviewState {
  switch (event) {
    case 'remove':
      return { ...s, base: s.revision, conflict: false, notice: '撤回操作 C1 已暂存，等待提交。' }
    case 'undo':
      return {
        ...s,
        base: undefined,
        conflict: false,
        notice: '已放弃本机变更，重新显示服务端快照。',
      }
    case 'old':
      return { ...s, notice: '忽略旧报告 v6，当前版本更高。' }
    case 'update':
      return s.revision >= 8
        ? { ...s, notice: '该快照没有更新。' }
        : {
            ...s,
            revision: 8,
            notice:
              s.base !== undefined
                ? 'v8 只更新了背景资料，没有确认 C1。'
                : '已收到 v8，证据关系不变。',
          }
    case 'send':
      if (s.base === undefined) return s
      if (s.revision !== s.base)
        return { ...s, conflict: true, notice: '基准版本冲突。核对新版的 E2，再决定是否继续撤回。' }
      return {
        revision: s.revision + 1,
        supported: false,
        conflict: false,
        notice: '已收到 C1 的确认回执，服务端已解除关联。',
      }
    case 'rebase':
      return s.conflict
        ? {
            ...s,
            conflict: false,
            base: s.revision,
            notice: '已核对 E2，改用新版作为基准。请再次提交。',
          }
        : s
  }
}

export const identities = [
  { name: '青禾成员', org: 'T1', project: '青禾', role: 'member' },
  { name: '青禾负责人', org: 'T1', project: '青禾', role: 'lead' },
  { name: '白露成员', org: 'T1', project: '白露', role: 'member' },
  { name: '另一组织的青禾负责人', org: 'T2', project: '青禾', role: 'lead' },
]
export const materials = [
  { id: 'K1', org: 'T1', project: '青禾', restricted: false, content: '青禾周会记录按月归档。' },
  {
    id: 'K2',
    org: 'T1',
    project: '青禾',
    restricted: true,
    content: '青禾项目的内部复核由两名负责人确认。',
  },
  { id: 'K3', org: 'T1', project: '白露', restricted: false, content: '白露项目每两周汇总一次。' },
  {
    id: 'K4',
    org: 'T2',
    project: '青禾',
    restricted: false,
    content: '第二组织的青禾资料按季度汇总。',
  },
]
export function filterScope(person: number, revoked: boolean, share: boolean) {
  const who = identities[person]
  return materials.filter(
    (doc) =>
      !revoked &&
      doc.org === who.org &&
      doc.project === who.project &&
      (!doc.restricted || who.role === 'lead') &&
      (!share || (who.role === 'lead' && !doc.restricted)),
  )
}

type DeliveryEvent = 'lookup' | 'same' | 'new' | 'arrive' | 'cancel'
export function deliver(scenario: number, unique: boolean, events: DeliveryEvent[]) {
  const tickets: { id: string; key: string }[] = []
  const log: string[] = []
  let delayed = scenario === 2
  let cancelled = false
  let status = '结果未知'
  let serial = 1
  function create(key: string) {
    const old = tickets.find((x) => x.key === key)
    if (unique && old) return '复用 ' + old.id
    const id = 'R' + (tickets.length + 1)
    tickets.push({ id, key })
    return '创建 ' + id
  }
  if (scenario === 1) create('K1')
  log.push('发送 K1，客户端未收到回执。')
  for (const event of events) {
    if (event === 'lookup') {
      const found = tickets.filter((x) => x.key === 'K1')
      status = !found.length ? '结果未知' : found.length === 1 ? '原键已查到' : '原键存在多条记录'
      log.push(
        found.length
          ? '按 K1 查到 ' + found.map((x) => x.id).join('、')
          : '暂未查到 K1，不能证明旧请求已终止。',
      )
    } else if (event === 'arrive') {
      if (delayed) {
        delayed = false
        log.push('早先的 K1 到达目标端，' + create('K1') + '。客户端仍需核实。')
      }
    } else if (event === 'cancel') {
      cancelled = true
      log.push('已停止新的发送。既有请求仍需核实。')
    } else if (!cancelled) {
      const key = event === 'same' ? 'K1' : 'K' + ++serial
      const result = create(key)
      status = event === 'same' ? '已收到 K1 回执' : '仅确认新键，原键需另查'
      log.push(key + ' 回执，' + result + '。')
    }
  }
  return { tickets, log, delayed, cancelled, status }
}

export function capacity(
  bits: number,
  kvHeads: number,
  input: number,
  concurrency: number,
  limit: number,
) {
  const outputReserve = 1024
  const runtime = 3
  const weights = (7e9 * bits) / 8 / 2 ** 30
  const kvPerPosition = 2 * 32 * kvHeads * 128 * 2
  const perRequest = (kvPerPosition * (input + outputReserve)) / 2 ** 30
  const cache = concurrency * perRequest
  const total = runtime + weights + cache
  const fits = Math.max(0, Math.floor((limit - runtime - weights) / perRequest))
  return { outputReserve, runtime, weights, kvPerPosition, perRequest, cache, total, fits }
}
