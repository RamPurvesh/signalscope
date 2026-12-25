import {
  type Row,
  type State,
  type ImportLog,
  makeRow,
  fields,
  mandatory,
  numeric,
  dropdowns,
  rowKey,
  unique,
  departments,
  stages,
  now,
  today,
  month,
  rangeFor,
} from './model'
export type Sheet = { table: string; headers: string[]; rows: string[][]; name: string }
export type Mapping = Record<string, string>
export type Issue = {
  row: number
  sheet: string
  id: string
  error: string
  blocking: boolean
  input: string[]
}
export type Mode = 'Append' | 'Update existing records' | 'Replace selected reporting period'
const aliases: Mapping = {
  revenue: 'Deal_Value',
  opportunityamount: 'Deal_Value',
  amount: 'Deal_Value',
  dealamount: 'Deal_Value',
  value: 'Deal_Value',
  region: 'Market',
  country: 'Market',
  salesrepresentative: 'Sales_Owner',
  salesrep: 'Sales_Owner',
  reasonfordelay: 'Delay_Reason',
  description: 'Sales_Notes',
  opportunity: 'Opportunity_ID',
  dealid: 'Opportunity_ID',
  businessvertical: 'Vertical',
  period: 'Reporting_Period',
  month: 'Reporting_Period',
  status: 'Deal_Status',
  stage: 'Current_Stage',
  company: 'Account_Name',
  customer: 'Account_Name',
  segment: 'Customer_Segment',
  closedate: 'Actual_Close_Date',
  notes: 'Sales_Notes',
}
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
export const mapKey = (s: Sheet, h: string) => s.name + '::' + h
export function suggest(d: string, t: string, h: string) {
  const list = fields(d, t),
    key = normalize(h)
  const exact = list.find((f) => normalize(f) === key)
  if (exact) return { dest: exact, confidence: 'Exact' }
  const synonym =
    key === 'id' ? list[0] : key === 'owner' ? list.find((x) => x.endsWith('_Owner')) : aliases[key]
  if (synonym && list.includes(synonym)) return { dest: synonym, confidence: 'Alias' }
  const fuzzy = list.find(
    (f) => key.length >= 4 && (normalize(f).includes(key) || key.includes(normalize(f))),
  )
  return { dest: fuzzy || '', confidence: 'Review' }
}
export function mappingFor(d: string, sheets: Sheet[], saved: Mapping = {}) {
  const map: Mapping = {},
    review: string[] = []
  sheets.forEach((s) =>
    s.headers.forEach((h) => {
      const k = mapKey(s, h),
        a = suggest(d, s.table, h)
      map[k] = saved[k] ?? a.dest
      if (saved[k] === undefined && a.confidence === 'Review') review.push(k)
    }),
  )
  return { map, review }
}
export function numberValue(raw: string) {
  let s = raw.trim().replace(/[\s€]/g, '').replace(/EUR/gi, '')
  if (s.includes(',') && s.includes('.'))
    s =
      s.lastIndexOf(',') > s.lastIndexOf('.')
        ? s.replaceAll('.', '').replace(',', '.')
        : s.replaceAll(',', '')
  else if (s.includes(',')) s = s.replace(',', '.')
  return /^[-+]?\d+(\.\d+)?%?$/.test(s) ? Number(s.replace('%', '')) / (s.endsWith('%') ? 100 : 1) : NaN
}
export function dateValue(v: string, period = false) {
  let s = v.trim()
  if (/^\d{1,2}[./]\d{1,2}[./]\d{4}$/.test(s))
    s = s
      .split(/[./]/)
      .reverse()
      .map((x) => x.padStart(2, '0'))
      .join('-')
  if (period && /^\d{4}-\d\d$/.test(s)) s += '-01'
  if (
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s
  )
    return period ? s.slice(0, 7) : s
  return ''
}
export const isDate = (f: string) => f.endsWith('_Date') || f === 'Last_Updated'
export const dangerous = (v: string) => /^[\s\u0000-\u001f]*[=+@\-]/.test(v)
export function validate(state: State, d: string, sheets: Sheet[], map: Mapping, source: string) {
  const issues: Issue[] = [],
    rows: Row[] = [],
    seen = new Set<string>(),
    plans = new Set<string>()
  let duplicates = 0
  const base = state.rows
  const ids = new Set(base.map((r) => r._id))
  const warnings: { r: Row; info: Omit<Issue, 'blocking' | 'error'> }[] = []
  for (const s of sheets) {
    const mapped = s.headers.map((h) => map[mapKey(s, h)] || '')
    const dest = mapped.filter(Boolean)
    if (new Set(dest).size !== dest.length)
      throw Error(
        'Two columns map to the same field on ' + s.name + '. Choose one source for each field.',
      )
    const must = mandatory(d, s.table)
    s.rows.forEach((input, i) => {
      const values: Record<string, any> = {}
      const errs: string[] = [],
        warn: string[] = []
      mapped.forEach((f, j) => {
        const v = String(input[j] ?? '').trim()
        if (!v || !f) return
        if (v.length > 4000 || (dangerous(v) && !numeric.includes(f)))
          errs.push(f + ' contains unsafe or excessive text')
        if (numeric.includes(f)) {
          const n = numberValue(v)
          if (
            !Number.isFinite(n) ||
            Math.abs(n) > 1e12 ||
            n < 0 ||
            (['Probability', 'Adoption_Target'].includes(f) && n > 1)
          )
            errs.push('Invalid ' + f + ' (' + v.slice(0, 25) + ')')
          values[f] = n
        } else if (isDate(f) || f === 'Reporting_Period') {
          const dt = dateValue(v, f === 'Reporting_Period')
          if (!dt) errs.push('Invalid ' + f + ' date')
          else if (
            ![
              'Reporting_Period',
              'Expected_Close_Date',
              'Release_Target_Date',
              'Due_Date',
              'Closing_Date',
            ].includes(f) &&
            dt > today()
          )
            errs.push(f + ' cannot be in the future')
          values[f] = dt
        } else {
          const opts = dropdowns[f],
            clean = f === 'Deal_Status' ? v.replace(/^closed[ -]/i, '') : v
          const accepted = opts?.find((opt) => opt.toLowerCase() === clean.toLowerCase())
          if (opts && !accepted) {
            if (['Market', 'Vertical', 'Product', 'Customer_Segment'].includes(f))
              warn.push('Custom ' + f + ' value: ' + v)
            else errs.push('Unsupported ' + f + ': ' + v)
          }
          values[f] = accepted || v
        }
      })
      for (const f of must) if (values[f] == null || values[f] === '') errs.push('Missing ' + f)
      const v = values
      if (
        (v.Deal_Value != null || v.Actual_Amount != null || (d === 'Sales' && v.Target_Value != null)) &&
        !v.Currency
      )
        warn.push('Currency absent. Values treated as EUR')
      if (v.Qualified_Leads > v.Leads || v.Active_Users > v.Eligible_Users)
        errs.push('Count exceeds eligible population')
      if (
        (v.Deal_Status === 'Open' && (v.Actual_Close_Date || v.Current_Stage?.startsWith('Closed'))) ||
        (v.Deal_Status === 'Won' && v.Current_Stage === 'Closed Lost') ||
        (v.Deal_Status === 'Lost' && v.Current_Stage === 'Closed Won')
      )
        errs.push('Stage conflicts with deal status')
      if (
        v.Actual_Close_Date &&
        v.Reporting_Period &&
        v.Actual_Close_Date.slice(0, 7) !== v.Reporting_Period
      )
        errs.push('Close date conflicts with reporting period')
      for (const [a, b] of [
        ['Created_Date', 'Actual_Close_Date'],
        ['Created_Date', 'Stage_Entered_Date'],
        ['Stage_Entered_Date', 'Actual_Close_Date'],
        ['Stage_Entered_Date', 'Exit_Date'],
        ['Start_Date', 'Completion_Date'],
        ['Opened_Date', 'Resolved_Date'],
        ['Opening_Date', 'Closing_Date'],
      ])
        if (v[a] && v[b] && v[a] > v[b]) errs.push(b + ' precedes ' + a)
      if (v.Metric && v.Metric !== (d === 'Sales' ? 'Revenue' : 'Qualification rate'))
        errs.push('Incorrect metric for ' + d)
      if (d === 'Marketing' && v.Target_Value > 1)
        errs.push('Enter a qualification target as a percentage or fraction')
      const r = makeRow(d, s.table, v, source),
        k = rowKey(r)
      const planKey = planIdentity(r)
      if (seen.has(k) || (planKey && plans.has(planKey))) {
        errs.push('Duplicate identifier or target allocation')
        duplicates++
      }
      const info = { row: i + 2, sheet: s.name, id: r._id, input }
      if (!errs.length) {
        rows.push(r)
        seen.add(k)
        if (planKey) plans.add(planKey)
        ids.add(r._id)
        warnings.push({ r, info })
      }
      if (errs.length || warn.length)
        issues.push({ ...info, error: [...errs, ...warn].join(' · '), blocking: !!errs.length })
    })
  }
  const all = [...base, ...rows]
  const histories = new Map<string, Row>()
  for (const { r, info } of warnings) {
    for (const f of [
      'Related_Ticket_ID',
      'Related_Opportunity_ID',
      'Related_Record_ID',
      ...(r._table === 'Stage History' ? ['Opportunity_ID'] : []),
    ])
      if (r[f] && !ids.has(r[f]))
        issues.push({ ...info, error: 'Unmatched ' + f + ' ' + r[f], blocking: false })
    if (r._table === 'Stage History') {
      const linked = all.find(
        (x) => x._dept === 'Sales' && x._table === 'Data Entry' && x._id === r.Opportunity_ID,
      )
      if (linked) r._date = linked._date
      const prior = histories.get(r.Opportunity_ID)
      if (
        prior &&
        (prior.Stage_Entered_Date > r.Stage_Entered_Date ||
          prior.Exit_Date > r.Stage_Entered_Date ||
          stages.indexOf(prior.Current_Stage) >= stages.indexOf(r.Current_Stage) ||
          prior.Current_Stage.startsWith('Closed'))
      ) {
        issues.push({
          ...info,
          error: 'Impossible stage sequence. Supply events in chronological order.',
          blocking: true,
        })
        rows.splice(rows.indexOf(r), 1)
      }
      histories.set(r.Opportunity_ID, r)
    }
  }
  if (['Sales', 'Marketing', 'Finance'].includes(d)) {
    const periods = unique(rows.filter((r) => r._table === 'Data Entry').map((r) => r.Reporting_Period))
    for (const p of periods) {
      const plans = all.filter(
        (r) => r._dept === d && r.Reporting_Period === p && ['Budgets', 'Targets'].includes(r._table),
      )
      const uncovered = rows.filter(
        (r) =>
          r.Reporting_Period === p &&
          r._table === 'Data Entry' &&
          !plans.some((t) =>
            ['Vertical', 'Market', 'Department', 'Cost_Center'].every((k) => !t[k] || t[k] === r[k]),
          ),
      )
      if (uncovered.length)
        issues.push({
          row: 0,
          sheet: 'Plan',
          id: p,
          error:
            'Missing targets for ' +
            uncovered.length +
            ' rows in ' +
            p +
            '. Unplanned groups will have no achievement.',
          blocking: false,
          input: [],
        })
    }
  }
  return { rows, issues, duplicates, rejected: issues.filter((i) => i.blocking).length }
}
function planIdentity(r: Row) {
  return r._table === 'Targets'
    ? JSON.stringify([r.Reporting_Period, r.Vertical, r.Market, r.Metric])
    : r._table === 'Budgets'
      ? JSON.stringify([r.Reporting_Period, r.Department, r.Cost_Center, r.Category])
      : ''
}
export function preview(state: State, valid: ReturnType<typeof validate>, mode: Mode, selected: string) {
  const existing = new Map(state.rows.map((r) => [rowKey(r), r])),
    written: string[] = [],
    undo: Row[] = []
  let added = 0,
    updated = 0,
    duplicates = valid.duplicates
  const source = valid.rows.filter(
    (r) => mode !== 'Replace selected reporting period' || r._date.startsWith(selected),
  )
  const tables = new Set(source.map((r) => r._table))
  const dept = source[0]?._dept
  if (mode === 'Replace selected reporting period') {
    if (valid.rejected) throw Error('Resolve rejected rows before replacing a period.')
    for (const [key, r] of existing)
      if (r._dept === dept && r._date.startsWith(selected) && tables.has(r._table)) {
        undo.push(r)
        existing.delete(key)
      }
  }
  const plans = new Map(
    Array.from(existing)
      .filter(([, r]) => r._dept === dept && planIdentity(r))
      .map(([k, r]) => [planIdentity(r), k]),
  )
  const inserted: Row[] = []
  for (const r of source) {
    const key = rowKey(r),
      prior = existing.get(key),
      other = plans.get(planIdentity(r))
    if ((other && other !== key) || (prior && mode === 'Append')) {
      duplicates++
      continue
    }
    if (prior && mode === 'Replace selected reporting period')
      throw Error('An ID belongs to another period. Use update mode to move it.')
    if (prior) {
      updated++
      undo.push(prior)
    } else added++
    existing.set(key, r)
    written.push(key)
    inserted.push(r)
  }
  return {
    rows: Array.from(existing.values()),
    undo,
    written,
    added,
    updated,
    duplicates,
    inserted,
    periods: unique(inserted.map((r) => r._date.slice(0, 7))).sort(),
  }
}
export function commit(
  state: State,
  valid: ReturnType<typeof validate>,
  mode: Mode,
  selected: string,
  file: string,
) {
  const p = preview(state, valid, mode, selected)
  if (!p.inserted.length)
    throw Error('No new rows. Existing identifiers were skipped. Use update mode to revise records.')
  const log: ImportLog = {
    id: 'IMP-' + (1001 + state.imports.length),
    time: now(),
    file,
    dept: p.inserted[0]._dept,
    mode,
    periods: p.periods,
    added: p.added,
    updated: p.updated,
    duplicates: p.duplicates,
    rejected: valid.rejected,
    warnings: valid.issues.filter((i) => !i.blocking).length,
    errors: valid.issues.slice(0, 100).map((i) => i.sheet + ' ' + i.row + ' · ' + i.error),
    written: p.written,
    undo: p.undo,
  }
  return { ...state, rows: p.rows, imports: [log, ...state.imports] }
}
export function rollback(state: State) {
  const log = state.imports.find((i) => !i.undone)
  if (!log?.written) throw Error('Nothing to undo')
  const written = new Set(log.written)
  return {
    ...state,
    rows: [...state.rows.filter((r) => !written.has(rowKey(r))), ...(log.undo || [])],
    imports: state.imports.map((i) =>
      i === log ? { ...i, undone: true, undo: undefined, written: undefined } : i,
    ),
  }
}
