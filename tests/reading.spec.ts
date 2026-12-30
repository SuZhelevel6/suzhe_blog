import { expect, test, type Page } from '@playwright/test'

const flutter = 'tech-notes/cross-platform/flutter/Flutter笔记.html'
const guide = 'android-system/embedded-guide/EMBEDDED_ANDROID_LEARNING_GUIDE.html'
const chapter = 'tech-notes/cross-platform/flutter/flutter-notes/04-dart.html'
const byName = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

test.describe('静态 404', () => {
  test.use({ javaScriptEnabled: false })
  test('窄屏、横屏和宽屏都看得到插图、标题和返回入口', async ({ page }) => {
    const response = await page.goto('missing/page.html')
    expect(response?.status()).toBe(404)
    const image = page.locator('.missing-page img')
    await expect
      .poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth))
      .toBeGreaterThan(0)
    for (const [width, height] of [[320, 680], [820, 360], [1920, 1080]]) {
      await page.setViewportSize({ width, height })
      const header = await page.locator('.site-header').boundingBox()
      const picture = await image.boundingBox()
      const title = await page.getByRole('heading', { name: '找不到这个页面' }).boundingBox()
      expect(picture!.x + picture!.width).toBeLessThanOrEqual(width)
      expect(picture!.y).toBeGreaterThanOrEqual(header!.y + header!.height)
      expect(picture!.y + picture!.height).toBeLessThanOrEqual(title!.y)
    }
    await page.locator('.missing-page .guide').click()
    await expect(page.locator('.suzhe-home')).toBeVisible()
  })
})

test('慢速文章切换显示加载提示，到达后只在导读显示插图', async ({ page }) => {
  let resume!: () => void
  const pending = new Promise<void>((resolve) => {
    resume = resolve
  })
  await page.route(
    (url) => url.pathname.includes('android-app_performance_ANR') && url.pathname.endsWith('.js'),
    async (request) => {
      await pending
      await request.continue()
    },
  )
  await page.goto('./')
  const loading = page.getByRole('dialog', { name: '正在整理笔记…' })
  await expect(loading).toHaveCount(0)
  try {
    await page.locator('.picks a[href*="ANR"]').click()
    await expect(loading).toBeVisible()
    await expect(loading.locator('img')).toHaveAttribute('alt', '')
  } finally {
    resume()
  }
  const note = page.locator('.vp-doc aside.tip')
  await expect(note).toContainText('先看谁拿着锁')
  await expect(note).toHaveCSS('background-image', /look\..*\.webp/)
  await expect(loading).toHaveCount(0)
  await expect(page.locator('h2#lab')).toBeAttached()
  await page.goto('resources/git/git-use-note.html')
  await expect(page.locator('.vp-doc .tip').first()).toHaveCSS('background-image', 'none')
})

test('首页保留精选和置顶，同时独立展示新文与订阅', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('.picks .post')).toHaveCount(3)
  await expect(page.locator('#recent .latest a')).toHaveCount(3)
  await expect(page.locator('#recent time').first()).not.toBeEmpty()
  await expect(page.locator('#recent .vp-raw')).toHaveAttribute('href', '/suzhe_blog/feed.xml')
  await expect(page.locator('#writing .post').first()).toContainText('置顶')
  await page.locator('.labs-link').click()
  await expect(page.locator('.lab-grid-links a').first()).toContainText('Binder')
})

