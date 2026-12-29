// 分组中的手工索引仅指定阅读顺序、短标题和导语。未列出的文章由目录和文章元数据归类。
interface Topic {
  title: string
  folders?: string[]
  items: [route: string, label: string, summary: string][]
}

export const aiNative: Topic = {
  title: 'AI Native 实战',
  items: [
    [
      '/ai/native/guide',
      '全书知识图谱与章节目录',
      '从 AI 原生应用设计、模型原理到智能体、评测与部署',
    ],
  ],
}

export const anrCases: Topic = {
  title: 'ANR 诊断助手案例集',
  folders: ['/ai/native/'],
  items: [
    ['/ai/native/01-model', '大模型与第一张诊断卡', '从一条慢 SQL 认识词元、注意力、采样和证据'],
    ['/ai/native/02-retrieval', 'RAG 与上下文工程', '多给一个字节，正确规程为什么反而消失了？'],
    ['/ai/native/03-agent', '从函数调用到 Agent', '同一道取证任务，四种架构会走哪条路？'],
    [
      '/ai/native/04-reliability',
      '让 Agent 从中断处恢复',
      '工单提交后丢了回执，怎样避免重复建单？',
    ],
    [
      '/ai/native/05-android',
      'Android 上的 AI 原生交互',
      '断网后撤回一条证据，让旧报告无法覆盖纠正',
    ],
    ['/ai/native/06-evaluation', '评测、灰度与回滚', '逐案核对办结、代价和风险，决定哪一版能上线'],
  ],
}

