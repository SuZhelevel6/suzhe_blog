import { ico } from './controls.js'

const files = [
  [
    '任务交接',
    '宿主调用 → 组装简报 → 检查与推进 → 记账 → 工作台刷新',
    '本地服务把工具请求转给同一个任务引擎。检查结果、步骤变化和事件在同一次状态提交里保存。工作台收到更新，重新读取任务。',
    [
      'server/daemon.ts',
      'server/mcp/tools.ts',
      'server/graph/synthesizer.ts',
      'server/graph/engine.ts',
      'server/graph/checker.ts',
      'server/db/store.ts',
      'server/http/sse.ts',
    ],
  ],
  [
    '流程与授权',
    '模板或设置 → 解析检查 → 启动时的步骤定义 → 当前权限',
    '可视化画布编辑模板，配置加载器同步定义。请求编号、任务修订和审阅凭据各有用途。配置改变时，旧写权限不能自动扩大。',
    [
      'web/views/ConstellationView.tsx',
      'shared/schemas.ts',
      'server/graph/loader.ts',
      'server/graph/validation.ts',
      'server/db/requests.ts',
      'server/security/access.ts',
    ],
  ],
  [
    '知识往返',
    '文件变化 → 切分索引 → 按需查阅 → 审阅写回 → 来源复核',
    '监听器把指定目录的文本变化送到索引。回写前检查原文与预览能否对上。来源策略约束后续搜索和读取。',
    [
      'server/vault/watcher.ts',
      'server/vault/parser.ts',
      'server/vault/writeback.ts',
      'server/vault/memory.ts',
      'web/views/MemoryReview.tsx',
    ],
  ],
  [
    '资料与自动化',
    '配置范围 → 查现场 → 预演 → 执行与核对',
    '工作台能查看已授权的日志和会话线索，Git 也能提供本机差异。调度器检查规则和额度，执行器在授权后才能启动。不要把进程退出码直接当成任务结果。',
    [
      'server/assets/log-scanner.ts',
      'server/assets/session-scanner.ts',
      'server/assets/git-scanner.ts',
      'server/graph/git-snapshot.ts',
      'server/automation/cron.ts',
      'server/automation/spawner.ts',
      'web/views/AutomationsView.tsx',
    ],
  ],
]
const audits = [
  [
    '跨会话接手',
    '关闭服务换另一个客户端，还能取回上次的待办吗？',
    '重启接手、快速任务的简报、运行中流程的版本、长证据的按需读取。',
  ],
  ['依赖与分支', '缺了 B 章还能往下走吗？', '必填产出、任务依赖、分支是否明确、逐项编号是否完整合法。'],
  [
    '重试与并发',
    '重复的一次请求会不会走掉两步？',
    '原样重试、两个客户端竞争、回退后清除旧产出、外部检查被打断。',
  ],
  [
    '文件与冲突',
    '点确认之前原文被人改了，谁的版本会留下？',
    '同名新建、编辑或删除冲突、索引修复、暂存区和工作区保持不变。',
  ],
  [
    '记忆与时效',
    '一条过期经验能不能绕过搜索被直接读出？',
    '失败草稿隔离、来源变化与到期、不同检索入口过滤一致、中文分词与写回。',
  ],
  [
    '权限与撤回',
    '权限撤掉以后，正在运行的任务还能沿用吗？',
    '一次性配对、检查目录的授权、撤掉会话目录、已批准的写权限失效。',
  ],
]
const questions = [
  {
    q: 'A、B 两种安装都成功了，但 B 可能复用了 A 生成的配置。你会留下哪句进展？',
    a: [
      ['两章通过，准备发文。', '它丢掉了「配置可能被复用」这个条件，下一个人就不知道还缺哪项检查。'],
      [
        'A 已核。B 还要在空目录里单独跑，记录首次启动结果。',
        '这句话同时交代了已知事实、还缺的证据和下一步动作。',
      ],
      ['先把整个聊天窗口复制过去。', '原始记录有用，但仍需要接手的人从头找出哪一次运行受到了污染。'],
    ],
    yes: 1,
    jump: '#intro',
    read: '回看交接单',
  },
  {
    q: '新增了 C 章，助手只提交了 A、B 两份记录，却说全文检查完了。任务应该停在哪儿？',
    a: [
      ['留在逐章评审，补齐 C 的记录。', '章节清单决定本轮要交哪些项。确认覆盖以后，才轮到复核意见。'],
      ['直接到报告确认，交给人发现漏项。', '清单能对出来的缺口，程序可以先挡住。'],
      ['永远删掉旧报告。', '失败记录还可以帮助我们了解上次尝试。关键是别让草稿冒充通过的结果。'],
    ],
    yes: 0,
    jump: '#coverage',
    read: '再试一次漏项',
  },
  {
    q: '报告我已经接受了，AI 建议把结论写进我的笔记。接下来会怎样？',
    a: [
      ['报告通过，系统自动改笔记。', '接受这次的报告，授权范围只到本次任务。'],
      ['只能删除报告，才能阻止写入。', '你可以保留这次工作，也可以拒绝这条经验。'],
      [
        '先看待审建议和文件差异，再决定是否保存。',
        '今天的判断和以后能复用的方法，各有一次独立的决定。',
      ],
    ],
    yes: 2,
    jump: '#memory',
    read: '回看笔记怎么更新',
  },
]
export function closing({ $, $$, choices }) {
  $('#code-paths').innerHTML = files
    .map(
      ([name, way, text, items], i) =>
        `<li><b>0${i + 1}　${name}</b><div><h4>${way}</h4><p>${text}</p><div>${items.map((f) => `<code>${f.split('/').slice(-2).join('/')}</code>`).join('')}</div></div></li>`,
    )
    .join('')
  $$('a[href^="https:"]').forEach((a) => {
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
  })
  $('#audit-options').innerHTML = audits
    .map(([label], i) => `<button data-value="${i}"><span>${label}</span><i>4/4</i></button>`)
    .join('')
  choices('#audit-options', (i) => {
    const [label, q, what] = audits[i]
    $('#audit-note').innerHTML = `<b>${q}</b><p>${what}</p>`
  })
  let n = 0
  const selected = []
  const next = $('#q-next'),
    back = $('#q-back'),
    choicesDiv = $('#answers')
  function review() {
    const q = questions[n],
      answer = selected[n]
    next.disabled = answer === undefined
    const right = q.yes === answer
    $$('button', choicesDiv).forEach((btn, i) => {
      btn.setAttribute('aria-pressed', String(i === answer))
      btn.classList.toggle('correct', right && i === answer)
    })
    $('#response').innerHTML =
      answer === undefined
        ? '选一项，看看你的判断会带来什么。'
        : `<b>${right ? '是的。' : '想想这一步。'}</b>${q.a[answer][1]}　<a href="${q.jump}">${q.read} ↗</a>`
    next.innerHTML = n === questions.length - 1 ? '再试一轮 ' + ico('again') : '下一题 ' + ico('arrow')
  }
  function show() {
    const q = questions[n]
    $('#q-count').textContent = '交接小测　0' + (n + 1) + ' / 03'
    $('#q-track').innerHTML = questions
      .map((_, i) => (i <= n ? '<i class="on"></i>' : '<i></i>'))
      .join('')
    $('#question').textContent = q.q
    choicesDiv.innerHTML = q.a
      .map(([s], i) => `<button><i>${String.fromCharCode(65 + i)}</i><span>${s}</span></button>`)
      .join('')
    $$('button', choicesDiv).forEach(
      (b, i) =>
        (b.onclick = () => {
          selected[n] = i
          review()
        }),
    )
    back.disabled = n === 0
    review()
  }
  next.onclick = () => {
    n = (n + 1) % questions.length
    if (!n) selected.length = 0
    show()
    if ($('#quiz').getBoundingClientRect().top < 40) $('#quiz').scrollIntoView()
  }
  back.onclick = () => {
    n = Math.max(0, n - 1)
    show()
  }
  show()
}