test('搜索优先匹配标题，正文结果可以直达小节', async ({ page }) => {
  await page.goto('./')
  await byName(page, '搜索文章').click()
  const query = page.getByRole('searchbox')
  for (const term of ['Room', 'ANR', 'StateFlow', 'Binder', 'Vibe Motion']) {
    await query.fill(term)
    await expect(page.locator('.matches .search-entry strong').first()).toContainText(term)
    await expect(page.locator('.matches .search-section').first()).toBeVisible()
    await expect(page.locator('.matches .search-entry strong').first()).toContainText(term)
  }
  await query.fill('学习路线总览')
  await page
    .locator('.search-entry')
    .first()
    .locator('.search-section')
    .filter({ hasText: '学习路线总览' })
    .click()
  await expect(page).toHaveURL(/#_3-/)
  await expect(page.locator('h2[id="_3-学习路线总览"]')).toBeInViewport()
})

test('正文目录与可折叠侧栏使用同一锚点', async ({ page }) => {
  await page.goto(guide)
  await page.locator('.table-of-contents').getByText('3. 学习路线总览', { exact: true }).click()
  await expect(page.locator('.outline-list [aria-current="location"]')).toHaveText(
    '3. 学习路线总览',
  )
  await expect(page.locator('h2[id="_3-学习路线总览"]')).toBeInViewport()
  await byName(page, '全部展开').click()
  await expect(byName(page, '跟随阅读')).toBeVisible()
})

test('分章阅读保留旧段落书签与前后章导航', async ({ page }) => {
  await page.goto(flutter + '#' + encodeURIComponent('四、dart-语法基础'))
  await expect(page).toHaveURL(/04-dart\.html#/)
  await expect(page.locator('h1')).toHaveText('Dart 语法基础')
  await page.locator('.book-toolbar a').last().click()
  await expect(page).toHaveURL(/05-project\.html/)
  await page.locator('.book-toolbar a').first().click()
  await expect(page.locator('.book-row')).toHaveCount(14)
})

test.describe('窄屏阅读', () => {
  test.use({
    viewport: { width: 360, height: 800 },
    isMobile: true,
    hasTouch: true,
    colorScheme: 'dark',
  })
  test('阅读设置与进度在刷新后保留', async ({ page }) => {
    await page.goto(chapter)
    await byName(page, '阅读设置').click()
    await byName(page, '宋体').click()
    await byName(page, '完成').click()
    await page.evaluate(async () => {
      await document.fonts.ready
      scrollTo(0, 4000)
    })
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('suzhe.reading.v1')))
      .toContain('04-dart')
    await page.reload()
    const resume = page.locator('.resume-reading button').first()
    await expect(resume).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-reader-font', 'serif')
    await resume.click()
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(3000)
    await byName(page, '打开文章目录').click()
    await expect(page.getByRole('dialog', { name: '本页目录' })).toBeVisible()
  })
  test('长图文按需加载，支持放大与切换', async ({ page }) => {
    await page.goto('tech-notes/reading/tech/软考知识点.html')
    const images = page.locator('.vp-doc img')
    await expect(images.first()).toHaveAttribute('role', 'button')
    const loaded = await images.evaluateAll(
      (items) => items.filter((i) => (i as HTMLImageElement).naturalWidth > 0).length,
    )
    expect(loaded).toBeLessThan((await images.count()) / 2)
    await images.first().click()
    const viewer = page.getByRole('dialog', { name: '图片查看器' })
    await expect(viewer).toBeVisible()
    await byName(page, '下一张').click()
    await byName(page, '放大').click()
    await expect(viewer).toContainText('2×')
    await page.keyboard.press('Escape')
    await expect(viewer).not.toBeVisible()
  })
  test('实验室的深链接、换题和重置', async ({ page }) => {
    await page.goto('labs/?lab=boot')
    const dialog = page.getByRole('dialog', { name: '互动实验室' })
    await expect(dialog).toContainText('5.20 s')
    await dialog.getByRole('slider').fill('800')
    await expect(dialog).toContainText('节省 340 ms')
    await byName(page, '恢复初始值').click()
    await expect(dialog).toContainText('5.20 s')
    await byName(page, '下一个实验').click()
    await expect(dialog).toContainText('delay 挂起')
    await expect(page).toHaveURL(/lab=coroutine/)
    await byName(page, '关闭实验').click()
    await expect(page).toHaveURL(/labs\/$/)
    await byName(page, '项目实践').click()
    await page.locator('.lab-grid-links a').filter({ hasText: 'TS 包解析' }).click()
    await byName(page, '仅适配').click()
    await expect(dialog).toContainText('0 B')
    await dialog.getByText('阅读原文').click()
    await expect(page).toHaveURL(/#lab$/)
    await expect(page.locator('.packet-lab')).toBeInViewport()
  })
})

test('所有实验都能按顺序打开，窄屏弹窗没有横向溢出', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('labs/')
  const entries = page.locator('.lab-grid-links > a')
  const count = await entries.count()
  expect(count).toBeGreaterThanOrEqual(20)
  const popup = page.locator('.lab-popup[open]')
  await entries.first().click()
  for (let i = 0; i < count; i++) {
    await expect(popup.locator('.switcher strong')).toContainText(`${i + 1}/${count}`)
    await expect(popup.locator('.lab-viewport > :is(figure,section)')).toBeVisible()
    const overflow = await popup
      .locator('.lab-viewport')
      .evaluate((el) => el.scrollWidth - el.clientWidth)
    expect(overflow, '实验 ' + (i + 1)).toBeLessThanOrEqual(1)
    if (i < count - 1) await byName(page, '下一个实验').click()
  }
  await page.keyboard.press('Escape')
  await expect(popup).not.toBeVisible()
})
