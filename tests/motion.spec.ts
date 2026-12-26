import { expect, test, type Locator, type Page } from '@playwright/test'

const chapter = 'ai/video/'
const button = (scope: Page | Locator, name: string) =>
  scope.getByRole('button', { name, exact: true })
async function range(scope: Locator, label: string, value: number) {
  const field = scope.getByRole('slider', { name: label, exact: true })
  await field.evaluate((e, n) => {
    const el = e as HTMLInputElement
    el.value = String(n)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, value)
}

test('统一入口先放短片，首次直接跳到 F770 也能暂停在落爪', async ({ page }) => {
  await page.goto('ai/vibe-motion.html')
  await expect(page.locator('.book-list .book-row')).toHaveCount(7)
  const film = page.locator('.film')
  await expect(film).toBeInViewport()
  const video = film.locator('video')
  await expect(video).toHaveAttribute('preload', 'none')
  await expect(video).toHaveAttribute('src', '/suzhe_blog/ai-video/almost.mp4')
  await film.getByText('落爪', { exact: false }).click()
  await expect
    .poll(() =>
      video.evaluate(
        (v: HTMLVideoElement) =>
          v.readyState >= 2 && !v.seeking && v.paused && Math.floor(v.currentTime * 60),
      ),
    )
    .toBe(770)
  await video.evaluate((v: HTMLVideoElement) => {
    v.textTracks[0].mode = 'showing'
  })
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.textTracks[0].activeCues?.length))
    .toBe(1)
  await button(film, '全屏观看').click()
  await expect
    .poll(() =>
      page.evaluate(
        () => !!document.fullscreenElement || !!document.querySelector('.player.theatre'),
      ),
    )
    .toBe(true)
  if (await page.evaluate(() => !!document.fullscreenElement))
    await page.evaluate(() => document.exitFullscreen())
  else await button(film, '退出全屏').click()
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => Math.floor(v.currentTime * 60)))
    .toBe(770)
  await page.locator('.book-row').first().click()
  await expect(page.locator('.language-py code')).toContainText(
    'encoder.stdin.write(draw(frame).tobytes())',
  )
  await expect(page.locator('a[download="first.py"]')).toHaveAttribute(
    'href',
    '/suzhe_blog/ai-video/first.py',
  )
  await page.goBack()
  await expect(page.locator('.film video')).toHaveJSProperty('paused', true)
})

test('AI 专栏和实验室都能到达同一章，时间轴按秒换算', async ({ page }) => {
  await page.goto('ai/')
  const gallery = page.locator('.lab-gallery')
  await button(gallery, 'AI 视频创作').click()
  await expect(gallery.locator('.lab-grid-links a')).toHaveCount(6)
  await gallery.getByText('时间轴', { exact: true }).click()
  const lab = page.locator('.lab-popup .landing-lab')
  const hit = lab.getByRole('slider', { name: '落爪关键帧' })
  await expect(hit).toHaveAttribute('aria-valuenow', '60')
  await hit.press('ArrowRight')
  await expect(lab.locator('.motion-code')).toContainText('hit = 61')
  await lab.getByLabel('帧率').selectOption('24')
  await expect(lab.locator('.motion-code')).toContainText('fps = 24')
  await expect(lab.locator('.motion-code')).toContainText('hit = 24')
  await button(lab, '下一帧').click()
  await expect(lab.locator('.motion-stamp')).toContainText('F025')
  await lab.getByLabel('帧率').selectOption('60')
  await range(lab, '当前帧', 89)
  for (const rate of ['24', '30', '60']) await lab.getByLabel('帧率').selectOption(rate)
  await expect(lab.locator('.motion-stamp')).toContainText('F089')
  await page.getByRole('link', { name: '阅读原文' }).click()
  await expect(page).toHaveURL(/02-score\.html#timeline$/)
  await expect(page.locator('#timeline')).toBeInViewport()
  await button(page.locator('.score-map'), 'F770').click()
  await expect(page.locator('.score-map .motion-status')).toContainText('23 帧')
})

test('缓存记录与三维投影分开读，切换摄像机能保留图层修改', async ({ page }) => {
  await page.goto(chapter + '03-render.html#layers')
  const layers = page.locator('.layers-lab')
  await expect(layers.locator('.viewport')).toHaveAttribute('data-renderer', /3d|2d/)
  await button(layers, '片名').click()
  await layers.getByLabel('显示片名').uncheck()
  await button(layers, '摄像机').click()
  await expect(layers.locator('.motion-code')).toContainText('visible = false')
  await button(layers, '恢复初始值').click()
  await expect(layers.getByLabel('显示发条鼠')).toBeChecked()
  const view = page.locator('.frame-probe')
  await view.scrollIntoViewIfNeeded()
  await expect(view.locator('.readouts')).toContainText('-3.1800')
  await expect(view).toContainText('18.20%')
  await button(view, 'F775').click()
  await expect(view).toContainText('12.78%')
  await button(view, 'F578').click()
  await range(view, '快门采样', 0)
  await expect(view.locator('.motion-status')).toContainText('578.0000')
})

test('无 WebGL 时可以调构图、对焦和运动，不依赖额外的三维脚本', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      ...args: unknown[]
    ) {
      return kind.startsWith('webgl') ? null : Reflect.apply(original, this, [kind, ...args])
    } as typeof original
  })
  await page.goto(chapter + '05-camera.html#camera')
  const lab = page.locator('.camera-lab')
  await expect(lab.locator('.viewport')).toHaveAttribute('data-renderer', '2d')
  await expect(lab).toContainText('二维示意图')
  const height = lab.locator('.motion-status b').last()
  const initial = await height.textContent()
  await range(lab, '当前帧', 89)
  await expect(height).not.toHaveText(initial!)
  await lab.getByText('维持取景高度', { exact: true }).check()
  await expect(height).toHaveText(initial!)
  await button(lab, '环绕').click()
  await range(lab, '主体大小', 1.5)
  await button(lab, '对焦到当前鼠身').click()
  await expect(lab.getByRole('slider', { name: '光圈强度' })).toHaveValue('8')
})

