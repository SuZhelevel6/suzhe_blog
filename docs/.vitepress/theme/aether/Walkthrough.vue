<script setup>
import { withBase } from 'vitepress'
</script>

<template>
  <section class="chapter" id="intro">
    <div class="wrap">
      <div class="chapter-label"><span>01</span> 缘起</div>
      <div class="intro-split">
        <div class="prose">
          <h2>我到底是在给谁写交接？</h2>
          <p>
            假设我要写一篇安装教程。A 章教你从源码编译，B 章省点事，解压就能用。让编辑器里的 AI
            顺着教程跑了一遍，结果很漂亮，两种方式全能启动。
          </p>
          <p>
            写到「解压即用」这四个字，我犹豫了一下。<strong
              >B 章读到的配置文件，会不会是刚才跑 A 章的时候生成的？</strong
            >
          </p>
          <p>
            我准备换到终端里重试。新窗口能读到教程，也能看到 Git
            里的改动，唯独不知道刚才那两次安装共用了一个目录。最要紧的那句话，得我再讲一遍。
          </p>
          <p>我想把这句话留在任务里。哪怕隔了两天接手的人还是我，也能直接开始下一次试验。</p>
        </div>
        <figure class="comparison">
          <div class="switch" role="group" aria-label="对比两种交接方式" id="compare">
            <button aria-pressed="true" data-value="0">只看总结</button
            ><button aria-pressed="false" data-value="1">取回任务记录</button>
          </div>
          <div class="letter" aria-live="polite">
            <div class="fold"></div>
            <div class="small-title">
              <svg class="ico"><use href="#a-files" /></svg> 安装指南 · 交接单
            </div>
            <div id="letter-body"></div>
          </div>
          <figcaption>切换上方两种交接方式。你觉得哪份记录能让下一个人复现问题？</figcaption>
        </figure>
      </div>
      <div class="aside-copy">
        <h3>后来，我把「记住」拆成了两个问题。</h3>
        <p>
          最早画框架时，我借用了「前额叶」和「海马体」两个比喻。放到这篇教程里理解就简单了。一个管眼前这件事该怎么往下走，另一个管什么经验以后值得再翻出来。
        </p>
      </div>
      <div class="fork">
        <div>
          <div class="fork-id"><span>这一次</span>任务进度</div>
          <h3>「跳过 A，单独试 B。」</h3>
          <p>留给接手这个任务的人。两章都独立验证完，这条待办就可以结束。数据库里仍有当时的记录。</p>
        </div>
        <div>
          <div class="fork-id"><span>下一次</span>长期经验</div>
          <h3>「验证独立安装，要隔离配置。」</h3>
          <p>
            换一篇教程还用得上。经过我确认，可以写进 Markdown 笔记。以后用哪种 AI
            工具，我都能自己读、改或停用它。
          </p>
        </div>
      </div>
      <p class="pull">
        读文件、跑命令，还是用原来那套工具。Aether
        在本机保存<strong>任务进度、检查依据和我认可的经验</strong>。不同窗口都来这里取下一步。
      </p>
      <p class="explain quick-intro">
        最简单的用法只需要一个网页。写下目标、记一句进展，复制给新窗口。接入工具后，助手也能主动上报和取回。只存在旧对话里、谁都没记下来的判断，Aether
        没办法替你找回来。
      </p>
    </div>
  </section>
  <section class="chapter white" id="demo">
    <div class="wrap">
      <div class="chapter-label"><span>02</span> 交接演示</div>
      <h2>关掉第一个窗口，还能接得上吗？</h2>
      <p class="subtitle">
        一本安装指南有 A、B
        两章。先跟着内置的「试用文档评审」走一遍。这里用模拟会话核对两章，重点看哪里会停、什么能留下。选「看实机」，就能对照真实工作台的画面。
      </p>
      <div class="tour" id="tour">
        <div class="tour-head">
          <div class="micro">
            <i></i> 安装指南评审 <span>·</span> 离线演练，无需账号，不会操作你的文件
          </div>
          <div class="switch" id="demo-view" role="group" aria-label="演示视图">
            <button data-value="0" aria-pressed="true">看图解</button
            ><button data-value="1" aria-pressed="false">看实机</button>
          </div>
        </div>
        <div class="stops" role="group" aria-label="跳到演示步骤" id="stops"></div>
        <div class="tour-layout">
          <div class="demo-scene" id="demo-scene">
            <div id="drawing"></div>
            <button id="actual" type="button" class="magnify" hidden>
              <img id="demo-image" alt="" /><span>放大查看</span>
            </button>
          </div>
          <div class="tour-copy">
            <div id="tour-state" aria-live="polite" aria-atomic="true"></div>
            <div class="tour-buttons">
              <button class="btn deep" id="do-step"></button>
              <button class="btn soft" id="skip-save" hidden>只收报告，不存经验</button>
            </div>
            <div class="pager">
              <button id="prev-step">← 上一步</button
              ><button id="reset-demo">
                <svg class="ico"><use href="#a-again" /></svg>重新体验
              </button>
            </div>
          </div>
        </div>
      </div>
      <details class="note">
        <summary>这里是真的关掉了一个 AI 吗？</summary>
        <p>
          页面回放我在临时目录里走过的六个状态。原程序的演示会先关闭再重新打开数据库，用新连接取同一项任务。A、B
          两章的评审由程序模拟，没启动模型，也没真的装软件。点「看实机」可以核对每一步的原界面。
        </p>
        <p>
          我还在独立测试中做过更彻底的一次切换。第一个客户端退出，本机服务也关闭。重新启动服务后，另一个已授权的客户端用原来的任务编号取回笔记，继续逐章评审，最后仍停下来等人确认。这能验证交接机制，至于模型能不能发现教程里的坑，需要另外测试。
        </p>
      </details>
      <div class="prose tail">
        <p>
          这里有个容易误会的地方。系统核验的是<strong>清单里确实列了文件</strong>。两章里的命令是否真能跑通，还得看执行者留下的证据。如果只记下「两章没问题」，再严格的存储也只能把这句话原样保存下来。
        </p>
      </div>
    </div>
  </section>
  <section class="chapter ink-section architecture" id="layers">
    <div class="wrap">
      <div class="chapter-label"><span>03</span> 架构拆解</div>
      <h2>跟着一条记录，走进 Aether。</h2>
      <p class="subtitle">
        假设你先在编辑器里核对 A 章，再换终端助手复核 B
        章。沿着亮起的连线，看看进度怎么从编辑器传到终端。你也可以点选任意一层。
      </p>
      <div class="arch-grid" id="architecture-tour">
        <figure class="cutaway">
          <div class="model main-model" data-level="-1">
            <img class="poster" src="./images/model.webp" alt="" />
            <canvas
              role="img"
              aria-label="从编辑器提交，到任务引擎检查，再保存在 SQLite。不同的工具从同一服务恢复任务。Markdown 在用户同意后单独写入。"
            ></canvas>
            <button type="button" class="tag t0" data-level="0"><i>01</i>入口</button>
            <button type="button" class="tag t1" data-level="1"><i>02</i>协调</button>
            <button type="button" class="tag t2" data-level="2"><i>03</i>存储</button>
          </div>
          <figcaption>
            <span id="route" aria-live="polite"></span
            ><button class="model-reset" aria-label="恢复分层图视角">
              <svg class="ico"><use href="#a-again" /></svg>复位
            </button>
          </figcaption>
        </figure>
        <div class="arch-flow">
          <div class="arch-index" id="arch-index" role="group" aria-label="数据流的六个环节"></div>
          <div class="arch-detail" id="arch-detail" aria-live="polite" aria-atomic="true"></div>
          <div class="arch-actions">
            <button class="btn subtle" id="arch-prev" aria-label="上一帧">←</button
            ><button class="btn primary" id="arch-next">下一帧 →</button
            ><button class="auto" id="arch-play"></button>
          </div>
        </div>
      </div>
      <p class="diagram-note">
        图中三层按职责拆开。中间的协调逻辑在同一个 Node.js
        服务里运行，下方是本机存储。屏幕上的光点只表示数据经过的方向与位置。
        图解使用 <a class="textlink" :href="withBase('/licenses/three.txt')" target="_blank" rel="noopener">Three.js</a> 绘制。
      </p>
      <div class="who">
        <div>
          <b>谁来做事？</b>
          <p>你选的 AI 工具负责向模型提问、读栈、编辑和运行示例。工作台也可以单独记进度。</p>
        </div>
        <div>
          <b>谁来说「过了」？</b>
          <p>明确写下的规则交给程序检查。工具提交的结论、检查结果、人的批准分别记录。</p>
        </div>
        <div>
          <b>谁来决定能否写入？</b>
          <p>有人工关卡时，决定留给配对后的工作台或本机命令行。接入 AI 的接口没有审批按钮。</p>
        </div>
      </div>
      <details class="note tech">
        <summary>再往下看一层 · 实际进程、存储和 9 个 MCP 工具</summary>
        <div class="prose">
          <p>
            MCP
            是宿主和本机服务约定如何调用工具的协议。「宿主」就是你正在使用的编辑器、终端助手等应用。宿主可通过标准输入输出桥接进来，也可以使用受保护的本机
            HTTP 入口。浏览器工作台走独立的 HTTP 接口，通过 SSE 接收更新。CLI
            则负责启动、诊断和本机管理。
          </p>
          <p>
            这些入口最终访问同一份任务。流程和项目设置由 YAML
            文件定义，运行状态、步骤尝试、审批、事件和检索索引由 SQLite
            记录。长期知识的原文仍是你能直接编辑的
            Markdown。启动任务会固定当时的流程定义，权限则按当下配置核对。
          </p>
        </div>
        <dl class="mcp-tools">
          <dt>选择与交接</dt>
          <dd>
            <code>aether_ready</code> 看待办，<code>aether_start</code> 发起任务，<code
              >aether_next</code
            >
            取下一步或按引用翻证据。
          </dd>
          <dt>记录与提交</dt>
          <dd>
            <code>aether_note</code> 记发现、排除项或等待原因。<code>aether_step_done</code>
            带着本轮产出申请推进。
          </dd>
          <dt>查询与回写</dt>
          <dd>
            <code>aether_kb_search</code> 查章节，<code>aether_kb_read</code> 读选中的原文，<code
              >aether_asset_query</code
            >
            查配置过的资料，<code>aether_propose_memory</code> 提交待审经验。
          </dd>
        </dl>
        <p>
          以上工具不会自己选模型。工作台与 MCP
          使用不同的凭据。任务编号用来定位任务，单靠一个编号拿不到访问权。
        </p>
      </details>
    </div>
  </section>
</template>
