<script setup>
import { withBase } from 'vitepress'
import { pageLink } from '../home/articles'
</script>

<template>
  <section class="chapter white" id="ideas">
    <div class="wrap">
      <div class="chapter-label"><span>07</span> 灵感与取舍</div>
      <h2>为什么多做一个本机服务？</h2>
      <div class="paired prose reasons">
        <div>
          <h3>一份进度文档，其实很有用。</h3>
          <p>
            只有我一个人看、只用一个工具、工作很少中断，我大概率会在项目里写几行 Markdown。回来看一眼
            Git，再看看手里的待办，多半够了。
          </p>
          <p>
            麻烦出在两个窗口都能动同一步。A 写着「检查完了」，B
            正好拿着旧版本重试。谁能改？哪一份还算数？我想让程序拿着同一个编号、同一套检查去回答。
          </p>
        </div>
        <div>
          <h3>把裁决集中起来，有代价。</h3>
          <p>
            现在要多跑一个本地进程，还得管服务入口、任务库和目录授权。换一台机器，原任务也不会凭空跟过去。好处是编辑器不必知道浏览器里的审批怎么写，工作台也不用关心下一个窗口用什么模型。
          </p>
          <p>
            因此我把快速任务放在最前面。只有一件事值得反复做，我才给它写流程、补检查。让工具省下来的工夫，得盖过我维护它花的时间。
          </p>
        </div>
      </div>
      <div class="origin-line">
        <h3>后来做设计复盘，我又拿这些做法对照了一遍。</h3>
        <p>
          最先有的是「这次怎么续、下次记什么」这两个问题。下面这些是后续方案评审里参考的公开实践。每一项都让我重新想了一遍
          Aether 应该管到哪儿。
        </p>
      </div>
      <div class="influences">
        <div>
          <a href="https://www.anthropic.com/research/effective-harnesses-for-long-running-agents"
            >Anthropic 的长任务实践 <svg class="ico"><use href="#a-external" /></svg
          ></a>
          <div>
            <b>下一班接手时，手里有什么？</b>
            <p>
              长任务被拆到不同会话时，前一个会话留下小步进展和可核对的产物。Aether
              把进度、已验产出和还缺的证据放回同一张任务简报里。
            </p>
          </div>
        </div>
        <div>
          <a href="https://github.com/gastownhall/beads"
            >Beads <svg class="ico"><use href="#a-external" /></svg
          ></a>
          <div>
            <b>看待办和开始执行，是同一件事吗？</b>
            <p>
              Beads
              将查看就绪工作和认领任务分开。我的选择是让查询保持只读，多个任务同时活跃时明确选编号，避免一次「看看上次干到哪」就改变现场。
            </p>
          </div>
        </div>
        <div>
          <a href="https://github.com/github/spec-kit"
            >Spec Kit <svg class="ico"><use href="#a-external" /></svg
          ></a>
          <div>
            <b>交付前能不能先说清怎样算做完？</b>
            <p>
              从需求、计划到可执行任务，写在文件里的约定可以被反复检查。在 Aether
              里，临时工作只需一句完成条件，反复做的工作再把标准放进模板。
            </p>
          </div>
        </div>
        <div>
          <a href="https://github.com/thedotmack/claude-mem"
            >Claude-Mem <svg class="ico"><use href="#a-external" /></svg
          ></a>
          <div>
            <b>每次都要把整段历史重新读一遍吗？</b>
            <p>
              先定位、再看细节的方式，很适合已经攒了许多笔记的人。我让助手先看章节线索，选中之后再读正文。会话归档要自己选择范围。
            </p>
          </div>
        </div>
        <div>
          <a href="https://docs.github.com/en/copilot/concepts/prompting-and-context/copilot-memory"
            >GitHub Copilot Memory <svg class="ico"><use href="#a-external" /></svg
          ></a>
          <div>
            <b>记住一个事实，还能不能找到出处？</b>
            <p>
              仓库事实可以关联支持它的代码。对我自己的
              Markdown，我也想知道「这是谁提的、根据哪次任务、后来改过吗」。所以来源、复核与暂停引用都需要入口。
            </p>
          </div>
        </div>
        <div>
          <a href="https://code.claude.com/docs/en/memory"
            >Claude Code 的记忆设计 <svg class="ico"><use href="#a-external" /></svg
          ></a>
          <div>
            <b>我写的约定和助手学到的做法，谁能修改？</b>
            <p>
              项目指令与自动积累的笔记承担不同角色。Aether 把项目设置、本轮证据和待审经验分开。AI
              能提建议，正式笔记的修改由我决定。
            </p>
          </div>
        </div>
      </div>
      <details class="note source-map">
        <summary>对照源码 · 从四条路径看整个框架</summary>
        <p>
          阅读 <a href="https://github.com/SuZhelevel6/aether" target="_blank" rel="noopener noreferrer">Aether 源码</a>时，建议按下面的顺序，结合图中的数据流向查看各模块的实现。
        </p>
        <ol id="code-paths"></ol>
      </details>
    </div>
  </section>
  <section class="chapter" id="plan">
    <div class="wrap">
      <div class="chapter-label"><span>08</span> 验证与规划</div>
      <h2>怎样知道 Aether 真的帮了忙？</h2>
      <p class="subtitle">
        如果交接前我花十分钟写说明，回来只省了五分钟，那还不如自己把最后一步做完。为此，我把现在已经做完的工程检查和接下来想验证的用户问题分开看。
      </p>
      <div class="history">
        <h3>这一版，按什么顺序做下来</h3>
        <ol>
          <li>
            <span>A</span>
            <div>
              <b>先保住用户的工作</b>
              <p>
                拦重复提交和过期审批，检查写回冲突。快照只给差异，避免直接覆盖工作区。验证的是最坏一次操作会不会把已有成果弄丢。
              </p>
            </div>
          </li>
          <li>
            <span>B</span>
            <div>
              <b>任务真能在中断之后续上</b>
              <p>
                快速任务补齐交接简报。流程按开始时的定义恢复，旧任务切换版本前先列出失效结果。内容太长就按引用读取。
              </p>
            </div>
          </li>
          <li>
            <span>C</span>
            <div>
              <b>第一次试用不必交出项目</b>
              <p>
                先有可清理的临时演示。浏览器、命令行和 AI
                工具分开授权，文件检查限定目录，本机检查命令只认已经配置的编号。
              </p>
            </div>
          </li>
          <li>
            <span>D</span>
            <div>
              <b>给经验和自动化留出纠错的位置</b>
              <p>
                来源变化可以停用，过期后要重新核对。外部执行先预演，运行记录分开显示进程、交付与验证结果。
              </p>
            </div>
          </li>
        </ol>
      </div>
      <div class="verified">
        <div>
          <div class="measure"><b>24</b> / 24</div>
          <h3>本地合成场景通过</h3>
          <p>
            运行于当前源码副本。六组，每组四项，都是从回归测试中选出的场景。可以点选任意一组看测的是什么。
          </p>
        </div>
        <div class="audit">
          <div id="audit-options" role="group" aria-label="六组合成测试"></div>
          <div id="audit-note" aria-live="polite"></div>
        </div>
      </div>
      <p class="caption">
        这里验证的是程序行为。没有请 24 位用户试用，也没有测过 24 次真实模型回答。这 24
        项来自已有回归测试。
      </p>
      <div class="next-study">
        <div>
          <div class="eyebrow">接下来的设想 · 尚未实施</div>
          <h3>关掉聊天窗口以后，计时才开始。</h3>
          <p>
            下一轮，我想先请五位经常中断工作的开发者，每人带着两组难度相近的题，各试两种接手方式。合计二十次，交替先后顺序，使用同样的宿主、模型、权限和时限。
          </p>
        </div>
        <ol>
          <li>
            <b>01　先看第一步做对了没有</b>
            <p>
              一边用原工具、Git 和手写进度，另一边加上
              Aether。五分钟内能否选对任务，避免重做，拿出下一份可复核的结果？任何越权或丢数据都先停下来查。
            </p>
          </li>
          <li>
            <b>02　把准备工作也算进去</b>
            <p>
              记录安装、写模板、留证据花掉的时间。先拿「十次至少八次成功且优于对照，配对耗时降幅的中位数达到
              30%」作为下一轮是否扩大的候选门槛。
            </p>
          </li>
          <li>
            <b>03　一周后，谁还愿意再打开它</b>
            <p>
              先看五个人里有没有三个人主动再次使用。如果正常接手已经很快，就减掉多余流程，把精力放到确实会中断、会漏项、需要人决定的场景。
            </p>
          </li>
          <li>
            <b>04　再决定扩到哪些工具</b>
            <p>
              先补真实宿主端到端的小规模验证，再评估其他平台和安装包。接通协议只是第一步，换个工具以后能不能少问一句、少漏一步，才决定要不要继续扩展。
            </p>
          </li>
        </ol>
      </div>
      <p class="caption">
        这些门槛来自项目的评审计划，用来判断下一步怎么走。样本很小，不能拿来宣传提效幅度。当前也没有承诺公开或发版日期。
      </p>
    </div>
  </section>
  <section class="chapter ink-section finale" id="finish">
    <div class="wrap">
      <div class="chapter-label"><span>09</span> 读到这里</div>
      <h2>现在，把这份工作交给你。</h2>
      <p class="subtitle">不记工具名也没关系。看看换成自己的工作，你会让它从哪里接着做。</p>
      <div class="quiz" id="quiz">
        <div class="quiz-meta">
          <b id="q-count"></b>
          <div id="q-track"></div>
        </div>
        <h3 id="question"></h3>
        <div id="answers" role="group" aria-labelledby="question"></div>
        <div class="response" role="status" id="response"></div>
        <div class="quiz-nav">
          <button class="ghost" id="q-back">← 上一题</button
          ><button class="btn primary" id="q-next" disabled>下一题 →</button>
        </div>
      </div>
      <div class="end-copy">
        <h3>最后，我想回到「解压即用」这四个字。</h3>
        <p>
          下一个窗口接过来，第一件事应该是拿一个干净的目录，只试 B
          章。要是它在配置文件缺失的地方停住了，我们就知道教程还差哪一行。
        </p>
        <p>至于这次踩过的坑，等我看完那行改动，再决定要不要写进以后的检查清单。</p>
        <p>这就是我想让 Aether 做的事。</p>
        <div class="signature-line">苏柘 <span>·</span> Aether 项目手记</div>
      </div>
      <div class="guide-links">
        <a :href="pageLink('/ai/aether')"
          >继续阅读 · Aether - 基于 MCP 的 AI 任务交接与进度管理 <svg class="ico"><use href="#a-arrow" /></svg
        ></a>
        <a :href="withBase('/ai/')">返回 AI 专栏</a>
      </div>
    </div>
  </section>
</template>
