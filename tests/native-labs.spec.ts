import { readFile } from 'node:fs/promises'
import { test, expect, type Locator, type Page } from '@playwright/test'
import { unzipSync, strFromU8 } from 'fflate'
import { chapters } from '../docs/.vitepress/theme/native/course'

const guide = 'ai/native/guide.html'
const ids = chapters.map((c) => c.id)
const click = async (scope: Locator, name: string) =>
  scope.getByRole('button', { name, exact: true }).click()

async function go(page: Page, chapter: number) {
  await page.goto(chapters[chapter - 1].route.slice(1) + '.html#lab')
  const lab = page.locator('.book-lab')
  await expect(lab).toBeVisible()
  await expect(page.locator('.book-toolbar')).toContainText(chapter + '/22')
  await expect(page.locator('.self-test')).toHaveCount(3)
  return lab
}

test('英文术语跳转到讲解，返回目录保留本章', async ({ page }) => {
  await page.goto(guide + '#terms')
  const terms = page.locator('.lexicon a')
  await expect(terms).toHaveCount(163)
  await page.getByRole('searchbox', { name: '搜索全书知识点' }).fill('HNSW')
  await expect(terms).toHaveCount(1)
  await terms.first().click()
  await expect(page).toHaveURL(/11-rag\.html#section-3$/)
  await expect(page.locator('#section-3')).toBeInViewport()
  await page.locator('.book-toolbar a').first().click()
  await expect(page.locator('#chapter-11 .outline')).toBeVisible()
  await expect(page.locator('#chapter-11 h3')).toBeInViewport()
  await page.locator('#chapter-11 .actions button').click()
  await expect(page.locator('.focus .sections a')).toHaveCount(6)
  await page.locator('.focus .practice a').click()
  await expect(page).toHaveURL(/11-rag\.html#lab$/)
})

test('全书 22 个实验有独立入口，按章定位正文', async ({ page }) => {
  await page.goto('labs/?topic=AI+Native')
  const cards = page.locator('.lab-grid-links > a')
  await expect(cards).toHaveCount(22)
  for (const i of ids) {
    await expect(cards.nth(i - 1)).toHaveAttribute(
      'href',
      '/suzhe_blog' + chapters[i - 1].route + '.html#lab',
    )
  }
  await cards.last().click()
  await expect(page.locator('.lab-popup[open] .project-lab')).toBeVisible()
  await expect(page).toHaveURL(/lab=native-22/)
  await page.reload()
  await expect(page.locator('.lab-popup[open] .project-lab')).toBeVisible()
  await page.getByRole('link', { name: '阅读原文' }).click()
  await expect(page.locator('#lab')).toBeInViewport()
})

test('任务、调用与前缀计算的交互结果可由正文数字复核', async ({ page }) => {
  const decisions = await go(page, 2)
  await expect(decisions).toContainText('275 单位')
  await decisions.getByRole('checkbox').uncheck()
  await expect(decisions).toContainText('停止执行')
  const chain = await go(page, 3)
  await click(chain, '回执丢失')
  await chain.locator('.timeline button').last().click()
  await expect(chain).toContainText('927 ms')
  const mask = await go(page, 4)
  await mask.locator('input[type=range]').fill('10')
  await expect(mask).toContainText('0.6605, 2.6790')
  await mask.getByRole('checkbox').uncheck()
  await expect(mask).toContainText('4.4067, 3.2089')
  const training = await go(page, 5)
  await expect(training).toContainText('0.2146')
  await click(training, '目标为 B')
  await expect(training).toContainText('梯度为正')
  const decoder = await go(page, 6)
  await decoder.getByRole('slider').first().fill('0')
  await click(decoder, '抽 100 次')
  await expect(decoder.locator('.candidate').first()).toContainText('100 次')
  await expect(decoder).toContainText('保留 1 个候选')
  const vision = await go(page, 7)
  await expect(vision).toContainText('0、5、8')
  await vision.getByRole('checkbox').check()
  await expect(vision).toContainText('42 个采样点')
})

test('编辑候选、分配上下文、回放记忆和检索', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 810 })
  const shape = await go(page, 8)
  await expect(shape).toContainText('期限另定')
  const field = shape.getByRole('textbox')
  await field.fill((await field.inputValue()).replace('"周五"', 'null'))
  await expect(shape).toContainText('可以交付草稿')
  const budget = await go(page, 9)
  await expect(budget).toContainText('缺少 H1')
  await click(budget, '关键优先')
  await budget.getByRole('slider').fill('1408')
  await expect(budget).toContainText('缺少 R1')
  await budget.getByRole('checkbox').check()
  await expect(budget).toContainText('均已进入输入')
  const memory = await go(page, 10)
  await click(memory, '青禾新对话')
  await click(memory, '保存 v2 更正')
  await expect(memory).toContainText('没有可用时间')
  await memory.getByRole('checkbox').check()
  await expect(memory).toContainText('可供参考的时间为 周四')
  await click(memory, '撤销 v3')
  await click(memory, '回放 v1 旧值')
  await expect(memory).toContainText('没有可用时间')
  const retrieval = await go(page, 11)
  await retrieval.getByRole('slider').first().fill('4')
  await retrieval.getByRole('slider').last().fill('352')
  await expect(retrieval).toContainText('标准段落没有装入')
  await retrieval.getByRole('slider').last().fill('368')
  await expect(retrieval).toContainText('已装入标准段落')
})

