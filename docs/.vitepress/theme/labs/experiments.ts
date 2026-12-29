import { defineAsyncComponent, type Component } from 'vue'
import { anrCases } from '../collection/readingOrder'
import { chapters } from '../native/course'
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

// 以教材章号关联目录，弹窗与正文使用相同实验。只在打开时加载实验组件。
function chapterLab(
  number: number,
  title: string,
  badge: number,
  load: () => Promise<{ default: Component }>,
) {
  const chapter = chapters.find((c) => c.id === number)!
  const id = number === 1 ? 'model-dependency' : 'native-' + String(number).padStart(2, '0')
  return lab(ai, id, title, chapter.experiment, badge, chapter.route, load)
}

const bookExperiments = [
  chapterLab(1, '模型移除', 19, () => import('../native/DependencyLab.vue')),
  chapterLab(2, '复核成本', 5, () => import('../native/labs/DelegationLab.vue')),
  chapterLab(3, '请求追踪', 6, () => import('../native/labs/RequestLab.vue')),
  chapterLab(4, '因果掩码', 2, () => import('../native/labs/MaskLab.vue')),
  chapterLab(5, '梯度下降', 5, () => import('../native/labs/LossLab.vue')),
  chapterLab(6, '温度与采样', 0, () => import('../native/labs/DecoderLab.vue')),
  chapterLab(7, '表格采样', 17, () => import('../native/labs/ResolutionLab.vue')),
  chapterLab(8, 'JSON 校验', 19, () => import('../native/labs/SchemaLab.vue')),
  chapterLab(9, '上下文预算', 12, () => import('../native/labs/BudgetLab.vue')),
  chapterLab(10, '会话记忆', 7, () => import('../native/labs/MemoryLab.vue')),
  chapterLab(11, '检索与融合', 1, () => import('../native/labs/EvidenceLab.vue')),
  chapterLab(12, '工具回执', 6, () => import('../native/labs/CallingLab.vue')),
  chapterLab(13, '并行调度', 9, () => import('../native/labs/ScheduleLab.vue')),
  chapterLab(14, '决策循环', 2, () => import('../native/labs/DecisionLab.vue')),
  chapterLab(15, '任务交接', 6, () => import('../native/labs/TeamLab.vue')),
  chapterLab(16, '离线撤回', 4, () => import('../native/labs/RevisionLab.vue')),
  chapterLab(17, '访问隔离', 1, () => import('../native/labs/ScopeLab.vue')),
  chapterLab(18, '工单对账', 3, () => import('../native/labs/DeliveryLab.vue')),
  chapterLab(19, '显存预算', 0, () => import('../native/labs/CapacityLab.vue')),
  chapterLab(20, '配对评测', 19, () => import('../native/labs/PairedLab.vue')),
  chapterLab(21, '灰度发布', 5, () => import('../native/labs/GateLab.vue')),
  chapterLab(22, '综合项目', 9, () => import('../native/labs/CapstoneLab.vue')),
]

// 专栏入口每编各选一项。完整列表按全书顺序展示。
export const nativeExperiments = [1, 4, 11, 14, 18, 22].map((number) => bookExperiments[number - 1])

