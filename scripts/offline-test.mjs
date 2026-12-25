import { chromium, expect } from '@playwright/test'

import { existsSync } from 'node:fs'
const browser = await chromium.launch({
  executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
})
try {
  const context = await browser.newContext({ offline: true })
  const page = await context.newPage()
  const errors = []
  page.on('requestfailed', (r) => console.log('FAILED', r.url().slice(0, 125)))
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('http://127.0.0.1:4179/', (r) =>
    r.fulfill({ path: 'offline/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:4179/')
  const click = (name) =>
    page.getByRole('button', { name, exact: true }).first().click({ timeout: 6000 })
  await expect(page.locator('.kpis')).toContainText('€900,000')
  await click('Upload data')
  await page.locator('[type=file]').setInputFiles('examples/imports/Sales_Updated.xlsx')
  for (const action of [
    'Continue to mapping',
    'Run quality check',
    'Preview impact',
    'Confirm import',
    'View performance',
  ])
    await click(action)
  await page.reload()
  await expect(page.locator('.kpis')).toContainText('€990,000')
  await click('Generate report')
  const [file] = await Promise.all([
    page.waitForEvent('download', { timeout: 10000 }),
    click('Download PDF'),
  ])
  console.log('Offline report', file.suggestedFilename())
  await page.locator('aside').getByTitle('Settings').click()
  await click('Reset demo workspace')
  await page.locator('dialog').getByRole('button', { name: 'Reset demo workspace' }).click()
  await expect(page.locator('.kpis')).toContainText('€900,000')
  await page.locator('.org summary').click()
  await page.getByText('Archive ·', { exact: false }).first().click()
  await expect(page.locator('.kpis')).toContainText('€990,000')
  expect(errors).toEqual([])
  console.log('Verified offline upload, persistence, PDF, reset and recoverable archive')
} finally {
  await browser.close()
}
