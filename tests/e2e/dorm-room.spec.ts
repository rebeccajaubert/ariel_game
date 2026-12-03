import { expect, test } from '@playwright/test'

test('Ariel cues the wardrobe in the Dorm Room opening', async ({ page, context, request }) => {
  await page.goto('/ariel_game/')
  const manifestURL = await page.locator('link[rel="manifest"]').evaluate((link: HTMLLinkElement) => link.href)
  const manifest = await (await request.get(manifestURL)).json()
  expect(manifest.short_name).toBe('Docteur X')
  expect(manifest.display).toBe('standalone')
  expect(new URL(manifest.start_url, manifestURL).href).toBe(page.url())

  const wardrobe = page.getByRole('button', { name: 'Open wardrobe' })
  const menu = page.getByRole('dialog', { name: 'Wardrobe' })
  await expect(page.getByText('I should get dressed. I have class soon.')).toBeVisible()
  await expect(page.locator('.wardrobe-arrow')).toBeVisible()
  await expect(page.getByAltText('Ariel')).toBeHidden()
  for (const image of await page.locator('.room img').all()) {
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0)
  }

  await wardrobe.click()
  await expect(menu).toBeVisible()
  await expect(menu.getByAltText('Ariel')).toBeVisible()
  await menu.getByRole('button', { name: 'Close wardrobe' }).click()
  await expect(menu).toBeHidden()
  await expect(page.getByAltText('Ariel')).toBeHidden()
  await expect(wardrobe).toBeFocused()

  await page.goto('/ariel_game/dorm-room.html')
  await expect(page).toHaveURL(new URL('/ariel_game/', page.url()).href)
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(wardrobe).toBeVisible()
  await page.getByRole('link', { name: 'Fixture saves' }).click()
  await expect(page.getByRole('heading', { name: 'Fixture Atrium' })).toBeVisible()
})
