import { expect, test } from '@playwright/test'

const pages = ['/', '/book', '/book/intro', '/owner/meetings', '/owner/meeting-types']

for (const path of pages) {
  test(`в шапке ${path} справа ссылка «Для владельца» в раздел Владельца`, async ({ page }) => {
    await page.goto(path)
    const banner = page.getByRole('banner')
    const ownerLink = banner.getByRole('link', { name: 'Для владельца' })
    await expect(ownerLink).toHaveAttribute('href', '/owner')

    const logo = banner.getByRole('link', { name: 'Календарь звонков' })
    const ownerBox = await ownerLink.boundingBox()
    const logoBox = await logo.boundingBox()
    expect(ownerBox!.x).toBeGreaterThan(logoBox!.x + logoBox!.width)
  })
}

test.describe('тёмная тема по системной настройке', () => {
  test.use({ colorScheme: 'dark' })

  test('включается, когда система в тёмной теме', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  })
})

test.describe('светлая тема по системной настройке', () => {
  test.use({ colorScheme: 'light' })

  test('остаётся светлой, когда система в светлой теме', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
    await expect(page.locator('html')).toHaveClass(/\blight\b/)
  })
})

for (const path of pages) {
  test(`${path} не обращается к внешним сервисам (шрифты, иконки)`, async ({ page, baseURL }) => {
    const external: string[] = []
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.protocol.startsWith('http') && url.origin !== new URL(baseURL!).origin) {
        external.push(request.url())
      }
    })

    await page.goto(path)
    await page.waitForLoadState('networkidle')
    // Icons are inlined from the local Lucide bundle as data URIs, not fetched at runtime.
    const icon = page.getByRole('banner').locator('.iconify').first()
    await expect(icon).toBeVisible()
    const mask = await icon.evaluate((element) => getComputedStyle(element).maskImage)
    expect(mask).toMatch(/^url\("data:image\/svg\+xml/)

    expect(external).toEqual([])
  })
}
