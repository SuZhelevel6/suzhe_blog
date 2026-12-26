<template>
  <section class="chapter" id="workflow">
    <div class="wrap">
      <div class="chapter-label"><span>04</span> 流程引擎</div>
      <h2>教程加了一章，谁会发现漏查了？</h2>
      <p class="subtitle">
        前面的六个画面是为了体验交接。现在打开项目里真正可以复用的「文档评审示例」。我故意把清单从两章改成三章，交上去的评审结果仍然只有两份。
      </p>
      <div class="concepts">
        <div>
          <code>Workflow</code>
          <h3>流程模板</h3>
          <p>每次都做的动作。先查清单，再逐章评审、复核，最后交给人确认。一份模板可以跑很多次。</p>
        </div>
        <div>
          <code>Baseline</code>
          <h3>项目设置</h3>
          <p>
            换个项目才变的约定。示例项目要求每条建议标明章节和理由。目录和约定单独配置，不用每次重写流程。
          </p>
        </div>
        <div>
          <code>Guard</code>
          <h3>通过条件</h3>
          <p>
            本步拿什么证明完成。清单必须有文件，每章得有交代，报告还得我看过。能由程序核对的，先让程序核对。
          </p>
        </div>
      </div>
      <p class="explain">
        点一次「发起任务」，这三样东西才会和本次输入组合起来。<strong>流程知道要逐章查，任务才知道这回有哪几章。</strong>在这个模板里，实际要交的编号来自「确认章节」一步提交的列表。
      </p>
      <details class="note" id="baseline">
        <summary>只换项目，流程需要重写吗？</summary>
        <p>
          开发时我把流程模板叫「母图」，把项目设置叫「项目基线」。下面拿同一个流程跑两次。在「检查清单」节点，我只引入当前项目的评审约定。切换两个项目，观察哪一行会变。
        </p>
        <div class="switch" id="project-switch" role="group" aria-label="选择项目设置">
          <button data-value="0">安装教程</button><button data-value="1">接口手册</button>
        </div>
        <dl class="baseline-lines">
          <dt>流程</dt>
          <dd>文档评审示例 → 检查清单</dd>
          <dt>项目要求</dt>
          <dd id="requirement" aria-live="polite"></dd>
          <dt>通过条件</dt>
          <dd>清单文件存在，files 列表非空。</dd>
        </dl>
        <p>
          这两份要求都在本地示例中进入了当前简报。它们提醒助手怎么写意见。是否真的标清了章节或版本，还得在复核时对照证据。项目设置也不能替你授予目录读取权限。
        </p>
      </details>
      <figure class="white panel flow-demo" id="flow-demo">
        <figcaption class="panel-head">
          <h3>一份安装指南的六个节点</h3>
          <button
            class="ghost"
            data-shot="graph"
            data-title="流程模板 · 文档评审示例"
            data-caption="真实工作台中的模板。点击节点可以看动作、所需产出、关联知识与检查条件。"
          >
            <svg class="ico"><use href="#a-eye" /></svg>对照真实流程图
          </button>
        </figcaption>
        <p class="caption">点下面任意一步，就能看到它读了什么、交什么、下一步去哪儿。</p>
        <div class="flow-chart" role="group" aria-label="文档评审节点">
          <svg class="edges" viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <marker
                id="end"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M0 0 10 5 0 10z" fill="#408b83" />
              </marker>
              <marker
                id="turn"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M0 0 10 5 0 10z" fill="#ae6a2b" />
              </marker>
            </defs>
            <g stroke="#539689" fill="none" stroke-width="2" marker-end="url(#end)">
              <path d="M179 56H219" />
              <path d="M379 56H419" />
              <path d="M579 56H619" />
              <path d="M779 56H819" />
              <path d="M300 95V164Q300 184 320 184H419" />
              <path d="M500 145V97" />
            </g>
            <path
              class="return"
              fill="none"
              stroke="#ae6a2b"
              stroke-width="2"
              stroke-dasharray="7 5"
              d="M700 95V164Q700 184 680 184H581"
              marker-end="url(#turn)"
            />
          </svg>
          <span class="branch-key before">需要解释术语</span
          ><span class="branch-key after">复核时退回</span>
          <button data-id="0"><i>01</i>检查清单</button>
          <button data-id="1"><i>02</i>确认章节</button>
          <button data-id="2"><i>03</i>逐章评审</button>
          <button data-id="3"><i>04</i>复核意见</button>
          <button data-id="4"><i>05</i>确认报告</button>
          <button data-id="5"><i>条件分支</i>核对术语</button>
        </div>
        <div id="node-card" aria-live="polite"></div>
      </figure>
      <div class="coverage" id="coverage">
        <div class="prose">
          <h3>让系统故意漏掉一章。</h3>
          <p>
            默认的清单是 A、B，评审结果也是
            A、B。现在换到「三章」，保留原来的两份结果。即使总结一字不变，结论也变了。
          </p>
          <p>
            再勾上
            C。此时程序知道每一章都有记录了，下一步是复核这些意见。到底查得好不好，还得逐条看依据。
          </p>
          <p class="caption">
            两个规模的清单一共有 12 种提交组合。我逐个调用内置流程，把实际的返回状态放进了这张图。
          </p>
        </div>
        <div class="panel white evidence">
          <div class="flex-row">
            <b>本轮清单</b>
            <div class="switch" id="count-switch" role="group" aria-label="本轮章节数">
              <button data-value="2">两章</button><button data-value="3">三章</button>
            </div>
          </div>
          <div class="flex-row">
            <b>已交的评审记录</b><button class="ghost" id="all-records">补齐全部</button>
          </div>
          <div class="checklist" id="chapter-list" role="group" aria-label="本轮交回的评审记录"></div>
          <output id="coverage-result" aria-live="polite"></output>
        </div>
      </div>
      <details class="note">
        <summary>这张图怎么变成能执行的流程？</summary>
        <p>
          解决「不能漏章」只需把上一步给出的编号传下来。下面是仓库里
          <code>wf_review</code> 的节点节选。上一步提交
          <code>section_ids</code>，本步按这些项展开，宿主用
          <code>sub_items</code> 逐项交回。真实的章节内容仍需宿主对照原文确认。
        </p>
        <div class="snippet">
          <pre><code v-pre>- id: n_review
  name: 逐章评审
  action: 分别核对每章的链接、术语和示例，记录问题位置。
  fanout:
    enabled: true
    items_from: "{{out.n_sections.section_ids}}"</code></pre>
        </div>
        <p>
          漏项、未知编号和重复编号都会被拦。跳过某项必须给理由。示例默认不放过失败的子项。清单本身若漏列了附录，后面按清单逐项核验也发现不了，确认章节时要对一遍真实目录。
        </p>
        <p>
          内置评审会检查文件存在、JSON 字段非空。还可以要求 Markdown
          包含指定标题，或运行一个已在本机授权的固定检查程序。检查有三种结果，分别是通过、失败、没能执行。目录未授权属于第三种，也不能当作通过。
        </p>
      </details>
      <details class="note" id="stale">
        <summary>如果同时开了两个窗口，谁的提交算数？</summary>
        <p>
          假设第一个窗口提交了第一步，服务已经把任务推进到第二步，回信在路上丢了。下面三种做法只改了请求编号或内容，结果却不同。
        </p>
        <div class="switch" id="retry-switch" role="group" aria-label="重试模式">
          <button data-value="0">原样重发</button><button data-value="1">改了正文</button
          ><button data-value="2">旧步骤换新编号</button>
        </div>
        <div id="retry-output" aria-live="polite"></div>
        <p>
          每次提交都会带任务号、节点号、轮次、预期修订和请求编号。检查失败的产出留在尝试历史里，不能成为下一步的已验收结果。这套约束保护
          Aether 的进度，无法替外部应用撤销已执行的操作。
        </p>
      </details>
      <details class="note">
        <summary>做到一半换模板、撤授权，旧任务怎么处理？</summary>
        <p>
          开始时固定流程定义，记住项目设置的版本标识。后来改了流程，工作台会提示版本变化。点「预览切换版本」先看哪些产出要失效，确认后才从新入口重做。项目路径与权限始终重新核对，之前点过的同意不能拿到另一个步骤上用。
        </p>
        <p>
          遇到依赖未满足，可以把任务保持在「阻塞」。仅仅解除阻塞不会放行必须由人审批的写入。若项目关联了
          Git 仓库，快照可辅助看差异，当前恢复入口提供只读对照，工作区不会被它直接覆盖。
        </p>
      </details>
    </div>
  </section>
  <section class="chapter white" id="memory">
    <div class="wrap">
      <div class="chapter-label"><span>05</span> 长期记忆</div>
      <h2>我希望它记得，也希望我改得掉。</h2>
      <p class="subtitle">
        这次的安装指南通过了，我把一条经验写进笔记。过了一阵，项目改用新的配置目录。旧笔记仍然搜得到，难道
        AI 还可以把过期路径交给下一个人？
      </p>
      <div class="notebook-demo" id="notebook">
        <div class="paper-side">
          <div class="small-title">
            <svg class="ico"><use href="#a-files" /></svg> 安装复核.md　/　独立安装
          </div>
          <div id="note-content"></div>
          <div class="switch" role="group" aria-label="笔记变化" id="note-switch">
            <button data-value="0">已确认</button><button data-value="1">改了原文</button
            ><button data-value="2">复核通过</button><button data-value="3">暂停引用</button>
          </div>
        </div>
        <div class="index-side">
          <div class="search-line">
            <svg class="ico" viewBox="0 0 24 24">
              <circle cx="10" cy="10" r="6.8" />
              <path d="m15 15 6 6" />
            </svg>
            下一次查询　<b>独立安装</b>
          </div>
          <div id="memory-result" aria-live="polite"></div>
        </div>
      </div>
      <p class="caption">
        这是已审批来源的状态示意。试试先改原文，再复核。暂停引用保留文件本身，之前已经发给宿主的内容也不会因此被撤回。
      </p>
      <div class="paired prose">
        <div>
          <h3>笔记，始终是普通文件。</h3>
          <p>
            我想保留随手打开 Markdown 修改的习惯。指定目录里的文件可以被 Aether
            重新扫描，按文档导言和二级标题切成章节。SQLite
            的全文索引负责快速找线索，中文还会按相邻两个字拆开检索。
          </p>
          <p>
            第一次搜索，助手先拿到标题、摘要和位置。它觉得「独立安装」有用，再去读这一节的原文。一次排查不必把我整个笔记本从头读一遍。
          </p>
        </div>
        <div>
          <h3>经验，必须能收回来。</h3>
          <p>
            助手可以把新做法交到待审区。我先看目标文件和前后差异，再批准。如果在我确认前原文变了，必须重新预览，避免把刚写的内容覆盖掉。
          </p>
          <p>
            不合适的建议可以退回。只是不喜欢措辞，改一句就行。真确认这条路走不通，才考虑把原因和适用范围放进「已排除的做法」，让相关步骤下次先看到。
          </p>
        </div>
      </div>
      <div class="noteline">
        <p>
          在真实工作台，进入「知识与资产 → 来源与复核 →
          审阅原文」。核对当前内容，选择适用项目和有效天数。你可以「确认此版本」，也可以「暂停引用」。这项设置按整篇文档生效。
        </p>
        <button
          class="btn soft"
          data-shot="review"
          data-title="知识与资产 · 来源与复核"
          data-caption="临时库中的手动笔记。点「审阅原文」后可选择项目、有效天数以及是否暂停。"
        >
          看操作入口 <svg class="ico"><use href="#a-eye" /></svg>
        </button>
      </div>
      <div class="budget-box" id="budget">
        <div class="prose">
          <h3>上个窗口的日志长了十倍，<br />下个窗口也得读十倍吗？</h3>
          <p>
            我往上一步的一个字段里放了一串
            <code>x</code>，下一步并不需要全文。试试把它从一千个字符换成一万个，看看取回的简报有多长。
          </p>
          <p>
            恢复时先保住当前动作、必要约束，再放进最近进展、已排除项、产出摘要和引用。万一关键约束本身就放不下，会暂停执行，请人缩小范围。
          </p>
        </div>
        <div class="meter">
          <h4>给上一步额外加多少字符？</h4>
          <div class="switch" id="size-switch" role="group" aria-label="上一步额外字符数">
            <button data-value="0">0</button><button data-value="1">1,000</button
            ><button data-value="2">10,000</button>
          </div>
          <div id="size-result" aria-live="polite"></div>
          <div class="caption">
            项目脚本的本地估算值。三组固定输入，单位为估算 token，数值不能换算成模型账单或质量提升。
          </div>
        </div>
      </div>
      <details class="note">
        <summary>被折叠的内容从哪里找？</summary>
        <p>
          在同一个任务里，让已授权的助手先用 <code>aether_next</code> 传入
          <code>evidence_ref="index"</code> 看目录。再按 <code>out:节点编号</code> 取产出，按
          <code>note:序号</code> 取笔记，按
          <code>input:字段名</code>
          取输入。长内容用返回的偏移量分段读取。未接入时，可在工作台核对简报、节点产出和审计时间轴。
        </p>
        <p>
          这里演示的是 <code>scripts/review-baseline.ts</code> 的固定样例。默认给简报的预算约为 1,200
          个估算 token。额外字符放在本步用不到的字段里，输入换成必须逐字阅读的材料，结果也会跟着变。
        </p>
      </details>
    </div>
  </section>
</template>
