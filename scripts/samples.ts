import { mkdirSync, writeFileSync } from 'node:fs'
import { samples, template, readFile } from '../shared/files'
import { generate } from '../shared/seed'
import { departments, rangeFor, tables } from '../shared/model'
import { reportFor } from '../shared/reports'
import { makeReport } from '../shared/exports'
const seed = generate()
const path = 'examples'
for (const name of ['imports', 'reports', 'templates']) mkdirSync(path + '/' + name, { recursive: true })
for (const [i, sample] of samples.entries()) {
  const d = i === 5 ? departments[4] : i === 4 ? 'Product' : 'Sales'
  const bytes = await template(d, true, 'xlsx', seed.anchor, sample)
  writeFileSync(path + '/imports/' + sample, bytes as any)
  console.log(
    sample,
    (await readFile(new File([bytes as any], sample), d)).map((s) => s.rows.length),
  )
}
for (const d of departments)
  for (const filled of [true, false])
    for (const format of ['csv', 'xlsx']) {
      const data = await template(d, filled, format, seed.anchor)
      const ext = format === 'csv' && tables[d].length > 1 ? 'zip' : format
      writeFileSync(
        path + '/templates/' + d.replaceAll(' ', '_') + (filled ? '_Example.' : '_Template.') + ext,
        data as any,
      )
    }
const report = reportFor(seed, rangeFor(seed.anchor), 0)
for (const f of ['xlsx', 'pdf', 'csv']) {
  const b = await makeReport(report, f)
  writeFileSync(path + '/reports/Northstar_Briefing.' + f, typeof b === 'string' ? b : Buffer.from(b))
}
