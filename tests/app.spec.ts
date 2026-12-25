import { test, expect, type Page } from '@playwright/test'
import Excel from 'exceljs'
import { readFileSync } from 'node:fs'
const errors: string[] = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Executive Overview' })).toBeVisible()
})
test.afterEach(() => expect(errors).toEqual([]))
const click = (p: Page, name: string) =>
  p.getByRole('button', { name, exact: true }).first().click({ timeout: 5000 })
const nav = (p: Page, name: string) =>
  p.locator('aside').getByTitle(name, { exact: true }).click({ timeout: 5000 })
const snap = async (p: Page, name: string) => {
  await p.waitForTimeout(360)
  await p.screenshot({ path: 'test-results/' + name + '.png', fullPage: true })
}
const download = async (p: Page, name: string) => {
  const getting = p.waitForEvent('download', { timeout: 15000 })
  await click(p, name)
  return (await getting).path()
}
async function upload(p: Page, file: any) {
  await click(p, 'Upload data')
  await p.locator('input[type=file]').setInputFiles(file)
  await click(p, 'Continue to mapping')
  await click(p, 'Run quality check')
  await click(p, 'Preview impact')
}
test('all pages, working periods, responsive layouts, search, guide', async ({ page: p }) => {
  await expect(p.locator('.kpis')).toContainText('€184,000')
  for (const w of [1440, 1920, 1280, 1024, 390]) {
    await p.setViewportSize({ width: w, height: 960 })
    await snap(p, 'overview-' + w)
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w)
    console.log(
      'Table width',
      w,
      await p.locator('.departmentPanel .scroll').evaluate((e) => [e.scrollWidth, e.clientWidth]),
    )
  }
  await p.setViewportSize({ width: 1440, height: 960 })
  for (const btn of await p.locator('nav button').all()) {
    let name = (await btn.getAttribute('title'))!
    await btn.click()
    await expect(p.locator('h1')).toHaveText(name)
    await snap(p, name.replaceAll(' ', '-'))
  }
  await nav(p, 'Executive Overview')
  await p.locator('.period summary').click()
  await click(p, 'Previous month')
  await expect(p.locator('.kpis')).toContainText('€964,000')
  await p.locator('.period summary').click()
  await click(p, 'Quarter')
  await p.locator('.period summary').click()
  await click(p, 'Year')
  await p.locator('.period summary').click()
  await click(p, 'Custom date range')
  await p.getByLabel('Start date').fill('2019-01-01')
  await p.getByLabel('End date').fill('2019-01-31')
  await click(p, 'Apply range')
  await expect(p.getByText('No records in this period')).toBeVisible()
  await p.locator('.period summary').click()
  await click(p, 'Latest complete month')
  await p.keyboard.press('Control+k')
  await p.locator('dialog input').fill('Channel')
  await p.locator('.results button').first().click()
  await click(p, 'Guided demo')
  await click(p, 'Next')
  await click(p, 'End demo')
  await click(p, 'Collapse sidebar')
})
test('investigation path, source records, review, actions', async ({ page: p }) => {
  await click(p, 'Investigate')
  await expect(p.locator('.crumbs')).toContainText('Technical Validation')
  await snap(p, 'auto')
  await expect(p.locator('.explorerGrid')).toContainText('Underlying records · 30')
  await click(p, 'Italy')
  await click(p, 'Table')
  await snap(p, 'table')
  await click(p, 'Filters & dimensions')
  await p.getByLabel('Market', { exact: true }).first().selectOption('Spain')
  await click(p, 'Clear filters')
  await p.locator('summary').filter({ hasText: 'Saved views' }).click()
  await click(p, 'Save current view')
  await p.getByLabel('View name').fill('Weekly revenue')
  await click(p, 'Save view')
  await nav(p, 'Executive Overview')
  await p.locator('.alertRow').nth(1).click()
  await snap(p, 'finding')
  await click(p, 'View sources')
  await expect(p.locator('dialog')).toContainText('Missing API documentation')
  await snap(p, 'evidence')
  await p.keyboard.press('Escape')
  for (const name of [
    'Evidence',
    'Affected Records',
    'Dependencies',
    'Actions',
    'Timeline',
    'Overview',
  ]) {
    await click(p, name)
    await snap(p, 'issue-' + name.replace(' ', '-'))
    if (name === 'Dependencies') {
      await p.locator('.chain').first().click()
      await expect(p.locator('dialog')).toContainText('Shared identifiers or named dependency')
      await p.keyboard.press('Escape')
      await click(p, 'Table')
    }
  }
  await click(p, 'Agree')
  await expect(p.locator('main')).toContainText('Agreed')
  await click(p, 'Correct or add context')
  await p.getByLabel('Context', { exact: true }).fill('Reviewed in test')
  await click(p, 'Save changes')
  await click(p, 'Assign')
  await p.getByLabel('Investigation owner').selectOption({ index: 2 })
  await click(p, 'Save changes')
  await click(p, 'Mark resolved')
  await click(p, 'Reopen')
  await click(p, 'Create action')
  await p.getByLabel('Action title').fill('Check POS guide')
  await p.getByLabel('Add comment').fill('Confirm publication')
  await snap(p, 'action-form')
  await p.locator('dialog').getByRole('button', { name: 'Create action' }).click()
  await expect(p.locator('dialog')).not.toBeVisible()
  await nav(p, 'Action Center')
  await expect(p.locator('table')).toContainText('Check POS guide')
  await click(p, 'Complete')
  await click(p, 'Reopen')
  await click(p, 'Kanban')
  await snap(p, 'board')
  await p.reload()
  await expect(p.locator('main')).toContainText('Check POS guide')
})
test('download reports and inspect files', async ({ page: p }) => {
  await click(p, 'Generate report')
  await snap(p, 'preview')
  const pdf = await download(p, 'Download PDF')
  expect(readFileSync(pdf).toString('ascii', 0, 4)).toBe('%PDF')
  const workbook = new Excel.Workbook()
  await workbook.xlsx.readFile(await download(p, 'Excel'))
  expect(workbook.getWorksheet('Source records')!.rowCount).toBeGreaterThan(300)
  expect(readFileSync(await download(p, 'CSV'), 'utf8')).toContain('Opportunity_ID')
  for (let i = 1; i < 6; i++) await p.getByLabel('Report type').selectOption(String(i))
})
test('real Excel update, persistence, rollback, invalid files, duplicate detection', async ({
  page: p,
}) => {
  await nav(p, 'Template Library')
  const btn = p.getByTitle('Sales_Updated.xlsx')
  const [f] = await Promise.all([p.waitForEvent('download'), btn.click()])
  const file = {
    name: f.suggestedFilename(),
    mimeType: 'application/octet-stream',
    buffer: readFileSync(await f.path()),
  }
  await upload(p, file)
  await snap(p, 'impact')
  await expect(p.locator('main')).toContainText('€990,000')
  await click(p, 'Confirm import')
  await expect(p.locator('main')).toContainText('Import complete')
  await snap(p, 'result')
  await click(p, 'View performance')
  await p.reload()
  await expect(p.locator('.kpis')).toContainText('€990,000')
  await upload(p, file)
  await p.getByLabel('Import mode').selectOption('Append')
  await expect(p.getByText(/No new records/)).toBeVisible()
  await nav(p, 'Data Imports')
  await click(p, 'Undo import')
  await click(p, 'Confirm undo')
  await expect(p.locator('main')).toContainText('Undone')
  await nav(p, 'Executive Overview')
  await expect(p.locator('.kpis')).toContainText('€900,000')
  await click(p, 'Upload data')
  await p
    .locator('[type=file]')
    .setInputFiles({
      name: 'invalid.xlsx',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from('bad'),
    })
  await expect(p.getByRole('alert')).toBeVisible()
})
test('populate blank template, use empty workspace, import custom CSV and undo', async ({ page: p }) => {
  await nav(p, 'Template Library')
  const [file] = await Promise.all([
    p.waitForEvent('download'),
    p.getByTitle('Sales blank Excel').click(),
  ])
  const w = new Excel.Workbook()
  await w.xlsx.readFile(await file.path())
  const data = w.getWorksheet('Data Entry')!
  const period = String(w.getWorksheet('Example Records')!.getCell('D2').value)
  data.addRow([
    'ALT-1',
    'C1',
    'Acme',
    period,
    'Services',
    'France',
    'Retailers',
    'Core Platform',
    'Pierre',
    49321,
    'EUR',
    '',
    '',
    '',
    'Closed Won',
    '',
    'Won',
  ])
  w.getWorksheet('Targets')!.addRow(['T-1', period, 'Services', 'France', 'Revenue', 90000, 'EUR'])
  await p.locator('.org summary').click()
  await click(p, 'My workspace')
  await expect(p.getByText('Your workspace is ready')).toBeVisible()
  await upload(p, {
    name: 'alternative.xlsx',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from(await w.xlsx.writeBuffer()),
  })
  await click(p, 'Confirm import')
  await click(p, 'View performance')
  await expect(p.locator('.kpis')).toContainText('€49,321')
  await expect(p.locator('.attention')).toContainText('France')
  await upload(p, {
    name: 'custom.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      'Deal ID;Period;Business Vertical;Country;Revenue;Status;Currency;Close Date\nFR-12;' +
        period +
        ';Services;France;1.234,50;Won;EUR;01.' +
        period.slice(5) +
        '.' +
        period.slice(0, 4),
    ),
  })
  await click(p, 'Confirm import')
  await click(p, 'View performance')
  await expect(p.locator('.kpis')).toContainText('€50,555.5')
})
test('chart drill-in, table controls, navigation menus, template rejection and reset', async ({
  page: p,
}) => {
  await p.locator('.waterfall .bar').nth(3).click()
  await expect(p.locator('dialog')).toContainText('Channel Partnerships')
  await p.keyboard.press('Escape')
  await p.locator('.chartPanel summary').click()
  await click(p, 'Show as table')
  await expect(p.locator('.chartPanel')).toContainText('€120,000')
  await p.locator('.chartPanel summary').click()
  await click(p, 'Show waterfall')
  await p.locator('.kpi').first().click()
  await expect(p.locator('dialog')).toContainText('Calculation')
  await p.keyboard.press('Escape')
  await p.getByTitle('Search departments').click()
  await p.getByPlaceholder('Find department').fill('sales')
  await expect(p.locator('.departmentPanel tbody tr')).toHaveCount(1)
  await p.getByPlaceholder('Find department').fill('')
  await p.locator('.departmentPanel summary').click()
  await click(p, 'At risk')
  await p.locator('.departmentPanel th').first().click()
  await p.locator('.departmentPanel .dept').first().click()
  await expect(p.getByText('Department records')).toBeVisible()
  await p.locator('.profile summary').click()
  await click(p, 'Activity history')
  await p.locator('.bell').click()
  await p.locator('.bell+.popover button').first().click()
  await expect(p.getByText('Business finding')).toBeVisible()
  await nav(p, 'Template Library')
  const [f] = await Promise.all([
    p.waitForEvent('download'),
    p.getByTitle('Sales_Data_Quality_Issues.xlsx').click(),
  ])
  await click(p, 'Upload data')
  await snap(p, 'upload')
  await p
    .locator('input[type=file]')
    .setInputFiles({
      name: f.suggestedFilename(),
      mimeType: 'application/octet-stream',
      buffer: readFileSync(await f.path()),
    })
  await click(p, 'Continue to mapping')
  await snap(p, 'mapping')
  await click(p, 'Run quality check')
  await expect(p.getByText('Missing Market')).toBeVisible()
  await snap(p, 'quality')
  expect(readFileSync(await download(p, 'Download issues'), 'utf8')).toContain('Duplicate')
  await nav(p, 'Settings')
  await click(p, 'Reset demo workspace')
  await p.locator('dialog').getByRole('button', { name: 'Reset demo workspace' }).click()
  await expect(p.locator('.kpis')).toContainText('€900,000')
})
