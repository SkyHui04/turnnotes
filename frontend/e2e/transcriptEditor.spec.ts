import { expect, test } from '@playwright/test'

test('clicking the JTS tilde wraps and retains the speech selection', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Insert line' }).click()
  await page.getByRole('button', { name: 'JTS symbols' }).click()

  const speech = page.getByRole('textbox', { name: 'Segment content for row 1' })
  await speech.fill('before text after')
  await speech.evaluate((textarea: HTMLTextAreaElement) => textarea.setSelectionRange(7, 11))

  await page.getByRole('button', { name: 'Tilde: ~', exact: true }).click()

  await expect(speech).toHaveValue('before ~text~ after')
  await expect(speech).toBeFocused()
  await expect(speech).toHaveJSProperty('selectionStart', 8)
  await expect(speech).toHaveJSProperty('selectionEnd', 12)

  await speech.press('Escape')
  await expect(page.getByRole('cell', { name: 'before ~text~ after', exact: true })).toBeVisible()
})
