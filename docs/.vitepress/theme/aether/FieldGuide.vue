<template>
  <section class="chapter" id="use">
    <div class="wrap">
      <div class="chapter-label"><span>06</span> 使用指南</div>
      <h2>第一次用，从手头那件事开始。</h2>
      <p class="subtitle">
        不用一下子把工具都接进来。偶尔换窗口，先试快速任务。经常重复一套检查，再配流程。下面每条路线都可以展开到具体操作，截图来自只含示例资料的工作台。橙框标出操作位置，点图可以放大。
      </p>
      <div class="access">
        <svg class="ico" aria-hidden="true"><use href="#a-files" /></svg>
        <div>
          <b>本页可以直接体验交接流程。</b>
          如果想在自己的电脑上运行工作台，可以从 GitHub 获取源码，按下面的步骤启动本地演示。
        </div>
      </div>
      <details class="note install" id="install">
        <summary>获取 Aether 源码并启动本地演示</summary>
        <div class="instructions">
          <div>
            <span>01</span>
            <div>
              <h4>克隆项目并检查运行环境</h4>
              <p>
                我主要在 Apple 芯片的 macOS 上验证。准备 Git、npm、Bun 1.3.12，以及不低于 22.22.0 的
                Node.js。自带的 SQLite 还得支持 FTS5。先看到「FTS5 可用」再安装。
              </p>
              <div class="snippet">
                <pre><code v-pre>git clone https://github.com/SuZhelevel6/aether.git
cd aether
node scripts/check-runtime.mjs</code></pre>
              </div>
            </div>
          </div>
          <div>
            <span>02</span>
            <div>
              <h4>构建，进入临时演示</h4>
              <p>
                在同一目录里按顺序执行。构建会生成本地的服务端、网页和插件产物。最后一条命令另开临时数据目录，演示本身不要求模型账号。
              </p>
              <div class="snippet">
                <pre><code v-pre>bun install --frozen-lockfile --ignore-scripts
npm run build
node dist/server/cli.js doctor
npm run demo</code></pre>
              </div>
            </div>
          </div>
          <div>
            <span>03</span>
            <div>
              <h4>在这台电脑的浏览器里配对</h4>
              <p>
                打开终端给出的一次性链接。它两分钟内有效，请留在本机。点「试用文档评审」，先看空清单如何被拦住，走完六个画面。返回终端按
                Ctrl+C 正常退出，临时数据会被清理。
              </p>
            </div>
          </div>
          <div>
            <span>04</span>
            <div>
              <h4>换成自己的任务</h4>
              <p>
                需要长期保存时，退出临时演示再运行下面的命令。打开新的入口，默认数据目录是
                <code>~/.aether</code>，请放在源码仓库以外。先建一个不含个人资料的快速任务试试。
              </p>
              <div class="snippet">
                <pre><code v-pre>npm start</code></pre>
              </div>
              <p>
                正式服务还在运行但配对链接过期，在同一个项目目录另开终端执行
                <code>node dist/server/cli.js pair</code> 取新链接。不要把入口发进聊天。
              </p>
            </div>
          </div>
        </div>
      </details>
      <div id="recipes">
        <div class="recipe-list" id="recipe-list" role="group" aria-label="选择使用场景">
          <button data-value="0"><i>01</i>快速记进度</button>
          <button data-value="1"><i>02</i>接力查 ANR</button>
          <button data-value="2"><i>03</i>反复审文档</button>
          <button data-value="3"><i>04</i>预演日报</button>
        </div>
        <div class="recipe-title">
          <h3 id="recipe-name"></h3>
          <p id="recipe-intro"></p>
        </div>
        <div class="recipe-grid">
          <div id="recipe-steps" role="group" aria-label="按步骤查看操作"></div>
          <div class="recipe-side">
            <div class="shot-head"><b id="shot-label"></b><span id="shot-counter"></span></div>
            <button
              class="recipe-image"
              id="recipe-zoom"
              type="button"
              aria-label="放大查看此步实机截图"
            >
              <img id="recipe-img" alt="" /><span>放大查看</span>
            </button>
            <div id="recipe-note" aria-live="polite"></div>
            <div class="recipe-nav">
              <button class="ghost" id="recipe-prev">← 上一步</button
              ><button class="btn deep" id="recipe-next">下一步 →</button>
            </div>
          </div>
        </div>
      </div>
      <details class="note" id="hosts">
        <summary>想让两个 AI 工具共享同一份进度，怎么接？</summary>
        <p>
          先确保两个工具在同一台电脑上、连到同一个 Aether
          数据目录。用正式服务，配置前先核对工具允许读取哪些资料。优先选标准输入输出模式，宿主调用本机命令来访问服务，不必把密钥写进项目。
        </p>
        <p>
          如果已将 <code>aether</code> 放入 PATH，可以参考下面的配置。只构建了源码时，把 command 改成
          Node 可执行文件的绝对路径，把构建后的 <code>dist/server/cli.js</code> 绝对路径放到 args
          第一项，后面保留 <code>mcp</code>。
        </p>
        <div class="snippet">
          <pre><code v-pre>{
  "mcpServers": {
    "aether": { "command": "aether", "args": ["mcp"] }
  }
}</code></pre>
        </div>
        <p>
          在第一个工具建一项示例任务并留一句独特的备注，把任务编号交给第二个。第二个工具应能说出相同的目标、上次的进展和下一步。若看到了空列表，先核对服务、端口和数据目录。若有多个进行中的任务，请用编号定位。
        </p>
        <p>
          这一版单独验证过 Claude Code 2.1.92 的连接，以及两名 MCP 测试客户端之间的任务交接。Cursor
          可预览接入配置。OpenCode 独立模式尚未确认连接，DSH
          插件仅做过模拟测试。拿不到对应能力时，也可以先复制工作台里的摘要。
        </p>
      </details>
      <details class="note" id="example-files">
        <summary>复用文档评审模板，要提前准备哪些文件？</summary>
        <p>
          另建一个只含示例资料的目录。依次建好文件清单、章节清单和对应文档。以下是最小内容，三段分别保存。
        </p>
        <div class="file-examples">
          <div>
            <code>manifest.json</code>
            <div class="snippet">
              <pre><code v-pre>{"files":["guide.md"]}</code></pre>
            </div>
          </div>
          <div>
            <code>sections.json</code>
            <div class="snippet">
              <pre><code v-pre>{"sections":["A","B"]}</code></pre>
            </div>
          </div>
          <div>
            <code>guide.md</code>
            <div class="snippet">
              <pre><code v-pre># 安装指南
