import { ico } from './controls.js'
const frames = [
  {
    name: '空清单',
    act: '修复示例并重试',
    title: '空清单也能交差吗？',
    who: '程序检查',
    why: '要请 AI 核对安装指南。先检查待审文件清单，结果一个文件名也没有。',
    effect: '检查没有通过。系统记下这次尝试，任务还停在核对清单这一步。',
    extra: '给清单补上 guide.md，再交一次。',
    code: 'check_failed',
    tone: 'warn',
  },
  {
    name: '留进度',
    act: '切换会话并接手',
    title: '走到一半，先把窗口关了。',
    who: '旧窗口',
    why: '这回清单里有文件了。模拟会话核对完 A 章，留下一句「A 章已核对。B 章的运行示例待复核。」',
    effect: '清单这一步已经通过。评审还没完成，笔记只说做到了哪里。',
    extra: '关闭原连接，换一个新会话。',
    code: 'running',
  },
  {
    name: '换窗口',
    act: '复核 B 章并生成报告',
    title: '新窗口先读哪一章？',
    who: '新窗口',
    why: '它能看到上次的笔记、当前动作和交付要求。要做的是复核 B 章，最后把两章的判断汇成一份报告。',
    effect: '接手前后的任务编号相同。恢复的是任务进度，旧窗口的聊天记录可以留在原处。',
    extra: '让示例会话完成 B 章，把报告交给你。',
    code: 'running',
  },
  {
    name: '审报告',
    act: '接受这份报告',
    title: 'AI 交了报告，谁来确认？',
    who: '轮到你',
    why: '报告写着「两章均已核对，未修改原文」。在真实工作里，我会先看看 B 章有没有独立运行的记录。',
    effect: '任务在等你确认。点接受会结束本次任务，长期笔记仍然没变。',
    extra: '这里是模拟报告，先试着接受它。',
    code: 'needs_you',
    tone: 'wait',
  },
  {
    name: '选经验',
    act: '写入示例库',
    title: '今天的报告，明天还用得上吗？',
    who: '你再决定一次',
    why: '「这两章已核对」只对本次有效。更值得留下的是「评审前先核对清单中是否存在待审文件」。',
    effect: '报告已被接受。现在审的是另一件事，是否把这条经验写进示例笔记。',
    extra: '两种选择都不会改变已接受的报告。',
    code: 'completed',
  },
  {
    name: '看结果',
    act: '再走一遍',
    title: '同一份工作，留下两种记录。',
    who: '交接完成',
    why: '这次任务里能回看进度和决定。下次评审另一份文档时，可以重新查到检查清单的做法。',
    effect: '本次报告已接受，一条经验已写入示例库。真实演示使用临时文件，结束清理时也会移除临时笔记。',
    extra: '在自己的项目里，这两份记录有各自的保存位置。',
    code: 'completed',
  },
]
const paths = [
  {
    name: '建任务',
    layer: 0,
    route: 1,
    headline: '工具可以换，任务有自己的编号。',
    way: '编辑器 → 本机服务',
    kicker: '01  ·  使用入口',
    thing:
      '告诉编辑器里的助手「核对安装指南，两章都能独立运行才算完」。两个程序用一套约定好的说法沟通，这套约定叫 MCP。助手借它在 Aether 创建任务，拿回编号。',
    why: '给新窗口的是同一件工作的编号。它不用猜哪一个聊天标题算「上次」。',
    tech: 'aether_start',
    data: '目标、完成条件、可选的流程和项目设置',
    focus: '上层左侧的编辑器发起任务。中间是给你看的工作台，右侧是接手的终端。',
  },
  {
    name: '定步骤',
    layer: 1,
    route: 8,
    headline: '先弄清这一步到底要交什么。',
    way: '流程模板 + 项目设置 → 当前简报',
    kicker: '02  ·  协调与检查',
    thing:
      '这次选了文档评审流程。先核对清单，再按章节评审。这个项目还要求每条意见都标出章节和理由。本机服务把当前动作和这些要求整理成一份简报。',
    why: '同一套流程能用在不同项目上。路径、术语和写作约定不用散落在每一次对话里。',
    tech: 'WorkflowEngine',
    data: '本步动作、约束、应交产出和检查条件',
    focus: '中层左边画的是步骤之间的关系，中间把规则和本次输入拼起来。',
  },
  {
    name: '记进度',
    layer: 2,
    route: 2,
    headline: '把「做过什么」留在本机。',
    way: '进度备注 → 任务库 SQLite',
    kicker: '03  ·  本地记录',
    thing:
      '清单检查通过后，编辑器里的助手留了一句「A 章已核，B 章待复核」。Aether 把它记到这项任务里。哪怕发完就关掉窗口，下一次仍有地方可查。',
    why: '一条进度不会完成当前步骤。后面还需要两章的结果。',
    tech: 'aether_note',
    data: '任务编号、进展文字、是否已经排除',
    focus: '下层左侧的圆柱代表任务数据库。右侧那叠正式笔记还没有变化。',
  },
  {
    name: '再接手',
    layer: 0,
    route: 3,
    headline: '新窗口从 B 章开始。',
    way: '任务记录 → 简报 → 终端助手',
    kicker: '01  ·  新的使用入口',
    thing:
      '终端里的助手连接同一个服务，用任务编号取回简报。它看到旧窗口的进展、要核对的章节和最后要交的报告。需要更多依据，再按引用展开。',
    why: '一份简报能告诉你从哪儿开始。遇到存疑的内容，还能沿着引用去找当时的产出。',
    tech: 'aether_next',
    data: '当前节点、轮次、版本、证据引用',
    focus: '看右边的终端。恢复时记录先回到中层，再发给接手的工具。',
  },
  {
    name: '验结果',
    layer: 1,
    route: 7,
    headline: '交上来，还得过检查。',
    way: '终端助手 → 本轮检查 → 人工确认',
    kicker: '02  ·  验收决定',
    thing:
      '终端助手提交逐章结果。服务检查是不是当前这一步、有没有漏项、文件检查是否通过。按模板走到报告关卡，工作台请我看过再决定。',
    why: '人可以看证据、退回有疑问的结果。模型没有通过 MCP 替人批准的入口。',
    tech: 'aether_step_done',
    data: '本次结果、检查记录、等待原因',
    focus: '中层右边的盾牌代表检查。需要人决定时，消息会回到工作台。',
  },
  {
    name: '留经验',
    layer: 2,
    route: 5,
    headline: '笔记要经过另一次同意。',
    way: '待审建议 → 你看差异 → Markdown',
    kicker: '03  ·  长期记录',
    thing:
      '助手提议写下「评审前，先确认清单里有待审文件」。你可以改内容、改位置或拒绝。批准后写回本地 Markdown，搜索索引跟着更新。',
    why: '哪怕以后不用这套工具，打开普通文本编辑器，仍能看到自己认可的经验。',
    tech: 'aether_propose_memory',
    data: '这里只提交建议，写入还需独立审批',
    focus: '下层右侧是长期笔记。左边的数据库记过程，也保存搜索用的索引。',
  },
]
const sheets = [
  ['旧窗口', '交回一份空清单'],
  ['旧窗口', '记录进度'],
  ['新窗口', '收到交接简报'],
  ['由你确认', '等待报告验收'],
  ['由你确认', '审阅笔记变更'],
  ['交接结束', '已保存到示例库'],
]
const entries = [
  [
    '清单检查未通过',
    '文件名列表里没有任何内容。',
    '<div class="receipt-code">files <em>[]</em></div><div class="barrier">停在「核对清单」</div>',
  ],
  [
    'A 章已核对',
    '清单里有 guide.md 了。',
    '<ul class="todos"><li>核对 A 章</li><li class="pending">B 章的运行示例待复核</li></ul>',
  ],
  [
    '下一步，复核 B 章',
    '找回了同一个任务和上次的笔记。',
    '<blockquote>“A 章已核对。B 章的运行示例待复核。”</blockquote>',
  ],
  [
    '请审阅安装指南的报告',
    '两章均已核对，未修改原文。',
    '<ul class="todos"><li>清单 · 程序检查通过</li><li>章节 · 会话报告已核对</li><li class="pending">接受报告 · 等你决定</li></ul>',
  ],
  [
    '报告已接受',
    '另外有一条经验提议。',
    '<div class="diff"><b>+ review.md</b>评审前先核对清单中是否存在待审文件。</div>',
  ],
  [
    '报告已接受，经验已写入',
    '这两件事分开授权。',
    '<ul class="todos"><li>本次任务 · 已完成</li><li>示例笔记 · 新增一条</li></ul>',
  ],
]
export function installTour({ putImage, zoom, addDiagram, $, $$, choices, signal }) {
  choices('#compare', (mode) => {
    $('#letter-body').innerHTML = mode
      ? '<b>安装指南还差一次独立验证</b><dl><dt>已确认</dt><dd>A 章源码构建能启动。</dd><dt>疑点</dt><dd>B 章可能复用了 A 章的配置。</dd><dt>下一步</dt><dd>换个空目录，跳过 A，单独跑 B。</dd></dl><div class="reaction yes">接手后，先验证 B 章。</div>'
      : '<b>两种方式都安装成功了。</b><p>已按说明依次跑过 A、B，程序均能启动。可以继续整理文档。</p><div class="reaction">凭这几句话，能写「解压即用」吗？</div>'
  })
  const stops = $('#stops')
  stops.innerHTML = frames
    .map((step, i) => `<button data-step="${i}"><span>0${i + 1}</span>${step.name}</button>`)
    .join('')
  let index = 0,
    skip = false,
    real = false
  function render(i, ignored = false) {
    const f = frames[i]
    index = i
    skip = ignored
    $$('button', stops).forEach((b, j) => {
      b.setAttribute('aria-pressed', String(j === i))
      b.classList.toggle('visited', j < i)
    })
    const place = [0, 0, 2, 2, 2, 2][i],
      labels = ['旧窗口', '本机记录', i > 2 ? '工作台' : '新窗口']
    const depict = $('#drawing')
    const stage = ignored ? ['已结束', '没有写入示例库'] : sheets[i]
    const receipt = ignored
      ? [
          '报告仍然有效',
          '这次没有保存长期经验。',
          '<ul class="todos"><li>本次报告 · 已接受</li><li class="pending">长期笔记 · 无变更</li></ul>',
        ]
      : entries[i]
    const glyphs = [
      `<path d="M3 4h18v13H3zM1 20h22M7 9l2 2-2 2m5 0h4"/>`,
      `<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14a8 3 0 0016 0V5m-16 7a8 3 0 0016 0"/>`,
      i > 2
        ? `<circle cx="12" cy="6" r="4"/><path d="M4 21v-3a8 6 0 0116 0v3"/>`
        : `<rect x="2" y="3" width="20" height="18" rx="3"/><path d="m6 8 4 4-4 4m6 0h5"/>`,
    ]
    depict.dataset.step = i
    depict.className = f.tone || ''
    depict.innerHTML = `<div class="transfer">${labels.map((l, j) => `${j ? '<i class="flow-rail line-' + j + '"></i>' : ''}<div class="machine ${place === j || j === 1 ? 'lit' : ''}"><div><svg viewBox="0 0 24 24" class="ico">${glyphs[j]}</svg></div><small>${l}</small></div>`).join('')}</div><div class="slip"><div class="slip-top"><span>${stage[0]}</span><span>${stage[1]}</span></div><h4>${receipt[0]}</h4><p>${receipt[1]}</p>${receipt[2]}</div>`
    $('#tour-state').innerHTML =
      `<div class="step-mark">0${i + 1} / 06　·　${f.who}</div><h3>${ignored ? '这次就到这里。' : f.title}</h3>
    <p>${ignored ? '选择不写这条经验，不会撤回对报告的确认。在原演示里可以点「清除演示」结束并删除临时数据。' : f.why}</p>
    <p class="outcome">${ignored ? '保留报告、放弃经验是两次独立决定。' : f.effect}</p>
    <div class="coach">${ignored ? '重新体验可以看看另一种选择。' : f.extra}</div>`
    const action = $('#do-step')
    action.innerHTML = (i === 5 ? ico('again') : '') + f.act + (i === 5 ? '' : ico('arrow'))
    $('#prev-step').disabled = !i
    $('#skip-save').hidden = i !== 4
    $('#reset-demo').hidden = i === 5
    const image = $('#demo-image')
    image.alt = '内置演示第 ' + (i + 1) + ' 步，' + stage[1]
    putImage(image, 'step' + (i + 1))
    if (ignored) real = false
    $('#drawing').hidden = real
    $('#actual').hidden = !real
    $$('button', $('#demo-view')).forEach((b, n) => {
      b.disabled = ignored && n === 1
      b.setAttribute('aria-pressed', String(Number(real) === n))
    })
  }
  function seek(i, ignored = false) {
    render(i, ignored)
    const r = $('#tour').getBoundingClientRect()
    if (r.top < -38 || r.top > window.innerHeight * 0.46) $('#tour').scrollIntoView({ block: 'start' })
  }
  $$('button', stops).forEach((b, j) => (b.onclick = () => seek(j)))
  $('#do-step').onclick = () => seek((index + 1) % frames.length)
  $('#skip-save').onclick = () => seek(5, true)
  $('#reset-demo').onclick = () => seek(0)
  $('#prev-step').onclick = () => seek(Math.max(0, index - 1))
  choices('#demo-view', (v) => {
    real = v === 1
    render(index, skip)
  })
  $('#actual').onclick = () =>
    zoom('step' + (index + 1), '文档评审演示 · ' + frames[index].name, frames[index].effect)
  const card = $('#arch-detail'),
    rail = $('#arch-index'),
    play = $('#arch-play')
  let pathStep = 0,
    timer = null,
    inSight = false
  rail.innerHTML = paths.map(({ name }, i) => `<button><i>0${i + 1}</i>${name}</button>`).join('')
  const cut = $('.main-model')
  const diagram = addDiagram(cut, (i) => {
    stop()
    show([0, 1, 2][i])
  })
  function show(n) {
    pathStep = n
    const s = paths[n]
    $$('button', rail).forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)))
    $$('.tag', cut).forEach((b, i) => b.setAttribute('aria-pressed', String(i === s.layer)))
    diagram.set(s.layer, s.route)
    $('#route').textContent = s.way
    card.innerHTML = `<div class="step-mark">${s.kicker}</div><h3>${s.headline}</h3><p>${s.thing}</p><p>${s.why}</p>
      <div class="step-identity"><code>${s.tech}</code><span>${s.data}</span></div>
      <div class="where">${ico('eye')}<span>${s.focus}</span></div>`
    $('#arch-prev').disabled = n === 0
    $('#arch-next').innerHTML =
      n === paths.length - 1 ? ico('again') + ' 从头看' : '下一帧 ' + ico('arrow')
  }
  function stop() {
    if (timer) clearInterval(timer)
    timer = null
    play.innerHTML = ico('play') + '自动播放'
    play.setAttribute('aria-pressed', 'false')
  }
  function go() {
    if (timer) return stop()
    if (pathStep === paths.length - 1) show(0)
    play.textContent = '暂停播放'
    play.setAttribute('aria-pressed', 'true')
    timer = setInterval(() => {
      if (document.hidden || !inSight) return
      if (pathStep < paths.length - 1) show(pathStep + 1)
      if (pathStep === paths.length - 1) stop()
    }, 12500)
  }
  $$('.tag', cut).forEach(
    (b, i) =>
      (b.onclick = () => {
        stop()
        show([0, 1, 2][i])
      }),
  )
  $$('.arch-index button').forEach(
    (b, i) =>
      (b.onclick = () => {
        stop()
        show(i)
      }),
  )
  $('#arch-prev').onclick = () => {
    stop()
    show(Math.max(0, pathStep - 1))
  }
  $('#arch-next').onclick = () => {
    stop()
    show((pathStep + 1) % paths.length)
  }
  $('.cutaway .model-reset').onclick = () => diagram.reset()
  play.onclick = go
  const observer = new IntersectionObserver(
    (es) => {
      inSight = es[0].isIntersecting
    },
    { threshold: 0.18 },
  )
  observer.observe(card)
  signal.addEventListener('abort', () => {
    observer.disconnect()
    stop()
  })
  show(0)
  stop()
  return stop
}
