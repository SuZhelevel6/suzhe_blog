import { expect, test } from '@playwright/test'

test('项目区提供三个阅读入口，仓库权限和第一篇置顶清晰可见', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: '看我的项目' }).click()
  const shelf = page.locator('#projects')
  await expect(shelf).toBeInViewport()
  await expect(shelf.locator('article')).toHaveCount(3)
  await expect(shelf.locator('.source')).toHaveText(['GitHub 源码', 'GitHub 需授权', 'GitHub 需授权'])
  await expect(shelf.locator('.tour')).toHaveAttribute('href', /ai\/aether-guide\.html$/)
  await expect(page.locator('#writing .post').first()).toHaveAttribute('href', /android-dev-lessons\.html$/)
  await shelf.locator('.android-dev-lessons .story').click()
  await expect(page.locator('.reader-title')).toContainText('我在 Cursor 里纠正过的事')
})

test('换工程和缺失版本条件分别判断，键盘也能操作', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('ai/android-dev-lessons.html')
  const [app, rules] = [page.locator('.lesson-lab').first(), page.locator('.lesson-lab').last()]
  await expect(app.getByRole('status')).toContainText('继续朗读')
  await app.getByRole('button', { name: '长篇阅读器' }).press('ArrowRight')
  await expect(app.getByRole('status')).toContainText('停止播放')
  await app.getByRole('button', { name: '只说「关闭」' }).click()
  await expect(app.getByRole('status')).toContainText('先补条件')
  const flow = page.locator('.lesson-structure')
  await flow.getByRole('button', { name: '纠正时' }).click()
  await expect(flow.locator('.cli')).toHaveText('lessons.py record')
  await expect(flow.locator('.sources .on')).toHaveCount(1)
  await flow.getByRole('button', { name: '交付前' }).click()
  await expect(flow.locator('.cli')).toHaveText('lessons.py verify')
  await expect(flow.locator('.sources .on')).toHaveCount(3)
  await expect(rules.getByRole('status')).toContainText('需要确认')
  await rules.getByRole('button', { name: '300' }).click()
  await expect(rules.getByRole('status')).toContainText('先补条件')
  await rules.getByRole('button', { name: '平板' }).click()
  await expect(rules.locator('strong')).toHaveText('免确认')
  await rules.getByRole('button', { name: '重置' }).click()
  await expect(rules.locator('strong')).toHaveText('需要确认')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})

test('借阅超时后先查单，再次查询不会重复提交', async ({ page }) => {
  await page.goto('ai/repo-behavior-map.html#lab')
  const lab = page.locator('.loan-lab')
  const pick = (name: string) => lab.getByRole('button', { name, exact: true }).click()
  await pick('从超时开始')
  await pick('结果未知')
  await expect(lab.locator('.count strong')).toHaveText('1 次')
  await expect(lab.getByRole('button', { name: '重新提交' })).toHaveCount(0)
  await pick('查到借单')
  await expect(lab.locator('.state strong')).toHaveText('打开阅读')
  await pick('回看上一步')
  await pick('确认未借')
  await pick('重新提交')
  await pick('借阅成功')
  await expect(lab.locator('.count strong')).toHaveText('2 次')
  await expect(lab.locator('.state strong')).toHaveText('打开阅读')
})

test('没有 WebGL 时仍可按步骤阅读交接演示', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, ...args: Parameters<typeof original>) {
        if (args[0] === 'webgl2') return null
        return original.apply(this, args)
      },
    })
  })
  await page.goto('ai/android-dev-lessons.html')
  const relay = page.locator('.relay')
  await relay.scrollIntoViewIfNeeded()
  await expect(relay).toHaveAttribute('data-renderer', 'still')
  await expect(relay.locator('.poster')).toBeVisible()
  await relay.getByRole('button', { name: /换端找回/ }).click()
  await expect(relay.getByRole('status')).toContainText('Cursor 查询当前项目')
})
