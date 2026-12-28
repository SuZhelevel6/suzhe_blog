import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { strToU8, zipSync } from 'fflate'
import { chapters } from '../theme/native/course'

export const examplePath = 'ai-native/ai-native-examples.zip'

// 以章节中的独立 Python 示例为唯一来源。ZIP 不进客户端脚本，也不提交构建产物。
export function exampleArchive(srcDir: string) {
  const files: Record<string, Uint8Array> = {}
  const menu = [
    '# AI Native 实战 · 配套代码',
    '',
    '使用 Python 3.9 或更高版本。默认回放仅使用标准库，无需联网或模型密钥。请用常规模式运行，保留示例中的断言。',
    '',
    '## 章节示例',
    '',
    '在当前目录执行 python3 examples/04-transformer.py 即可运行第 4 章的示例。多数示例用断言核对结果，无输出且正常退出表示检查通过。可在原代码中增加 print 查看中间变量。',
    '',
  ]
  for (const c of chapters) {
    const source = readFileSync(join(srcDir, c.route + '.md'), 'utf8').replaceAll('\r\n', '\n')
    const blocks = Array.from(source.matchAll(/^```python\n([\s\S]*?)^```/gm))
    if (!blocks.length) throw new Error('教材缺少 Python 示例 ' + c.route)
    for (const [i, match] of blocks.entries()) {
      const name =
        'examples/' + basename(c.route) + (blocks.length > 1 ? '-' + (i + 1) : '') + '.py'
      files[name] = strToU8('# AI Native 实战 · 第 ' + c.id + ' 章　' + c.title + '\n' + match[1])
      menu.push('- ' + name + '　' + c.title)
    }
  }
  for (const name of ['workshop.py', 'bench.json', 'local_model.py']) {
    files[name] = readFileSync(join(srcDir, 'public/ai-native', name))
  }
  menu.push(
    '',
    '## 第 20 至 22 章 · 综合项目',
    '',
    'workshop.py 与 bench.json 需要放在同一目录。以下命令在本地运行，所有输入均为教学样例。',
    '',
    '```sh',
    'python3 workshop.py check',
    'python3 workshop.py compare --initial',
    'python3 workshop.py compare',
    'python3 workshop.py prompt AN1',
    'python3 workshop.py run AN1',
    'python3 workshop.py run AN1 --state exercise-a --approve --lose-receipt',
    'python3 workshop.py reconcile AN1 --state exercise-a',
    '```',
    '',
    '初次使用 exercise-a 时，最后两步分别报告 unknown 和 confirmed。需要重放故障时请使用新的实验目录。只有显式批准的练习会向指定状态目录写入 SQLite 文件，不会创建真实工单。',
    '',
    '可选实验 local_model.py 需要本机已安装的 Ollama 和支持结构化输出的本地模型。参阅第 22 章。该脚本只发送选中的合成样本，不负责业务写入。',
    '',
    '将网页实验导出的 AN1.json 放在本目录，运行 python3 workshop.py run AN1 --proposal AN1.json 核对候选。',
    '同一组命令支持 AN1 至 AN4、LO1 至 LO4。查看帮助可运行 python3 workshop.py --help。',
    '',
  )
  files['README.md'] = strToU8(menu.join('\n'))
  return zipSync({ 'ai-native-examples': files }, { mtime: new Date(2026, 11, 28) })
}

export function writeExamples(srcDir: string, outDir: string) {
  mkdirSync(join(outDir, 'ai-native'), { recursive: true })
  writeFileSync(join(outDir, examplePath), exampleArchive(srcDir))
}