test('缓动可编辑，离开画面即暂停。三版影片共用一条播放时钟', async ({ page }) => {
  await page.goto(chapter + '04-motion.html#easing')
  const easing = page.locator('.ease-lab')
  await easing.scrollIntoViewIfNeeded()
  await range(easing, '控制点 1 x', 0.68)
  await expect(easing.locator('.motion-code')).toContainText('0.68')
  await button(easing, '播放').click()
  await expect(button(easing, '暂停')).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect(button(easing, '播放')).toBeVisible()
  await page.goto(chapter + '06-review.html#compare')
  const compare = page.locator('.compare-lab')
  await expect(compare.getByRole('slider', { name: '画面对比分割线' })).toBeVisible()
  await button(compare, '星环翻身').click()
  await expect(button(compare, '下一帧')).toBeEnabled()
  await button(compare, '并排').click()
  await expect(compare.locator('canvas')).toHaveCount(2)
  const paired = async () =>
    compare.locator('.panels').evaluate((el) => {
      const box = el.getBoundingClientRect()
      const [a, b] = [...el.querySelectorAll('canvas')].map((node) => node.getBoundingClientRect())
      const inside = [a, b].every(
        (r) =>
          r.x >= box.x - 1 &&
          r.y >= box.y - 1 &&
          r.right <= box.right + 1 &&
          r.bottom <= box.bottom + 1 &&
          Math.abs(r.width / r.height - 16 / 9) < 0.02,
      )
      if (!inside) return 'clipped'
      return a.right <= b.x + 1 ? 'horizontal' : a.bottom <= b.y + 1 ? 'vertical' : 'overlap'
    })
  await expect.poll(paired).toBe('horizontal')
  await page.setViewportSize({ width: 320, height: 740 })
  await expect.poll(paired).toBe('vertical')
  await expect(compare.locator('video')).toHaveCount(1)
  await compare.getByLabel('对比版本').selectOption('2')
  await button(compare, '下一帧').click()
  await expect(compare.locator('.motion-stamp')).toContainText('F421')
  await expect(compare.locator('.captions')).toContainText('第二版')
  const shutter = page.locator('.shutter-study')
  await shutter.locator('.shutters button').last().click()
  await expect(shutter.locator('.detail')).toHaveCSS('background-size', '200% 200%')
  await expect(shutter.locator('.detail')).toHaveCSS('background-position', '100% 100%')
})

test('窄屏深色片尾能改字、导入和导出，验收清单在刷新后可继续', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('labs/?lab=motion-studio')
  const lab = page.locator('.card-lab')
  await lab.getByRole('textbox', { name: '标题', exact: true }).fill('Almost!')
  await lab.getByLabel('入场顺序').selectOption('title')
  const config = await lab.locator('.motion-code').innerText()
  expect(JSON.parse(config).title).toBe('Almost!')
  await button(lab, '恢复初始值').click()
  await button(lab, '导入配置').click()
  await lab.getByLabel('粘贴片尾配置').fill(config)
  await button(lab, '应用配置').click()
  await expect(lab.getByRole('textbox', { name: '标题', exact: true })).toHaveValue('Almost!')
  await button(lab, '导出 PNG').click()
  await expect(lab.getByRole('link', { name: '下载 PNG' })).toHaveAttribute(
    'download',
    'almost-card.png',
  )
  await page.keyboard.press('Escape')
  await page.goto(chapter + '07-studio.html#delivery')
  const list = page.locator('.delivery')
  await list.getByRole('checkbox').first().check()
  await page.reload()
  await expect(list.getByRole('checkbox').first()).toBeChecked()
  await button(list, '清空勾选').click()
  await expect(list.locator('progress')).toHaveAttribute('value', '0')
})
