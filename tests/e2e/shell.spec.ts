import { expect, test, type Page } from '@playwright/test'

const base = '/gift-escape-game/'
const fixtures = base + 'fixtures.html'

async function solveAtrium(page: Page) {
  await page.getByRole('button', { name: 'Bench', exact: true }).click()
  await page.getByRole('button', { name: 'Brass token' }).click()
  await page.getByRole('button', { name: 'Brass panel' }).click()
  await expect(page.getByRole('button', { name: 'Continue' })).toBeEnabled()
}

async function seedPhaseZeroSave(page: Page, zoneId: string) {
  await page.evaluate(zoneId => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('docteur-offenstat', 1)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const database = open.result
      const transaction = database.transaction('saves', 'readwrite')
      transaction.objectStore('saves').put({
        revision: 1, schema: 2, snapshot: { zoneId, checkpoint: 3 },
      }, 'current')
      transaction.onabort = () => { database.close(); reject(transaction.error) }
      transaction.oncomplete = () => { database.close(); resolve() }
    }
  }), zoneId)
}

test('serves the installable shell and resumes offline under the Pages prefix', async ({ page, context, request }) => {
  await page.goto(fixtures)
  await expect(page.getByRole('heading', { name: 'Fixture Atrium' })).toBeVisible()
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

  await solveAtrium(page)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Desk drawer' }).click()
  await expect(page.getByRole('button', { name: 'Cabinet key' })).toBeVisible()
  await context.setOffline(true)
  await page.close()
  const relaunched = await context.newPage()
  await relaunched.goto(fixtures)
  await expect(relaunched.getByRole('heading', { name: 'Fixture Archive' })).toBeVisible()
  await expect(relaunched.getByText('Checkpoint 1')).toBeVisible()
  await expect(relaunched.getByRole('button', { name: 'Continue' })).toBeDisabled()
  await relaunched.getByRole('button', { name: 'Cabinet key' }).click()
  await relaunched.getByRole('button', { name: 'Cabinet', exact: true }).click()
  await relaunched.getByRole('button', { name: 'Continue' }).click()
  await expect(relaunched.getByRole('heading', { name: 'Fixture Reveal' })).toBeVisible()
  await expect(relaunched.getByRole('button', { name: 'Continue' })).toHaveCount(0)
})

test('copies progress between independent storage contexts and rejects invalid replacements', async ({ page, browser }) => {
  await page.goto(fixtures)
  await solveAtrium(page)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Desk drawer' }).click()
  await expect(page.getByRole('button', { name: 'Cabinet key' })).toBeVisible()
  await page.getByRole('button', { name: 'Export save' }).click()
  const code = await page.getByRole('textbox', { name: 'Exported save code' }).inputValue()

  const clean = await browser.newContext()
  try {
    const target = await clean.newPage()
    await target.goto(new URL(fixtures, page.url()).href)
    await expect(target.getByRole('heading', { name: 'Fixture Atrium' })).toBeVisible()
    await target.getByRole('textbox', { name: 'Import save code' }).fill(code)
    await target.getByRole('button', { name: 'Import and replace' }).click()
    await expect(target.getByRole('heading', { name: 'Fixture Archive' })).toBeVisible()
    await expect(target.getByRole('button', { name: 'Cabinet key' })).toBeVisible()
    await target.getByRole('textbox', { name: 'Import save code' }).fill('broken save')
    await target.getByRole('button', { name: 'Import and replace' }).click()
    await expect(target.getByRole('status')).toContainText('Invalid save code')
    await target.reload()
    await expect(target.getByRole('heading', { name: 'Fixture Archive' })).toBeVisible()
    await expect(target.getByRole('button', { name: 'Cabinet key' })).toBeVisible()
  } finally {
    await clean.close()
  }
})

