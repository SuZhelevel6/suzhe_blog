// Only show entries that are present in the published article index.
export const picks = {
  aether: { route: '/ai/aether-guide', tag: '交互导览' },
  anr: { route: '/android-app/performance/ANR原理与实战', tag: 'Perfetto' },
  flow: { route: '/android-app/components/Flow与StateFlow', tag: 'Kotlin' },
  boot: {
    route: '/android-system/framework/Android系统启动流程',
    title: 'Android 系统启动流程',
    tag: 'Zygote',
  },
  binder: {
    route: '/android-system/framework/进程通信机制Binder',
    title: '进程通信机制 —— Binder',
    tag: 'IPC',
  },
  kernel: {
    route: '/android-system/embedded-guide/02-kernel/01-LINUX_KERNEL_DRIVER_GUIDE',
    tag: 'Linux',
  },
  tree: { route: '/android-system/embedded-guide/02-kernel/02-DEVICE_TREE_GUIDE', tag: 'DTS' },
}

export interface PickEntry {
  route: string
  title?: string
  tag: string
}
