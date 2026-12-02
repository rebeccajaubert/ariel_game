import { expect, test } from '@playwright/test'

const base = '/ariel_game/'

test('serves the installable shell and resumes offline under the Pages prefix', async ({ page, context, request }) => {
  await page.goto(base)
  await expect(page.getByRole('heading', { name: 'Fixture Atrium' })).toBeVisible()
  const manifestURL = await page.locator('link[rel=manifest]').evaluate((link: HTMLLinkElement) => link.href)
  expect(new URL(manifestURL).pathname).toBe(base + 'manifest.webmanifest')
  const response = await request.get(manifestURL)
  expect(response.ok()).toBeTruthy()
  const manifest = await response.json()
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
  expect(new URL(touchIcon).pathname).toBe(base + 'icon-180.png')
  expect((await request.get(touchIcon)).headers()['content-type']).toContain('image/png')

  expect(await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready
    return [new URL(registration.scope).pathname, new URL(registration.active!.scriptURL).pathname]
  })).toEqual([base, base + 'sw.js'])
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)

  await page.getByRole('button', { name: 'Next fixture zone' }).click()
  await page.getByRole('button', { name: 'Save checkpoint' }).click()
  await expect(page.getByText('Checkpoint 1')).toBeVisible()
  await context.setOffline(true)
  await page.close()
  const relaunched = await context.newPage()
  await relaunched.goto(base)
  await expect(relaunched.getByRole('heading', { name: 'Fixture Archive' })).toBeVisible()
  await expect(relaunched.getByText('Checkpoint 1')).toBeVisible()
  await relaunched.getByRole('button', { name: 'Next fixture zone' }).click()
  await expect(relaunched.getByRole('heading', { name: 'Fixture Reveal' })).toBeVisible()
  await expect(relaunched.getByRole('button', { name: 'Next fixture zone' })).toBeDisabled()
})

test('copies progress between independent storage contexts and rejects invalid replacements', async ({ page, browser }) => {
  await page.goto(base)
  await page.getByRole('button', { name: 'Next fixture zone' }).click()
  await page.getByRole('button', { name: 'Save checkpoint' }).click()
  await expect(page.getByText('Checkpoint 1')).toBeVisible()
  await page.getByRole('button', { name: 'Export save' }).click()
  const code = await page.getByRole('textbox', { name: 'Exported save code' }).inputValue()

  const clean = await browser.newContext()
  try {
    const target = await clean.newPage()
    await target.goto(new URL(base, page.url()).href)
    await expect(target.getByRole('heading', { name: 'Fixture Atrium' })).toBeVisible()
    await target.getByRole('textbox', { name: 'Import save code' }).fill(code)
    await target.getByRole('button', { name: 'Import and replace' }).click()
    await expect(target.getByRole('heading', { name: 'Fixture Archive' })).toBeVisible()
    await expect(target.getByText('Checkpoint 1')).toBeVisible()
    await target.getByRole('textbox', { name: 'Import save code' }).fill('broken save')
    await target.getByRole('button', { name: 'Import and replace' }).click()
    await expect(target.getByRole('status')).toContainText('Invalid save code')
    await target.reload()
    await expect(target.getByRole('heading', { name: 'Fixture Archive' })).toBeVisible()
    await expect(target.getByText('Checkpoint 1')).toBeVisible()
  } finally {
    await clean.close()
  }
})

test('shows recovery for a removed zone and keeps its original save across reloads', async ({ page }) => {
  await page.goto(base)
  await expect(page.getByRole('heading', { name: 'Fixture Atrium' })).toBeVisible()
  await page.getByRole('button', { name: 'Export save' }).click()
  const replacement = await page.getByRole('textbox', { name: 'Exported save code' }).inputValue()

  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('docteur-offenstat', 1)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const database = open.result
      const transaction = database.transaction('saves', 'readwrite')
      transaction.objectStore('saves').put({
        revision: 1, schema: 2, snapshot: { zoneId: 'removed-fixture', checkpoint: 3 },
      }, 'current')
      transaction.onabort = () => { database.close(); reject(transaction.error) }
      transaction.oncomplete = () => { database.close(); resolve() }
    }
  }))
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
