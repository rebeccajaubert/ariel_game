import { expect, test } from '@playwright/test'

const base = '/gift-escape-game/'

test('keeps the game scene fixed when the page has overflow', async ({ page, isMobile }) => {
  await page.goto(base)
  await expect(page.getByRole('button', { name: 'Ouvrir l’armoire' })).toBeVisible()
  await page.addStyleTag({ content: 'body::after { content: ""; position: absolute; top: 150vh; width: 1px; height: 1px; }' })
  const root = page.locator('html')
  expect(await root.evaluate(element => element.scrollHeight)).toBeGreaterThan(
    await root.evaluate(element => element.clientHeight),
  )
  await expect(root).toHaveCSS('overflow-y', 'hidden')
  await expect(root).toHaveCSS('overscroll-behavior-y', 'none')
  if (!isMobile) await page.mouse.wheel(0, 400)
  await page.keyboard.press('End')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})

test('serves the installable shell and resumes offline under the Pages prefix', async ({ page, context, request }) => {
  await page.goto(base)
  const wardrobe = page.getByRole('button', { name: 'Ouvrir l’armoire' })
  await expect(wardrobe).toBeVisible()
  await expect(page.locator('a[href$="fixtures.html"]')).toHaveCount(0)
  expect((await request.get(base + 'fixtures.html')).status()).toBe(404)
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content', 'My Escape Game')
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('sizes', '180x180')
  const manifestURL = await page.locator('link[rel=manifest]').evaluate((link: HTMLLinkElement) => link.href)
  expect(new URL(manifestURL).pathname).toBe(base + 'manifest.webmanifest')
  const response = await request.get(manifestURL)
  expect(response.ok()).toBeTruthy()
  const manifest = await response.json()
  expect(manifest.name).toBe('My Escape Game')
  expect(manifest.short_name).toBe('My Escape Game')
  expect(manifest.display).toBe('standalone')
  for (const key of ['id', 'start_url', 'scope']) {
    expect(new URL(manifest[key], manifestURL).pathname).toBe(base)
  }
  for (const icon of manifest.icons) {
    const url = new URL(icon.src, manifestURL)
    expect(url.pathname.startsWith(base)).toBeTruthy()
    const asset = await request.get(url.href)
    expect(asset.headers()['content-type']).toContain('image/png')
    const png = await asset.body()
    const size = Number(icon.sizes.split('x')[0])
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size])
  }
  const touchIcon = await page.locator('link[rel=apple-touch-icon]').evaluate((link: HTMLLinkElement) => link.href)
  expect(new URL(touchIcon).pathname).toBe(base + 'my-escape-game-icon-180.png')
  expect((await request.get(touchIcon)).headers()['content-type']).toContain('image/png')

  expect(await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready
    return [new URL(registration.scope).pathname, new URL(registration.active!.scriptURL).pathname]
  })).toEqual([base, base + 'sw.js'])
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)

  await context.setOffline(true)
  await page.close()
  const relaunched = await context.newPage()
  await relaunched.goto(base)
  await expect(relaunched.getByRole('button', { name: 'Ouvrir l’armoire' })).toBeVisible()
})
