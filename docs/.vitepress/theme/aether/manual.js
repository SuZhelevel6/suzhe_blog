import { ico } from './controls.js'

const guides = [
  {
    title: '我只想换个窗口，继续手头这件事。',
    intro: '用正式工作台里的快速任务，无需先接入模型。点步骤标题查看对应界面。',
    steps: [
      [
        'start',
        '打开工作台',
        '在首页点「新建快速任务」。已经有其他任务时，可以点「发起任务」再选「快速任务」。',
        '先想清楚什么样的结果算完成，一句话就行。',
        '工作台首页',
      ],
      [
        'create',
        '写下目标和验收条件',
        '标题填「两种安装方式能否独立运行」，完成条件填「两章从空目录独立跑通」，下一步填「跳过 A 章，单独试 B 章」。点「创建任务并查看简报」。',
        '一上来就写清下一步。哪怕此刻关掉页面，接手的人也知道先干什么。',
        '新建任务 · 快速任务',
      ],
      [
        'note',
        '给下一个窗口留证据',
        '在「记录进展」里写下 A 通过、B 复用了配置，点「记录进展」。有已经证伪的假设，另写一条，勾「标记为已排除」。',
        '这个按钮只记进度。等两章真的都跑通了，再写本次结论并点「作为结果完成」。',
        '任务详情 · 记录进展',
      ],
      [
        'note',
        '复核后复制交接摘要',
        '点「复制交接摘要」。先在自己电脑上检查内容，去掉不该分享的日志或路径，再交给新的会话。让它先复述准备验证的那一步。',
        '如果回答还是「从 A 章重新安装」，说明交接里最重要的一句话还不够明确。',
        '任务详情 · 复制交接摘要',
      ],
      [
        'template',
        '下次还会重复做吗？',
        '如果每次发版都要这么查，在快速任务详情点「保存为可复用流程」。看过预览，取个名字，再点「确认保存模板」。',
        '新模板有执行留证和人工确认两步。不会自动把这次私人的路径和笔记复制进去，也不会自动变成六节点的文档评审模板。',
        '保存为可复用流程',
      ],
    ],
  },
  {
    title: '编辑器里读完主线程栈，换终端查后续。',
    intro:
      'ANR 就是 Android 应用长时间没有响应。沿用 E06 的合成样例。这里用的是专门配的排查流程，Aether 没有内置 Android 诊断器。',
    steps: [
      [
        'prompt',
        '把问题写成可接手的目标',
        '先把两边的工具接到同一台电脑的同一个服务。请第一个工具建任务，用任务编号绑定后续记录。',
        '用快速任务也能记进度。想用回执约束步骤，就需要把检查条件写进自己的排查流程。',
        '给编辑器里的助手',
        '查 E06 的主线程在等待什么。如果是同步调用，再核查版本 3 的旧案。保留证据，不改项目。',
      ],
      [
        'prompt',
        '把事实和猜测分开',
        '让工具通过 aether_note 留下采样与缺口。用 abandoned 标记已证伪的解释，别把「证据还不够」写成「已排除」。',
        '6300ms 是这条模拟主线程记录描述的等待时间。不能据此断言定位服务自己执行了这么久。',
        '进度备注',
        'main sync Binder IPC to geo 6300ms\\n\\n主线程在等定位服务返回，尚未取得服务端的栈。',
      ],
      [
        'prompt',
        '把查询状态一起交回来',
        '约定好要对事件、版本、状态、匹配列表做一致性检查。查询成功但命中 0 条，可以完成这一步。查询超时或版本不符，留在原步。',
        '回执要由可信的查询过程产生。单凭几项字段非空，判断不了请求有没有真的执行。',
        '合成回执',
        '{\\n  "event": "E06",\\n  "version": 3,\\n  "status": "empty",\\n  "matches": []\\n}',
      ],
      [
        'anr',
        '换工具，取回同一个编号',
        '在第二个工具里调用 aether_next，提供刚才的任务编号。先看「本步行动」和已完成的产出，再看进展备注。',
        '截图里 history 的产出和 note 同时存在。前者支持写报告，后者提醒还有什么信息拿不到。',
        'E06 实测 · 重启后的工作台',
      ],
      [
        'prompt',
        '明确接下来要找谁拿什么',
        '让助手给出一份分开列出观察、推测与缺口的报告。核对本次查询范围后，再到工作台决定是否接受。',
        '真正要留给下一次的是检查方法。今天的空结果不能替代明天的查询。',
        '这次可以写进报告的内容',
        '主线程正在等待定位服务。\\n本次未找到版本 3 的可共享旧案。\\n仍缺服务端的栈和同一时段的调度信息。',
      ],
    ],
  },
  {
    title: '每次发版都要评审文档，怎么少漏一项？',
    intro: '这条路线使用可复用的 wf_review，适合已经配置好宿主的读者。文件内容和目录授权见下方说明。',
    steps: [
      [
        'graph',
        '先读一遍模板',
        '在顶部点「流程模板」，选择「文档评审示例」。点「检查清单」，查看右侧的行动说明、产出字段和客观检查。',
        '模板负责顺序。若要换成另一个项目的约定，优先调整项目设置，别把本机路径散进每个步骤。',
        '流程模板 · 选中检查清单',
      ],
      [
        'task-form',
        '给本轮一个真实目录',
        '准备好三个样例文件并授权目录。在「发起任务」里选「流程模板」，再选「文档评审示例」和「示例项目」，填标题与 folder。',
        '任务里出现核对清单的要求才算进入流程。空清单会被拦住，目录没有授权会显示检查未执行。',
        '新建任务 · 流程模板',
      ],
      [
        'prompt',
        '让宿主交回各章的结果',
        '把本任务编号给已接入的工具。先交清单目录，再交章节列表。进入逐章评审以后，针对每个章节各交一份有位置的判断。',
        '右侧仅展示子项部分，整次提交还要带任务号、本轮节点、轮次、修订和请求编号。',
        '子项示例 · 仅节选',
        '"sub_items": [\\n  { "item_id": "A", "status": "done",\\n    "finding": "已核对源码构建步骤" },\\n  { "item_id": "B", "status": "done",\\n    "finding": "未说明独立配置目录" }\\n]',
      ],
      [
        'prompt',
        '再核一次，再决定',
        '在复核环节让宿主按清单对照原文，再交一次所有章节的复核结果。需要补定义就回到术语步骤。最后报告停在工作台，审核后再接受。',
        '只想纠正报告，就写清退回原因。决定把某个方法长期保留时，另看知识写入的差异。',
        '给复核者的问题',
        '报告中哪句话能对应到 B 章的具体位置？\\n有没有独立运行的记录？\\n未验证的内容有没有单独标出？',
      ],
      [
        'review-dialog',
        '过一阵，复核记下来的经验',
        '如果把做法存成了长期经验，从「知识与资产 → 来源与复核」打开「审阅原文」。检查内容、适用项目和期限。',
        '原文或适用范围发生变化，先重扫复核。图中是独立示例库的手动笔记，展示同一入口。',
        '审阅原文 · 项目与有效期',
      ],
    ],
  },
  {
    title: '下班前想先看看，今天到底做完了什么。',
    intro: '从「预演」开始。这条路线停在预览，不启动外部工具。执行器实际运行可能联网，也可能产生费用。',
    steps: [
      [
        'auto',
        '打开自动化，找示例规则',
        '在「自动化」里找到「每日任务摘要示例」。先看它选的模板和执行器，以及是否仍显示「已暂停」。',
        '示例使用任务摘要模板。规则暂停时可以先看预演，不需要开启定时执行。',
        '自动化 · 已暂停的规则',
      ],
      [
        'preflight',
        '只点预演',
        '检查计划调用的程序、会执行几步、哪些操作涉及写入、时区、并发上限和每日次数。确认输入范围确实只是你打算汇总的任务。',
        '这份真实预演使用空的临时任务库。最近 24 小时没有完成项，结果就是 0。预演没有调用模型。',
        '执行预演 · 未授权外部执行',
      ],
      [
        'prompt',
        '读懂运行结果会怎样显示',
        '将来若在自己的机器上单独授权了执行器，先核对进程是否结束，再看任务状态、检查证据和待审批项。摘要模板的最后一步要求人工确认。',
        '执行器正常退出，也可能没交付结果。报告等待你审核时，先读内容，不要把待确认当成已完成。',
        '三种独立的问题',
        '外部程序　有没有正常退出？\\n工作任务　走到哪一步了？\\n结果依据　只有自述，还是有核验记录？',
      ],
      [
        'preflight',
        '在预演处停下来',
        '点「关闭预演」，规则保持暂停。若以后使用真实执行器，需要另行配置与授权，并在程序或模板变化后重新核对。',
        '这是一次了解范围的练习。模板没有写入步骤，也不能据此认定外部程序没有文件或网络权限。',
        '关闭预演 · 保留暂停状态',
      ],
    ],
  },
]
const seeds = [
  [
    '确认安装指南中两种安装方式可以独立运行。',
    'A 章已核。顺序运行两章时，B 章读到了 A 生成的配置，所以不能据此认定 B 能独立安装。',
    '换一个干净的用户目录，跳过 A，单独试 B。保留首次启动的输出。',
  ],
  [
    '核实 E06 的主线程在等什么。',
    '主线程采样指向同步 Binder 等待。版本 3 查询成功，命中 0 条。还没有服务端的栈。',
    '采集同一时间段的服务端栈和调度记录。先核对时间，再讨论对端为什么慢。',
  ],
  [
    '复核这次改动能否避免重复提交。',
    '单次提交已通过。尚未覆盖两个窗口同时提交。不要把单次成功当成并发安全。',
    '在隔离用例里用两个客户端提交同一轮结果，检查任务是否只推进一步。',
  ],
]
export function installManual({ putImage, zoom, toast, $, $$, choices, signal }) {
  let route = 0,
    index = 0
  const list = $('#recipe-steps'),
    image = $('#recipe-img'),
    frame = $('#recipe-zoom')
  const prompt = document.createElement('pre')
  prompt.className = 'mock-data'
  frame.after(prompt)
  function render(n) {
    const steps = guides[route].steps,
      buttons = $$('#recipe-steps button')
    index = n
    buttons.forEach((b, i) => {
      b.setAttribute('aria-expanded', String(i === n))
      b.nextElementSibling.hidden = i !== n
    })
    const [key, name, action, note, label, sample] = steps[n]
    const real = key !== 'prompt'
    frame.hidden = !real
    prompt.hidden = real
    if (real) {
      const mark = key === 'note' && n === 3 ? 'copy' : key
      putImage(image, key, mark)
      image.alt = label
      frame.onclick = () => zoom(key, label, note, mark)
    } else prompt.textContent = sample
    $('#shot-counter').textContent = n + 1 + ' / ' + steps.length
    $('#shot-label').textContent = label
    $('#recipe-note').textContent = note
    $('#recipe-prev').disabled = !index
    $('#recipe-next').innerHTML =
      index === steps.length - 1 ? ico('again') + ' 回到第一步' : '下一步 ' + ico('arrow')
  }
  function seek(n) {
    render(n)
    const r = $('.recipe-grid').getBoundingClientRect()
    if (r.top < 20 || r.top > innerHeight * 0.5) $('.recipe-grid').scrollIntoView()
  }
  choices('#recipe-list', (id) => {
    route = id
    const r = guides[id]
    $('#recipe-name').textContent = r.title
    $('#recipe-intro').textContent = r.intro
    list.style.setProperty('--qty', r.steps.length)
    list.innerHTML = r.steps
      .map(
        ([key, title, how], n) =>
          `<div><button aria-controls="how${n}"><i>0${n + 1}</i><b>${title}</b>${ico('arrow')}</button><p data-title="${title}" id="how${n}">${how}</p></div>`,
      )
      .join('')
    $$('#recipe-steps button').forEach((b, n) => (b.onclick = () => render(n)))
    render(0)
  })
  $('#recipe-next').onclick = () => seek((index + 1) % guides[route].steps.length)
  $('#recipe-prev').onclick = () => seek(Math.max(0, index - 1))
  const fields = [$('#objective'), $('#evidence'), $('#next-action')]
  let handoffURL
  signal.addEventListener('abort', () => {
    if (handoffURL) URL.revokeObjectURL(handoffURL)
  })
  const paperLink = $('#open-handoff')
  function compose() {
    const [a, b, c] = fields.map((f) => f.value.trim() || '（待补充）')
    $('#summary-text').textContent =
      `我们继续这件事。${a}\n\n已经确认和仍有疑问的地方\n${b}\n\n请先做这一步\n${c}\n\n请把证据和还没有验证的判断分开写。要修改文件或对外发送内容时，先等我确认。`
    const incomplete = fields.some((f) => !f.value.trim())
    $('#copy-summary').disabled = incomplete
    if (handoffURL) {
      URL.revokeObjectURL(handoffURL)
      handoffURL = undefined
    }
    if (incomplete) paperLink.removeAttribute('href')
    else {
      const doc = makeSheet(a, b, c)
      handoffURL = URL.createObjectURL(new Blob([doc], { type: 'text/html;charset=utf-8' }))
      paperLink.classList.add('vp-raw')
      paperLink.href = handoffURL
    }
    paperLink.setAttribute('aria-disabled', String(incomplete))
  }
  choices('#examples', (i) => {
    fields.forEach((f, j) => (f.value = seeds[i][j]))
    compose()
  })
  fields.forEach((f) => f.addEventListener('input', compose))
  async function copy(el) {
    try {
      await navigator.clipboard.writeText(el.textContent)
      toast('已复制，请先核对要分享的内容')
    } catch {
      const range = document.createRange()
      range.selectNodeContents(el)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      toast('已选中文字，可使用系统复制快捷键')
    }
  }
  $('#copy-summary').onclick = () => copy($('#summary-text'))
  $$('.snippet').forEach((box) => {
    const b = document.createElement('button')
    b.className = 'copy-code'
    b.setAttribute('aria-label', '复制这段示例')
    b.innerHTML = ico('copy')
    b.onclick = () => copy(box.querySelector('code'))
    box.append(b)
  })
}
function makeSheet(goal, proof, next) {
  const escape = (v) => v.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';base-uri 'none';form-action 'none'">
 <title>新窗口 · Aether 交接练习</title>
 <style>
 *{box-sizing:border-box}body{margin:0;color:#142942;background:#f1f6f8;font:17px/1.86 "PingFang SC","Microsoft YaHei",system-ui,sans-serif}
 header{background:#08162b;color:white;padding:17px 0}header div{display:flex;align-items:center;justify-content:space-between}
 div,main{width:min(88%,760px);margin:auto}header b{color:#79efcf;font:600 23px/1.4 "Helvetica Neue",Arial,sans-serif}
 header span,small{font-size:13px}main{padding:clamp(34px,7vh,78px) 0}h1{font-size:clamp(27px,5vw,40px);line-height:1.4;margin:0 0 13px;letter-spacing:-.03em}
 p{margin:0;color:#425870}article{margin:26px 0;background:white;border-radius:17px;border:1px solid #c6d7e0;overflow:hidden;box-shadow:0 7px 35px #14395608}section{padding:19px clamp(20px,4vw,38px)}
 section+section{border-top:1px solid #dae4ea}h2{color:#47617a;font-size:14px;margin:0 0 5px}section p{white-space:pre-wrap;overflow-wrap:anywhere;color:#0e2338}
 section:last-child{background:#ecfaf5}section:last-child h2{color:#0c7467}section:last-child p{font-size:19px;font-weight:560}
 small{display:block;color:#587082;margin-top:22px}strong{color:#10413c}
 </style></head><body><header><div><b>Aether</b><span>本地练习 · 新窗口</span></div></header>
 <main><h1>轮到你接手了。</h1><p>没有上一个窗口的聊天记录。假如只能看下面这张交接单，你打算先做什么？</p>
 <article><section><h2>01　目标</h2><p>${escape(goal)}</p></section><section><h2>02　已知证据和疑点</h2><p>${escape(proof)}</p></section><section><h2>03　先做这一步</h2><p>${escape(next)}</p></section></article>
 <p><strong>自查一下</strong>　这一步做完，你会拿什么回来证明？如果还得回去问一句，就把缺的那条依据补到原来的窗口里。</p>
 <small>这是你刚才在项目手记里生成的文字快照。内容没有发给模型，也没有写进 Aether 任务库。关闭本页即可回到原来的阅读窗口。</small>
 </main></body></html>`
}