export const readingOrder: Record<string, Topic[]> = {
  'android-app': [
    {
      title: '入门基础',
      folders: ['/android-app/basics/'],
      items: [
        [
          '/android-app/basics/嵌入式安卓学习入门',
          '嵌入式 Android 学习入门',
          '嵌入式 Android 开发环境搭建与入门指南',
        ],
        ['/android-app/basics/adb-command', 'ADB 命令手册', 'Android 调试桥常用命令速查'],
        ['/android-app/basics/style-guide', '编程规范', 'Android 项目代码规范与最佳实践'],
        [
          '/android-app/basics/第一行代码Android笔记',
          '《第一行代码》笔记',
          '经典入门书籍的学习笔记整理',
        ],
      ],
    },
    {
      title: '四大组件',
      folders: ['/android-app/components/'],
      items: [
        ['/android-app/components/Activity', 'Activity', '应用界面的基本单元，管理用户交互'],
        ['/android-app/components/Service', 'Service', '后台任务处理，无界面长时间运行'],
        ['/android-app/components/Broadcast', 'Broadcast', '系统和应用间的消息传递机制'],
        ['/android-app/components/ContentProvider', 'ContentProvider', '跨应用数据共享的标准接口'],
        ['/android-app/components/Fragment', 'Fragment', '可复用的 UI 模块，灵活组合界面'],
        ['/android-app/components/Intent', 'Intent', '组件间通信的信使，启动与数据传递'],
        ['/android-app/components/Bundle', 'Bundle', '键值对数据容器，用于组件间传参'],
        ['/android-app/components/Context', 'Context', '应用环境上下文，访问资源和服务'],
      ],
    },
    {
      title: 'Jetpack 架构组件',
      items: [
        ['/android-app/components/Lifecycle', 'Lifecycle', '感知组件生命周期，避免内存泄漏'],
        ['/android-app/components/ViewModel', 'ViewModel', '管理界面数据，配置变更时保持状态'],
        ['/android-app/components/LiveData', 'LiveData', '可观察的数据持有者，生命周期感知'],
        [
          '/android-app/components/DataBinding',
          'DataBinding',
          '声明式绑定 UI 与数据，减少模板代码',
        ],
        ['/android-app/components/RecyclerView', 'RecyclerView', '高性能列表展示，支持复杂布局'],
        ['/android-app/components/ViewPager', 'ViewPager', '页面滑动切换，实现引导页和 Tab 页'],
      ],
    },
    {
      title: '离线阅读清单实战',
      items: [
        [
          '/android-app/components/Flow与StateFlow',
          'Flow 与 StateFlow',
          '切回页面时，分清界面重新收集和上游重复加载',
        ],
        [
          '/android-app/basics/Android数据存储',
          'Android 数据存储选型',
          '把阅读偏好、收藏记录和离线正文放到合适的位置',
        ],
        [
          '/android-app/components/DataStore',
          'DataStore 偏好迁移',
          '保留旧字号和筛选设置，验证重复打开后的结果',
        ],
        [
          '/android-app/components/Room',
          'Room 数据库迁移',
          '给收藏表增加已读标记，用旧库测试升级路径',
        ],
        [
          '/android-app/performance/ANR原理与实战',
          'ANR 排查实战',
          '对照线程栈与 Perfetto 时间线，找到拖住点击的那把锁',
        ],
      ],
    },
  ],
  'android-system': [
    {
      title: '嵌入式 Android 开发指南',
      folders: ['/android-system/embedded-guide/'],
      items: [
        [
          '/android-system/embedded-guide/EMBEDDED_ANDROID_LEARNING_GUIDE',
          '入门指南',
          '零基础入门，架构概览',
        ],
        [
          '/android-system/embedded-guide/00-quick-reference/01-COMMAND_CHEATSHEET',
          '命令速查',
          'ADB/Shell 调试命令',
        ],
        [
          '/android-system/embedded-guide/00-quick-reference/02-PATH_REFERENCE',
          '路径速查',
          '常用文件路径',
        ],
        [
          '/android-system/embedded-guide/00-quick-reference/03-TROUBLESHOOTING_FAQ',
          '常见问题',
          'FAQ 与解决方案',
        ],
      ],
    },
    {
      title: '系统原理',
      folders: ['/android-system/framework/'],
      items: [
        [
          '/android-system/framework/Android系统启动流程',
          'Android 系统启动流程',
          '从 Bootloader 到 Launcher 的完整启动过程',
        ],
        ['/android-system/framework/源码与编译', '源码与编译', 'AOSP 源码下载与编译环境搭建'],
        [
          '/android-system/framework/编译系统',
          '编译系统',
          'Android.mk、Android.bp 与 Soong 构建系统',
        ],
        [
          '/android-system/framework/进程间通信(一)',
          '进程间通信（一）',
          'Linux IPC 机制与 Android 进程通信概述',
        ],
        [
          '/android-system/framework/进程间通信(二)',
          '进程间通信（二）',
          'AIDL、Messenger 与跨进程通信实战',
        ],
        [
          '/android-system/framework/进程通信机制Binder',
          'Binder 机制',
          'Binder 驱动原理与跨进程调用流程',
        ],
        [
          '/android-system/framework/Android进程和线程',
          'Android 进程和线程',
          '进程优先级、线程模型与进程间关系',
        ],
        [
          '/android-system/framework/线程通信机制Handler',
          'Handler 消息机制',
          'Looper、MessageQueue 与消息循环原理',
        ],
        [
          '/android-system/framework/线程通信机制AsyncTask',
          'AsyncTask (已过时)',
          'AsyncTask 原理分析与替代方案',
        ],
        [
          '/android-system/framework/Android权限机制',
          'Android 权限机制',
          '权限模型、运行时权限与 SELinux',
        ],
        [
          '/android-system/framework/OTA升级机制',
          'OTA 升级机制',
          '系统升级流程、A/B 分区与增量更新',
        ],
      ],
    },
    {
      title: 'Amlogic 方案',
      items: [
        [
          '/android-system/customization/Amlogics905x方案合集',
          'S905x 方案合集',
          'S905x 系列芯片开发要点与常见问题',
        ],
        [
          '/android-system/customization/Amlogic产品名称定义',
          '产品名称定义',
          'Amlogic 产品型号命名规则与配置',
        ],
        [
          '/android-system/customization/Amlogic方案红外遥控器配置',
          '红外遥控器配置',
          '红外遥控器按键映射与配置方法',
        ],
      ],
    },
    {
      title: '驱动开发',
      items: [
        [
          '/android-system/customization/DVBTuner驱动运作机制分析',
          'DVB Tuner 驱动分析',
          'DVB Tuner 驱动架构与工作原理',
        ],
        [
          '/android-system/customization/CXD2878Tuner多型号动态兼容实现方案',
          'CXD2878 多型号兼容',
          '多型号 Tuner 动态识别与兼容方案',
        ],
        [
          '/android-system/customization/Shell命令执行框架实现',
          'Shell 命令执行框架',
          '系统级 Shell 命令执行框架设计',
        ],
      ],
    },
    {
      title: '功能修改',
      folders: ['/android-system/customization/'],
      items: [
        [
          '/android-system/customization/sleep-screensaver',
          '休眠和屏保',
          '系统休眠策略与屏保功能定制',
        ],
        [
          '/android-system/customization/WIFI随机MAC地址',
          'Wi-Fi 随机 MAC 地址',
          'MAC 地址随机化配置与禁用',
        ],
        ['/android-system/customization/安卓的签名和权限', '签名和权限', '系统签名机制与权限配置'],
        ['/android-system/customization/AOSPapk签名', 'APK 签名', 'APK 签名工具与签名流程'],
        [
          '/android-system/customization/AOSPSettings展示所有应用',
          'Settings 展示所有应用',
          '修改应用列表显示逻辑',
        ],
        [
          '/android-system/customization/Settings添加屏幕旋转按钮',
          '屏幕旋转按钮',
          '在 Settings 中添加旋转控制',
        ],
        [
          '/android-system/customization/分辨率与density',
          '分辨率与 density',
          '屏幕分辨率与像素密度配置',
        ],
        [
          '/android-system/customization/修改默认音量和最大音量',
          '修改默认音量',
          '系统音量默认值与最大值修改',
        ],
        [
          '/android-system/customization/开机启动日志捕捉服务',
          '开机启动日志服务',
          '开机自动启动日志捕捉服务',
        ],
        [
          '/android-system/customization/去除升级时间戳校验',
          '去除升级时间戳校验',
          'OTA 升级时间戳校验禁用',
        ],
        [
          '/android-system/customization/Provision解决Home键失效',
          'Provision 解决 HOME 键失效',
          '首次开机 HOME 键失效修复',
        ],
        [
          '/android-system/customization/udc-core报错',
          'udc-core 报错修复',
          'USB Device Controller 报错解决',
        ],
        [
          '/android-system/customization/jdwp报错',
          'JDWP 报错修复',
          'Java Debug Wire Protocol 报错处理',
        ],
      ],
    },
    {
      title: '启动与内核',
      folders: [
        '/android-system/embedded-guide/01-bootloader/',
        '/android-system/embedded-guide/02-kernel/',
      ],
      items: [
        [
          '/android-system/embedded-guide/01-bootloader/BOOTLOADER_UBOOT_GUIDE',
          '',
          '启动阶段、代码结构与关键配置',
        ],
        [
          '/android-system/embedded-guide/02-kernel/01-LINUX_KERNEL_DRIVER_GUIDE',
          '',
          '内核模块、字符设备与平台驱动',
        ],
        [
          '/android-system/embedded-guide/02-kernel/02-DEVICE_TREE_GUIDE',
          '',
          '设备树语法与常用属性',
        ],
      ],
    },
    {
      title: '系统构建与定制',
      folders: ['/android-system/embedded-guide/03-android-system/'],
      items: [
        [
          '/android-system/embedded-guide/03-android-system/01-ANDROID_BUILD_SYSTEM_GUIDE',
          '',
          '项目编译入口与 build.cfg 配置',
        ],
        [
          '/android-system/embedded-guide/03-android-system/02-ANDROID_INIT_SYSTEM_GUIDE',
          '',
          'Init 进程与 init.rc 语法',
        ],
        [
          '/android-system/embedded-guide/03-android-system/03-HAL_DEVELOPMENT_GUIDE',
          '',
          'HAL 架构与 HIDL 接口',
        ],
        [
          '/android-system/embedded-guide/03-android-system/04-ANDROID_FRAMEWORK_GUIDE',
          '',
          'Binder 通信和系统服务实践',
        ],
        [
          '/android-system/embedded-guide/03-android-system/05-ADB_CUSTOMIZATION',
          '',
          'ADB 开关配置与 USB 模式',
        ],
        [
          '/android-system/embedded-guide/03-android-system/06-OTA_UPGRADE_GUIDE',
          '',
          'A/B 分区与升级包制作',
        ],
        [
          '/android-system/embedded-guide/03-android-system/07-PERMISSION_AND_SECURITY',
          '',
          'SELinux 配置与权限授予',
        ],
        [
          '/android-system/embedded-guide/03-android-system/08-BUILD_PRACTICAL_GUIDE',
          '',
          '应用预装、软件裁剪与签名',
        ],
        [
          '/android-system/embedded-guide/03-android-system/ANDROID_BOOT_PROCESS',
          '',
          '从实际日志追踪 Android 14 启动流程',
        ],
        [
          '/android-system/embedded-guide/03-android-system/PRELOAD_CLASS_OPTIMIZATION',
          '',
          '预加载类的分段优化与实现',
        ],
      ],
    },
    {
      title: '硬件子系统',
      folders: ['/android-system/embedded-guide/04-subsystems/'],
      items: [
        [
          '/android-system/embedded-guide/04-subsystems/01-DISPLAY_SUBSYSTEM_GUIDE',
          '',
          '显示子系统的软硬件架构',
        ],
        [
          '/android-system/embedded-guide/04-subsystems/02-AUDIO_SUBSYSTEM_GUIDE',
          '',
          '音频架构与 ALSA 驱动',
        ],
        [
          '/android-system/embedded-guide/04-subsystems/03-WIRELESS_SUBSYSTEM_GUIDE',
          '',
          'Wi-Fi、蓝牙与模块裁剪',
        ],
        [
          '/android-system/embedded-guide/04-subsystems/04-INPUT_DEVICES_GUIDE',
          '',
          '红外遥控器、GPIO 与 ADC 按键',
        ],
      ],
    },
    {
      title: '调试与进阶',
      folders: ['/android-system/embedded-guide/05-advanced/'],
      items: [
        [
          '/android-system/embedded-guide/05-advanced/01-DEBUGGING_OPTIMIZATION_GUIDE',
          '',
          'Logcat 与内核日志分析',
        ],
        [
          '/android-system/embedded-guide/05-advanced/02-PRACTICAL_PROJECTS_GUIDE',
          '',
          '八个板级与系统练习，包含目标、观察方法和验收条件',
        ],
        [
          '/android-system/embedded-guide/05-advanced/03-SEPOLICY_PRACTICE',
          '',
          'SELinux 基础与策略文件结构',
        ],
      ],
    },
    {
      title: '应用定制',
      folders: ['/android-system/embedded-guide/06-applications/'],
      items: [
        [
          '/android-system/embedded-guide/06-applications/01-SETTINGS_CUSTOMIZATION',
          '',
          'Settings 与 TvSettings 的选择和适配',
        ],
        [
          '/android-system/embedded-guide/06-applications/02-ETHERNET_CONFIG',
          '',
          '以太网硬件与配置服务',
        ],
        [
          '/android-system/embedded-guide/06-applications/DVB_APP_DEVELOPMENT_GUIDE',
          '',
          '搜台、锁台与播放流程',
        ],
        [
          '/android-system/embedded-guide/06-applications/DVB_APP_KEY_FILES',
          '',
          'DVB 功能与源码文件对照',
        ],
      ],
    },
  ],
  'tech-notes': [
    {
      title: '博客手记',
      folders: ['/tech-notes/writing/'],
      items: [
        ['/tech-notes/writing/reading-images', '', '同一篇长文，比较改版前后浏览器实际下载的图片'],
      ],
    },
    {
      title: '编程语言',
      folders: ['/tech-notes/programming/'],
      items: [
        [
          '/tech-notes/programming/kotlin/kotlin笔记',
          'Kotlin 基础',
          'Kotlin 语法特性、空安全与扩展函数',
        ],
        [
          '/tech-notes/programming/kotlin/kotlin协程',
          'Kotlin 协程',
          '协程原理、作用域与异步编程实践',
        ],
        ['/tech-notes/programming/shell/shell脚本', 'Shell 脚本', 'Shell 脚本编写与自动化任务'],
      ],
    },
    {
      title: '跨平台开发',
      folders: ['/tech-notes/cross-platform/'],
      items: [
        [
          '/tech-notes/cross-platform/flutter/Flutter笔记',
          'Flutter 笔记',
          'Flutter 开发入门与核心概念',
        ],
        [
          '/tech-notes/projects/Flutter项目搭建指南',
          'Flutter 项目搭建指南',
          'Flutter 项目架构与最佳实践',
        ],
      ],
    },
    {
      title: '项目实战',
      folders: ['/tech-notes/projects/'],
      items: [
        ['/tech-notes/projects/ComposeTV', 'Compose TV', 'Jetpack Compose for TV 开发实践'],
        [
          '/tech-notes/projects/TS码流解析工具',
          'TS 码流解析工具',
          'Transport Stream 码流分析工具开发',
        ],
        [
          '/tech-notes/projects/Kotlin项目开发手册',
          'Kotlin 项目开发手册',
          'Kotlin 项目开发规范与模板',
        ],
      ],
    },
    {
      title: '读书笔记',
      folders: ['/tech-notes/reading/'],
      items: [
        ['/tech-notes/reading/tech/软考知识点', '软考知识点', '软件设计师考试知识点整理'],
        ['/tech-notes/reading/non-tech/思维模型', '思维模型', '常用思维模型与决策框架'],
        ['/tech-notes/reading/non-tech/知识树', '知识树', '知识体系构建与学习方法'],
      ],
    },
  ],
  resources: [
    {
      title: 'Git 版本控制',
      folders: ['/resources/git/'],
      items: [
        ['/resources/git/git-use-note', 'Git 使用导览', 'Git 工作流程与日常使用技巧'],
        ['/resources/git/git-note', 'Git 命令清单', 'Git 常用命令速查手册'],
      ],
    },
  ],
  ai: [
    aiNative,
    anrCases,
    {
      title: 'AI 视频创作',
      items: [
        [
          '/ai/vibe-motion',
          '用 Vibe Motion 做一条 16 秒的动画',
          '从一段音乐到《差一点点》，跟着红尾巴拆镜头、调曲线、逐帧验片',
        ],
      ],
    },
    {
      title: 'AI 研发工具 · 开发实践',
      items: [
        [
          '/ai/android-dev-lessons',
          'Android Dev Lessons - Android 开发经验复用与回归验证',
          '结合阅读器重构，分析业务约定的存储、检索和单元测试',
        ],
        [
          '/ai/repo-behavior-map',
          'Repo Behavior Map - 从项目源码还原业务流程与交互分支',
          '分析电子书借阅的 12 条状态转换，验证请求超时与重新提交的处理逻辑',
        ],
        [
          '/ai/aether-guide',
          'Aether，换个 AI，接着上次的工作',
          '一分钟动画、三维架构与四种使用场景，亲手完成一次交接',
        ],
        [
          '/ai/aether',
          'Aether - 基于 MCP 的 AI 任务交接与进度管理',
          '以 ANR 排查为例，介绍查询回执校验、服务重启和任务恢复',
        ],
      ],
    },
    {
      title: '随笔',
      items: [
        ['/ai/our-value', '', '我和同事两个写代码的，怎么聊着聊着就觉得小孩子不用学编程了？'],
      ],
    },
    {
      title: 'AI 工具',
      folders: ['/resources/ai/'],
      items: [
        [
          '/resources/ai/SuperClaude使用指南',
          'SuperClaude 使用指南',
          'SuperClaude 增强插件使用方法',
        ],
        ['/resources/ai/CLAUDE配置', 'CLAUDE.md 配置', 'Claude Code 项目配置与最佳实践'],
      ],
    },
  ],
}