test('shows recovery for a removed zone and keeps its original save across reloads', async ({ page }) => {
  await page.goto(fixtures)
  await expect(page.getByRole('heading', { name: 'Fixture Atrium' })).toBeVisible()
  await page.getByRole('button', { name: 'Export save' }).click()
  const replacement = await page.getByRole('textbox', { name: 'Exported save code' }).inputValue()

  await seedPhaseZeroSave(page, 'removed-fixture')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Save recovery' })).toBeVisible()
  await expect(page.getByRole('status')).toContainText('removed-fixture')
  await page.getByRole('button', { name: 'Export save' }).click()
  const exported = page.getByRole('textbox', { name: 'Exported save code' })
  await expect(exported).not.toHaveValue('')
  const original = await exported.inputValue()
  await page.reload()
  await page.getByRole('button', { name: 'Export save' }).click()
  await expect(exported).toHaveValue(original)

  await page.getByRole('textbox', { name: 'Import save code' }).fill(replacement)
  await page.getByRole('button', { name: 'Import and replace' }).click()
  await expect(page.getByRole('heading', { name: 'Fixture Atrium' })).toBeVisible()
})

test('renders hotspot feedback, ordered hints, item use and solved progress after a reload', async ({ page }) => {
  await page.goto(fixtures)
  const panel = page.getByRole('button', { name: 'Brass panel' })
  const bench = page.getByRole('button', { name: 'Bench', exact: true })
  const token = page.getByRole('button', { name: 'Brass token' })
  const hint = page.getByRole('button', { name: 'Reveal hint', exact: true })
  const next = page.getByRole('button', { name: 'Continue' })
  const status = page.getByRole('status')

  await expect(next).toBeDisabled()
  await panel.click()
  await expect(status).toContainText('narrow slot')
  await hint.click()
  await expect(page.getByText('Look for something small enough to fit in the panel.')).toBeVisible()
  await hint.click()
  await expect(page.getByText('Check the bench, then use the brass token on the panel.')).toBeVisible()
  await expect(hint).toBeDisabled()

  await bench.click()
  await token.click()
  await expect(token).toHaveAttribute('aria-pressed', 'true')
  await bench.click()
  await expect(status).toContainText('doesn’t fit')
  await expect(token).toBeVisible()
  await expect(next).toBeDisabled()

  await page.reload()
  await expect(hint).toBeDisabled()
  await expect(token).toHaveAttribute('aria-pressed', 'false')
  await token.click()
  await panel.click()
  await expect(next).toBeEnabled()

  await page.reload()
  await expect(page.getByText('The token turns in the slot and the passage opens.')).toBeVisible()
  await expect(token).toBeHidden()
  await expect(next).toBeEnabled()
  await next.click()
  await expect(page.getByRole('heading', { name: 'Fixture Archive' })).toBeVisible()
  await expect(next).toBeDisabled()
})

test('opens a Phase 0 checkpoint after the Pages path changes and continues through gameplay', async ({ page }) => {
  await page.goto(fixtures)
  await expect(page.getByRole('heading', { name: 'Fixture Atrium' })).toBeVisible()
  const previousURL = '/ariel_game/fixtures.html'
  await page.route('**' + previousURL, route =>
    route.fulfill({ contentType: 'text/html', body: '<title>Previous game URL</title>' }),
  )
  await page.goto(previousURL)
  await seedPhaseZeroSave(page, 'archive')

  await page.goto(fixtures)
  await expect(page.getByRole('heading', { name: 'Fixture Archive' })).toBeVisible()
  await expect(page.getByText('Checkpoint 3')).toBeVisible()
  const next = page.getByRole('button', { name: 'Continue' })
  await expect(next).toBeDisabled()

  await page.getByRole('button', { name: 'Desk drawer' }).click()
  await page.getByRole('button', { name: 'Cabinet key' }).click()
  await expect(page.getByText('Checkpoint 4')).toBeVisible()
  await page.getByRole('button', { name: 'Cabinet', exact: true }).click()
  await next.click()
  await expect(page.getByRole('heading', { name: 'Fixture Reveal' })).toBeVisible()
})
