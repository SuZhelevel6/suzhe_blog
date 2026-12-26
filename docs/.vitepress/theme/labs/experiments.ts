import { defineAsyncComponent, type Component } from 'vue'
import { aiNative } from '../collection/readingOrder'
import { pageLink } from '../home/articles'
import { picks } from '../home/picks'

export interface Experiment {
  id: string
  title: string
  question: string
  topic: string
  badge: number
  article: string
  component: Component
}
function lab(
  topic: string,
  id: string,
  title: string,
  question: string,
  badge: number,
  route: string,
  load: () => Promise<{ default: Component }>,
  anchor = 'lab',
): Experiment {
  return {
    id,
    topic,
    title,
    question,
    badge,
    component: defineAsyncComponent(load),
    article: pageLink(route) + '#' + anchor,
  }
}
const ai = 'AI Native'
const android = 'Android'
const dev = '项目实践'
const fundamentals = 'AI 原理'

export const nativeExperiments = [
  lab(
    ai,
    'sampling',
    '模型采样',
    '调低温度，答案就一定对吗？',
    0,
    aiNative.items[0][0],
    () => import('./SamplingLab.vue'),
  ),
  lab(
    ai,
    'retrieval',
    'RAG 检索',
    '多给一个字节，哪条规程消失了？',
    1,
    aiNative.items[1][0],
    () => import('./RetrievalLab.vue'),
  ),
  lab(
    ai,
    'agent',
    'Agent 选路',
    '同一份任务，谁来决定下一步？',
    2,
    aiNative.items[2][0],
    () => import('./AgentLab.vue'),
  ),
  lab(
    ai,
    'recovery',
    '断线恢复',
    '工单已提交，还能安全重试吗？',
    3,
    aiNative.items[3][0],
    () => import('./RecoveryLab.vue'),
  ),
  lab(
    ai,
    'phone',
    '手机诊断',
    '怎样撤回一条已经发出的证据？',
    4,
    aiNative.items[4][0],
    () => import('./PhoneLab.vue'),
  ),
  lab(
    ai,
    'evaluation',
    '上线评测',
    '哪一版助手值得推向更多用户？',
    5,
    aiNative.items[5][0],
    () => import('./EvaluationLab.vue'),
  ),
]
export const experiments = [
  lab(
    android,
    'binder',
    'Binder 传输',
    '一次跨进程请求，数据到底拷贝几次？',
    6,
    picks.binder.route,
    () => import('./systems/BinderLab.vue'),
  ),
  lab(
    android,
    'activity',
    'Activity 生命周期',
    '按返回键与旋转屏幕，回调有什么不同？',
    7,
    '/android-app/components/Activity',
    () => import('./systems/ActivityLab.vue'),
  ),
  lab(
    android,
    'queue',
    'Handler 队列',
    '插入同步屏障后，哪条消息会先执行？',
    8,
    '/android-system/framework/线程通信机制Handler',
    () => import('./systems/QueueLab.vue'),
  ),
  lab(
    android,
    'boot',
    '系统启动',
    '把 Zygote 加快一点，桌面能早多久出现？',
    9,
    picks.boot.route,
    () => import('./systems/BootLab.vue'),
  ),
  lab(
    android,
    'coroutine',
    'Kotlin 协程',
    '协程挂起后，线程能去做什么？',
    10,
    '/tech-notes/programming/kotlin/kotlin协程',
    () => import('./systems/CoroutineLab.vue'),
  ),
  lab(
    android,
    'anr',
    'ANR 等待链',
    '拖动点击时刻，主线程要等多久？',
    11,
    picks.anr.route,
    () => import('../reader/AnrTimeline.vue'),
  ),
  ...nativeExperiments,
  lab(
    dev,
    'packet',
    'TS 包解析',
    '这 188 个字节里，哪些属于载荷？',
    12,
    '/tech-notes/projects/TS码流解析工具',
    () => import('./systems/PacketLab.vue'),
  ),
  lab(
    dev,
    'flow',
    'StateFlow 订阅',
    '离开页面几秒，上游才会重启？',
    10,
    picks.flow.route,
    () => import('../../../android-app/components/Flow与StateFlow.assets/SubscriptionTimeline.vue'),
    '离开-2-秒和-8-秒有什么区别',
  ),
  lab(
    dev,
    'handoff',
    'Aether 交接',
    '查不到旧案和没有查过，有什么区别？',
    6,
    '/ai/aether',
    () => import('./HandoffLab.vue'),
  ),
  lab(
    fundamentals,
    'attention',
    '注意力',
    '相距很远的两行日志怎样发生联系？',
    2,
    aiNative.items[0][0],
    () => import('./AttentionLab.vue'),
    '注意力怎样把相隔很远的两行联系起来',
  ),
  lab(
    fundamentals,
    'fusion',
    '排名融合',
    '两种检索各有结果，怎样合成一份？',
    0,
    aiNative.items[1][0],
    () => import('./RankFusion.vue'),
    '两份排行榜怎样合成一份',
  ),
  lab(
    fundamentals,
    'receipt',
    '工具回执',
    '回执带错了编号，还能交给模型吗？',
    8,
    aiNative.items[2][0],
    () => import('./ToolExchange.vue'),
    '把请求和回执配对',
  ),
  lab(
    fundamentals,
    'cursor',
    '恢复游标',
    '已经收到第九条消息，就能跳过前八条吗？',
    3,
    aiNative.items[4][0],
    () => import('./CursorLab.vue'),
    '已经听说过-9-可以从-9-继续吗',
  ),
  lab(
    fundamentals,
    'wilson',
    '小样本评估',
    '测试全部通过，风险还剩多少？',
    5,
    aiNative.items[5][0],
    () => import('./WilsonLab.vue'),
    '小样本全对-离放心交付还有多远',
  ),
]