test('调用授权、工作流、决策循环及角色协作', async ({ page }) => {
  const tool = await go(page, 12)
  await expect(tool.getByRole('button', { name: '发送请求' })).toBeDisabled()
  await tool.getByRole('checkbox').nth(1).check()
  await tool.getByRole('checkbox').nth(2).check()
  await click(tool, '发送请求')
  await click(tool, '40 · 返回成功')
  await expect(tool).toContainText('隔离该回执')
  await click(tool, '41 · 返回成功')
  await expect(tool).toContainText('工单编号')
  const plan = await go(page, 13)
  await expect(plan).toContainText('并行再节省 120 ms')
  await plan.getByRole('checkbox').last().check()
  await expect(plan).toContainText('必须等待编号')
  const agent = await go(page, 14)
  await click(agent, '交付答复')
  await expect(agent).toContainText('验收未通过')
  for (let i = 0; i < 3; i++) await click(agent, '执行建议')
  await expect(agent).toContainText('已交付')
  const team = await go(page, 15)
  await team.getByRole('checkbox').first().uncheck()
  await team.getByRole('checkbox').last().check()
  await expect(team).toContainText('版本冲突')
  await expect(team).toContainText('270 ms')
})

test('离线冲突、身份隔离、迟到请求与显存估算', async ({ page }) => {
  const review = await go(page, 16)
  await click(review, '撤回 E2')
  await review.getByRole('checkbox').check()
  await click(review, '接收旧报告 v6')
  await click(review, '接收后台更新 v8')
  await click(review, '提交 C1')
  await expect(review).toContainText('基准版本冲突')
  await click(review, '确认按新版重提')
  await click(review, '提交 C1')
  await expect(review).toContainText('已同步')
  const scope = await go(page, 17)
  await scope.getByRole('combobox').selectOption('1')
  await expect(scope).toContainText('K2')
  await scope.getByRole('checkbox').first().check()
  await expect(scope).not.toContainText('K2')
  await scope.getByRole('combobox').selectOption('3')
  await expect(scope).toContainText('K4')
  await scope.getByRole('checkbox').last().check()
  await expect(scope).not.toContainText('K4')
  const reconciler = await go(page, 18)
  await click(reconciler, '仍在路上')
  for (const count of [1, 2]) {
    if (count === 2) await reconciler.getByRole('checkbox').uncheck()
    await click(reconciler, '同键重试')
    await click(reconciler, '放行旧请求')
    await expect(reconciler).toContainText(count + ' 张工单')
  }
  const capacity = await go(page, 19)
  await expect(capacity).toContainText('估算上限 7 路')
  await click(capacity, '8 位')
  await expect(capacity).toContainText('缓存 8.00')
  await click(capacity, '32 个 KV 头')
  await expect(capacity).toContainText('缓存 32.00')
})

test('改判、灰度隔离与下载案例提议', async ({ page }) => {
  const score = await go(page, 20)
  await expect(score).toContainText('0.3750')
  await click(score, '载入初评')
  await expect(score).toContainText('分歧')
  await expect(score).toContainText('不同的任务 2 项')
  await score.getByRole('checkbox').first().uncheck()
  await score.getByRole('checkbox').last().check()
  await expect(score).toContainText('不同的任务 1 项')
  const gate = await go(page, 21)
  await expect(gate).toContainText('暂停扩量')
  await gate.getByRole('checkbox').check()
  await expect(gate).toContainText('可评估下一档')
  await gate.getByRole('combobox').selectOption('3')
  await expect(gate).toContainText('立即隔离')
  const app = await go(page, 22)
  await click(app, '设备续期')
  await click(app, '条件不符')
  await click(app, '核对证据')
  await expect(app).toContainText('不足两天')
  await expect(app.getByRole('button', { name: '创建复核工单' })).toHaveCount(0)
  await click(app, '证据完整')
  const downloaded = page.waitForEvent('download')
  await app.getByRole('link', { name: '下载提议' }).click()
  const file = await downloaded
  expect(file.suggestedFilename()).toBe('LO1.json')
  expect(JSON.parse(await readFile(await file.path(), 'utf8'))).toEqual({
    case_id: 'LO1',
    snapshot: 3,
    claim: 'meets_notice',
    evidence: ['B', 'S4'],
  })
  await click(app, '核对证据')
  await app.getByRole('checkbox').first().check()
  await click(app, '创建复核工单')
  await expect(app).toContainText('客户端结果未知')
  await click(app, '按原键对账')
  await expect(app).toContainText('已核实工单 R1')
})

test('教材下载包包含逐章代码和综合项目，不依赖在线模型', async ({ page }) => {
  await page.goto(guide)
  const waiting = page.waitForEvent('download')
  await page.getByRole('link', { name: '下载全书代码' }).click()
  const file = await waiting
  expect(file.suggestedFilename()).toBe('ai-native-examples.zip')
  const entries = unzipSync(await readFile(await file.path()))
  const root = 'ai-native-examples/'
  for (const chapter of chapters) {
    const filename = chapter.route.split('/').at(-1)
    expect(strFromU8(entries[root + 'examples/' + filename + '.py'])).toContain(chapter.title)
  }
  for (const name of ['bench.json', 'workshop.py', 'local_model.py']) {
    expect(strFromU8(entries[root + name])).toEqual(
      await readFile('docs/public/ai-native/' + name, 'utf8'),
    )
  }
})
