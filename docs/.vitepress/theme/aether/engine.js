import matrix from './workflow-runs.json'

import { ico } from './controls.js'

const nodes = [
  [
    '检查清单',
    'n_manifest',
    '本次输入的是待审目录。先检查 manifest.json 是否存在、files 是否列了待审文档。',
    '文件齐全才进入「确认章节」。没权限读取属于未执行，不能放行。',
  ],
  [
    '确认章节',
    'n_sections',
    '助手读取 sections.json，提交这次要评审的章节编号。文件存在不等于识别正确，仍得对照原文。',
    '清楚就进入「逐章评审」。遇到术语不明，先走下面的「核对术语」。',
  ],
  [
    '逐章评审',
    'n_review',
    '按上一步的编号展开 A、B 等子项，逐项核对链接、术语和例子，交回各章的结论。',
    '漏项要补交。齐全才进入「复核意见」。下方可以亲手试。',
  ],
  [
    '复核意见',
    'n_check',
    '按同一份清单逐项复核，回到原文和项目文件看意见有没有依据。',
    '通过就汇总报告。需要重新查术语时可以走橙色回路，依赖旧结论的后续结果要重做。',
  ],
  [
    '确认报告',
    'n_report',
    '助手整理好报告后交给你。模板在最后一步要求人工确认。',
    '看过证据再决定接受或退回。这里的同意只针对本次报告。',
  ],
  [
    '核对术语',
    'n_clarify',
    '读附录，核实术语的定义和出处。并非每次都经过这里。',
    '查清后回到「逐章评审」。从复核意见退回的这条边配置了两次上限，超限后要由人决定。',
  ],
]
const cases = [
  [
    '同一编号，同一份内容',
    '重放原结果',
    '服务找到了已有回执，返回相同结果。任务仍在第二步，一次提交不会推进两次。',
  ],
  [
    '同一编号，换了内容',
    'REQUEST_ID_CONFLICT',
    '这已经是另一份提交。先核对上一次被接受的内容，不能用旧编号把它替换掉。',
  ],
  [
    '新编号，仍提交第一步',
    'STALE_STEP',
    '旧窗口读到的步骤已经过去。先重新取回当前简报，再判断这份结果还有没有用。',
  ],
]
const revisions = [
  [
    '第一次确认',
    '从空的用户目录测试，先检查 config.json 是否生成。',
    '可以引用',
    '内容、项目与有效期都匹配。先返回这一节的标题和位置，需要时再读原文。',
  ],
  [
    '手动修改，尚未复核',
    '从空的用户目录测试，先检查 settings.json 是否生成。',
    '先停一下',
    '来源和上次确认的版本不一致。旧描述不再可用，新描述也要等重扫、核对后再使用。',
  ],
  [
    '已重新扫描并确认',
    '从空的用户目录测试，先检查 settings.json 是否生成。',
    '可以引用新版',
    '同一个章节现在指向新文件名。其他项目或过期的授权仍需单独核对。',
  ],
  [
    '使用者主动暂停',
    '从空的用户目录测试，先检查 settings.json 是否生成。',
    '本次查询跳过',
    '文件还在本地。即使助手拿着旧的章节编号，也无法再通过这个知识接口读取。',
  ],
]
export function engine({ $, $$, choices }) {
  const opts = $$('.flow-chart button')
  function showNode(n) {
    const [title, code, why, then] = nodes[n]
    opts.forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)))
    $('#node-card').innerHTML =
      `<div><b>${title}</b><code>${code}</code></div><div><p>${why}</p><p>${then}</p></div>`
  }
  opts.forEach((b, i) => (b.onclick = () => showNode(i)))
  showNode(2)
  let selected = ['A', 'B'],
    names = []
  const list = $('#chapter-list')
  function grade() {
    const checked = $$('#chapter-list input:checked').map((b) => b.value)
    selected = checked
    const row = matrix.find(
      (x) => x.items.length === names.length && x.submitted.join() === checked.join(),
    )
    const missing = row.items.filter((letter) => !checked.includes(letter))
    const el = $('#coverage-result')
    el.dataset.result = row.result
    el.innerHTML = `<b>${missing.length ? '缺 ' + missing.join('、') + ' 章，留在逐章评审' : '已收齐 ' + names.length + ' 章，进入复核意见'}</b><span>${missing.length ? '先补齐缺少的记录，本次提交没有成为已完成产出。' : '编号都已覆盖。还要复核意见和确认报告。'}</span><code>${row.result} → ${row.at}</code>`
    $('#all-records').disabled = missing.length === 0
  }
  choices(
    '#count-switch',
    (n) => {
      names = ['A', 'B', 'C'].slice(0, n)
      list.innerHTML = names
        .map(
          (name) =>
            `<label><input type="checkbox" value="${name}" ${selected.includes(name) ? 'checked' : ''}>${name} 章</label>`,
        )
        .join('')
      grade()
    },
    2,
  )
  list.onchange = grade
  $('#all-records').onclick = () => {
    $$('#chapter-list input').forEach((b) => (b.checked = true))
    grade()
  }
  choices('#retry-switch', (i) => {
    const [title, code, text] = cases[i]
    $('#retry-output').innerHTML =
      `<p><strong>${title}</strong>　<code>${code}</code></p><p>${text}</p>`
  })
  choices('#note-switch', (i) => {
    const [label, body, title, why] = revisions[i]
    $('#note-content').innerHTML =
      `<h3>独立安装</h3><div class="revision">${label}</div><p>${body.replace(/(config|settings)\.json/, '<strong>$&</strong>')}</p>`
    const allowed = i === 0 || i === 2
    const receipt = $('#memory-result')
    receipt.classList.toggle('hold', !allowed)
    receipt.innerHTML = `<b>${allowed ? '✓' : 'Ⅱ'}　${title}</b><p>${why}</p>
    ${allowed ? '<details><summary>展开这一节原文</summary><p>' + body + '</p></details>' : '<small>本次没有返回这篇笔记的正文。</small>'}`
  })
  choices(
    '#size-switch',
    (i) => {
      const item = [
        { resume: 83, length: 250 },
        { resume: 158, length: 508 },
        { resume: 158, length: 508 },
      ][i]
      const el = $('#size-result')
      el.innerHTML = `<div class="size-kpi"><b>${item.resume}</b><span>恢复简报的估算 token 数</span></div>
    <div class="gauge" aria-hidden="true"><i></i></div><div class="scale"><span>0</span><span>默认预算 1,200</span></div>
    <p>${i === 0 ? '没有额外正文。' : i === 1 ? '长字段已经折叠，保留引用。' : '再增加 9,000 个字符，简报估算值保持不变。'}这份简报共 ${item.length} 个字符。</p>`
      requestAnimationFrame(() => {
        $('.gauge i').style.width = item.resume / 12 + '%'
      })
    },
    1,
  )
}
