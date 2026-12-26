// Deterministic teaching models. Time is in simulated milliseconds.
export const boot = [
  {
    name: 'Bootloader',
    ms: 530,
    note: '引导程序准备运行环境，把 Linux 内核加载到内存并交出控制权。',
  },
  { name: 'Linux', ms: 860, note: '内核初始化内存、调度和驱动，启动第一个用户空间进程 init。' },
  { name: 'init', ms: 480, note: 'init 读取启动脚本，准备属性服务，并按配置启动 Zygote。' },
  { name: 'Zygote', ms: 1140, note: '准备运行环境、预加载常用类和资源，随后派生 system_server。' },
  {
    name: '系统服务',
    ms: 1550,
    note: 'system_server 启动包管理、活动管理等服务，为启动桌面做准备。',
  },
  { name: 'Launcher', ms: 640, note: '系统启动默认桌面应用。桌面加载应用列表，绘制第一帧。' },
]

export type ActivityAction = 'open' | 'back' | 'rotate' | 'leave' | 'resume'
export interface Screen {
  name: string
  id: number
}
export function initialActivity() {
  return {
    screens: [{ name: '列表', id: 1 }],
    serial: 1,
    away: false,
    landscape: false,
    events: ['列表 #1 · onCreate', '列表 #1 · onStart', '列表 #1 · onResume'],
  }
}

// In this example B is opaque, neither process is killed, and configuration
// changes recreate the foreground Activity. Only foreground callbacks on
// rotation are shown; stopped instances may be recreated on return.
export function activity(state: ReturnType<typeof initialActivity>, action: ActivityAction) {
  const screens = state.screens.slice()
  const a = screens.at(-1)!
  const events: string[] = []
  let { serial, away, landscape } = state
  const log = (s: Screen, ...names: string[]) => {
    names.forEach((method) => events.push(s.name + ' #' + s.id + ' · on' + method))
  }
  function create(name: string) {
    const screen = { name, id: ++serial }
    screens.push(screen)
    log(screen, 'Create', 'Start', 'Resume')
  }
  if (away && action !== 'resume') return state
  if (action === 'open' && screens.length === 1) {
    log(a, 'Pause')
    create('详情')
    log(a, 'Stop')
  } else if (action === 'back' && screens.length === 2) {
    log(a, 'Pause')
    screens.pop()
    log(screens[0], 'Restart', 'Start', 'Resume')
    log(a, 'Stop', 'Destroy')
  } else if (action === 'rotate' && screens.length === 1) {
    landscape = !landscape
    log(a, 'Pause', 'Stop', 'Destroy')
    screens.pop()
    create(a.name)
  } else if (action === 'leave') {
    log(a, 'Pause', 'Stop')
    away = true
  } else if (action === 'resume' && away) {
    log(a, 'Restart', 'Start', 'Resume')
    away = false
  } else return state
  return { screens, serial, away, landscape, events }
}

export type Kind = 'sync' | 'async' | 'barrier'
export interface Message {
  id: number
  kind: Kind
  due: number
}

// Equal-time messages keep enqueue order. A barrier blocks synchronous work
// behind it only once it becomes the head of this queue.
export function nextMessage(queue: Message[]) {
  return queue[0]?.kind === 'barrier' ? queue.find((m) => m.kind === 'async') : queue[0]
}
export function enqueue(queue: Message[], message: Message) {
  return [...queue, message].sort((a, b) => a.due - b.due || a.id - b.id)
}

export function schedule(wait: number, blocking: boolean, cancel: boolean) {
  // Task A starts at 0. B becomes ready at 20ms. Both use one dispatcher.
  const startB = blocking ? wait + 30 : 20
  const endB = startB + 80
  const cancelled = !blocking && cancel
  const resumeA = blocking ? wait : Math.max(wait, endB)
  const endA = cancelled ? 60 : resumeA + 30
  return { startB, endB, resumeA, endA, cancelled, total: Math.max(endA, endB) }
}

export const hex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase()
export function packet(variant: number) {
  const bytes = new Uint8Array(188).fill(0xff)
  // Fixed samples, not a playable stream. The payload pattern is illustrative.
  if (variant === 2) bytes.set([0x47, 0x01, 0x01, 0x29, 183, 0])
  else if (variant === 1) bytes.set([0x47, 0x01, 0x01, 0x39, 3, 0, 0xff, 0xff])
  else bytes.set([0x47, 0x41, 0x01, 0x18, 0, 0, 1, 0xe0, 0, 0, 0x80, 0, 0])
  if (variant !== 2) for (let i = variant ? 8 : 13; i < 188; i++) bytes[i] = (i * 17 + 3) % 256
  return bytes
}
export function fields(bytes: Uint8Array) {
  const afc = (bytes[3] >> 4) & 3
  return {
    pid: ((bytes[1] & 0x1f) << 8) | bytes[2],
    pusi: (bytes[1] >> 6) & 1,
    afc,
    counter: bytes[3] & 15,
    payload: afc & 1 ? 4 + (afc & 2 ? 1 + bytes[4] : 0) : 188,
  }
}