## A
从源码安装
## B
从压缩包安装</code></pre>
            </div>
          </div>
        </div>
        <p>
          在本机的 <code>config.yaml</code> 里把这个目录的绝对路径加入
          <code>permissions.check_roots</code
          >，保存并重启。只授权这一个示例目录即可。工作台新建任务，选「文档评审示例」和「示例项目」，在
          <code>folder</code> 填入相同路径。
        </p>
        <p>
          清单步要求交回 <code>outputs.folder</code>。确认章节时交回
          <code>outputs.section_ids</code>，本例明确走
          <code>ready</code> 分支。逐章评审和复核分别交回所有章节的
          <code>sub_items</code>。最后提交报告，回到工作台人工确认。仅点创建不会自动请模型替你读文件。
        </p>
      </details>
      <div class="compose" id="compose">
        <div class="prose">
          <h3>不用装软件，先写一张交接单。</h3>
          <p>
            挑一个场景，把最后一步改成你觉得足够具体的动作。点「在新窗口接手」，看看只凭你留下的三段话，能不能接着干。这张交接单在你的浏览器里生成，使用示例数据即可。
          </p>
        </div>
        <div class="compose-body">
          <div class="compose-form">
            <div id="examples" class="switch" role="group" aria-label="交接练习样例">
              <button data-value="0">安装教程</button><button data-value="1">ANR 排查</button
              ><button data-value="2">代码评审</button>
            </div>
            <label
              >这次的目标<input maxlength="90" id="objective" type="text" autocomplete="off"
            /></label>
            <label
              >证据和已经排除的方向<textarea
                maxlength="220"
                id="evidence"
                rows="3"
                autocomplete="off"
              ></textarea>
            </label>
            <label
              >下一步做什么<textarea
                maxlength="220"
                id="next-action"
                rows="2"
                autocomplete="off"
              ></textarea>
            </label>
          </div>
          <div class="compose-preview">
            <div class="small-title">
              <svg class="ico"><use href="#a-files" /></svg> 给新窗口的交接摘要
            </div>
            <div id="summary-text"></div>
            <div>
              <div class="actions sheet-actions">
                <a id="open-handoff" class="btn deep" target="_blank" rel="noopener noreferrer"
                  >在新窗口接手 <svg class="ico"><use href="#a-external" /></svg></a
                ><button class="btn soft" id="copy-summary">
                  <svg class="ico"><use href="#a-copy" /></svg>复制摘要
                </button>
              </div>
              <p class="caption">
                新窗口只显示点击时的文字快照。不会创建真实任务或请求模型。复制前请核对分享范围。
              </p>
            </div>
          </div>
        </div>
      </div>
      <details class="note" id="privacy">
        <summary>既然存在本地，还有哪些东西可能离开电脑？</summary>
        <p>
          本地服务面向单人、可信的电脑账号，只监听本机地址。工作台配对链接、CLI 和 MCP
          的凭据分别管理。普通任务可以不挂任何个人知识库。日志、Git
          和会话资料需要明确配置范围，先从单独的示例目录开始。
        </p>
        <p>
          你复制出去的摘要、接入的宿主读取的资料，都可能随请求交给外部模型。数据库、原文备份、快照和运行日志也可能带有私人内容。撤掉来源不会删除已经留下的任务记录。请不要分享整个数据目录、配对入口或
          Git 快照引用。
        </p>
        <p>
          自动化新规则默认暂停。预演会说明执行程序和授权范围。真正运行的外部程序仍有当前系统账号的权限，可能联网或产生费用。Aether
          的流程检查无法隔离该程序的全部行为。
        </p>
      </details>
    </div>
  </section>
</template>
