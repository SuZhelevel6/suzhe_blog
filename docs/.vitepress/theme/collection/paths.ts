import { aiNative, readingOrder } from './readingOrder'

const embedded = '/android-system/embedded-guide/'
const framework = '/android-system/framework/'
const app = '/android-app/components/'
const offline = readingOrder['android-app'].find((group) => group.title === '离线阅读清单实战')!

// Short labels explain what the reader can do next. A path may cross topics.
export const learningPaths: { title: string; steps: [string, string, string?][] }[] = [
  {
    title: '从上电到桌面',
    steps: [
      [framework + 'Android系统启动流程', '认识启动阶段'],
      [embedded + '03-android-system/ANDROID_BOOT_PROCESS', '对照 Android 14 日志'],
      [embedded + '03-android-system/PRELOAD_CLASS_OPTIMIZATION', '分析 Zygote 预加载'],
      [embedded + '05-advanced/01-DEBUGGING_OPTIMIZATION_GUIDE', '测量启动时间', '_9-启动性能优化'],
    ],
  },
  {
    title: '页面的一生',
    steps: [
      [app + 'Activity', '切换页面与旋转屏幕'],
      [app + 'Lifecycle', '观察生命周期'],
      [app + 'ViewModel', '保留界面状态'],
      [app + 'Flow与StateFlow', '恢复数据订阅'],
    ],
  },
  {
    title: '消息怎样到达另一个进程',
    steps: [
      [framework + 'Android进程和线程', '区分线程与进程'],
      [framework + '线程通信机制Handler', '在线程间发送消息'],
      [framework + '进程间通信(一)', '比较进程间通信方式'],
      [framework + '进程通信机制Binder', '观察 Binder 的数据拷贝'],
      [framework + '进程间通信(二)', '调用远端服务'],
    ],
  },
  { title: offline.title, steps: offline.items.map(([path, name]) => [path, name]) },
  {
    title: '把 ANR 交给诊断助手',
    steps: [
      ['/android-app/performance/ANR原理与实战', '手动定位等待关系'],
      ...aiNative.items.map(([path, name]): [string, string] => [path, name]),
      ['/ai/aether', '交接排查进度'],
    ],
  },
  {
    title: '跟着一条红尾巴学动画',
    steps: [
      ['/ai/vibe-motion', '看完 16 秒短片'],
      ['/ai/video/01-first-cut', '生成自己的第一个 MP4', 'first-run'],
      ['/ai/video/02-score', '把落爪挪晚几帧', 'timeline'],
      ['/ai/video/04-motion', '给身体留一点惯性', 'easing'],
      ['/ai/video/06-review', '对照三个版本验片', 'compare'],
      ['/ai/video/07-studio', '做一张自己的动态片尾', 'studio'],
    ],
  },
  {
    title: '电视上的节目从哪里来',
    steps: [
      ['/android-system/customization/DVBTuner驱动运作机制分析', '认识调谐器'],
      ['/tech-notes/projects/TS码流解析工具', '拆解传输包'],
      [embedded + '06-applications/DVB_APP_DEVELOPMENT_GUIDE', '搜台与播放'],
      ['/tech-notes/projects/ComposeTV', '搭建电视端界面'],
    ],
  },
  {
    title: '动手做一个嵌入式项目',
    steps: [
      [embedded + 'EMBEDDED_ANDROID_LEARNING_GUIDE', '准备环境'],
      [embedded + '02-kernel/02-DEVICE_TREE_GUIDE', '描述板载设备'],
      [embedded + '02-kernel/01-LINUX_KERNEL_DRIVER_GUIDE', '理解驱动匹配'],
      [embedded + '05-advanced/02-PRACTICAL_PROJECTS_GUIDE', '挑选一项练习'],
    ],
  },
]