const caseExperiments = [
  lab(
    'ANR 案例',
    'sampling',
    '模型采样',
    '调低温度，答案就一定对吗？',
    0,
    anrCases.items[0][0],
    () => import('./SamplingLab.vue'),
  ),
  lab(
    'ANR 案例',
    'retrieval',
    'RAG 检索',
    '多给一个字节，哪条规程消失了？',
    1,
    anrCases.items[1][0],
    () => import('./RetrievalLab.vue'),
  ),
  lab(
    'ANR 案例',
    'agent',
    'Agent 选路',
    '同一份任务，谁来决定下一步？',
    2,
    anrCases.items[2][0],
    () => import('./AgentLab.vue'),
  ),
  lab(
    'ANR 案例',
    'recovery',
    '断线恢复',
    '工单已提交，还能安全重试吗？',
    3,
    anrCases.items[3][0],
    () => import('./RecoveryLab.vue'),
  ),
  lab(
    'ANR 案例',
    'phone',
    '手机诊断',
    '怎样撤回一条已经发出的证据？',
    4,
    anrCases.items[4][0],
    () => import('./PhoneLab.vue'),
  ),
  lab(
    'ANR 案例',
    'evaluation',
    '上线评测',
    '哪一版助手值得推向更多用户？',
    5,
    anrCases.items[5][0],
    () => import('./EvaluationLab.vue'),
  ),
]
export const motionTopic = 'AI 视频创作'
export const motionExperiments = [
  lab(
    motionTopic,
    'motion-timeline',
    '时间轴',
    '把落爪调晚几帧，还踩得准吗？',
    13,
    '/ai/video/02-score',
    () => import('./motion/TimelineLab.vue'),
    'timeline',
  ),
  lab(
    motionTopic,
    'motion-layers',
    '三维拆层',
    '站到摄像机外，它能拍到哪里？',
    14,
    '/ai/video/03-render',
    () => import('./motion/LayersLab.vue'),
    'layers',
  ),
  lab(
    motionTopic,
    'motion-easing',
    '缓动曲线',
    '同样两秒，哪颗珠子会冲过终点？',
    15,
    '/ai/video/04-motion',
    () => import('./motion/EasingLab.vue'),
    'easing',
  ),
  lab(
    motionTopic,
    'motion-camera',
    '镜头构图',
    '往前走和缩小视场角，看起来一样吗？',
    16,
    '/ai/video/05-camera',
    () => import('./motion/CameraLab.vue'),
    'camera',
  ),
  lab(
    motionTopic,
    'motion-compare',
    '逐帧对比',
    '同一只发条鼠，哪一版更容易看清？',
    17,
    '/ai/video/06-review',
    () => import('./motion/CompareLab.vue'),
    'compare',
  ),
  lab(
    motionTopic,
    'motion-studio',
    '动态片尾',
    '怎样给自己的片尾留出阅读时间？',
    18,
    '/ai/video/07-studio',
    () => import('./motion/StudioLab.vue'),
    'studio',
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
  ...bookExperiments,
  ...caseExperiments,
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
    'dev-lessons',
    'Android Dev Lessons',
    '比较两个项目中收起面板和停止播放的处理逻辑',
    8,
    '/ai/android-dev-lessons',
    () => import('./LessonLab.vue'),
    'scope',
  ),
  lab(
    dev,
    'borrow-map',
    '借阅行为地图',
    '模拟借阅超时，核对查询和重新提交的条件',
    10,
    '/ai/repo-behavior-map',
    () => import('./BorrowLab.vue'),
  ),
  lab(
    dev,
    'handoff',
    'Aether 交接',
    '对比查询回执与进展备注对 ANR 排查进度的影响',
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
    anrCases.items[0][0],
    () => import('./AttentionLab.vue'),
    '注意力怎样把相隔很远的两行联系起来',
  ),
  lab(
    fundamentals,
    'fusion',
    '排名融合',
    '两种检索各有结果，怎样合成一份？',
    0,
    anrCases.items[1][0],
    () => import('./RankFusion.vue'),
    '两份排行榜怎样合成一份',
  ),
  lab(
    fundamentals,
    'receipt',
    '工具回执',
    '回执带错了编号，还能交给模型吗？',
    8,
    anrCases.items[2][0],
    () => import('./ToolExchange.vue'),
    '把请求和回执配对',
  ),
  lab(
    fundamentals,
    'cursor',
    '恢复游标',
    '已经收到第九条消息，就能跳过前八条吗？',
    3,
    anrCases.items[4][0],
    () => import('./CursorLab.vue'),
    '已经听说过-9-可以从-9-继续吗',
  ),
  lab(
    fundamentals,
    'wilson',
    '小样本评估',
    '测试全部通过，风险还剩多少？',
    5,
    anrCases.items[5][0],
    () => import('./WilsonLab.vue'),
    '小样本全对-离放心交付还有多远',
  ),
  ...motionExperiments,
]
