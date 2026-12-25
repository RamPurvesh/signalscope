import {
  type State,
  type Range,
  type Row,
  departments,
  fields,
  fmt,
  periodLabel,
  inRange,
  owner,
  previous,
  unique,
  note,
  recordName,
  recordOwner,
  offset,
  today,
  sum,
  now,
  mandatory,
} from './model'
import {
  decisionFor,
  main,
  measure,
  investigate,
  themes,
  dependencies,
  stalled,
  breakdown,
} from './analytics'
export const reportNames = [
  'Weekly executive briefing',
  'Monthly departmental review',
  'Sales performance investigation',
  'Cross-functional issue report',
  'Data quality report',
  'Corrective action review',
]
export type Report = {
  title: string
  subtitle: string
  time: string
  sources: string
  sections: { title: string; heads: string[]; rows: string[][] }[]
  records: Row[]
}
export function reportFor(
  s: State,
  p: Range,
  index: number,
  dept = '',
  market = '',
  issue = '',
): Report {
  const data = s.rows.filter((r) => !market || r.Market === market)
  const current = data.filter((r) => inRange(r, p))
  const findings = investigate(data, p).filter(
    (f) => (!issue || issue === f.id) && (!dept || f.dept === dept),
  )
  const focus = issue ? findings[0] : null
  const records = unique([
    ...current.filter((r) => !dept || r._dept === dept),
    ...findings.flatMap((f) => f.reference),
  ])
  const ds = (dept ? [dept] : departments).filter((d) => current.some((r) => r._dept === d))
  const sources = unique(records.map((r) => r._source)).join(', ') || 'No records'
  const sections: Report['sections'] = []
  const add = (title: string, heads: string[], rows: string[][]) => {
    if (rows.length) sections.push({ title, heads, rows })
  }
  if (ds.includes('Sales') && [0, 2].includes(index)) {
    const sales = measure(data, 'Sales', p),
      risk = measure(data, 'Sales', p, 9),
      lead = findings.find((i) => i.dept === 'Sales')
    const summary =
      'Sales closed ' +
      fmt(sales.actual) +
      (sales.target != null
        ? ' against ' + fmt(sales.target) + ' planned (' + fmt(sales.achievement, '%') + '). '
        : ' without a comparable plan. ') +
      (lead ? lead.title + ' · ' + lead.description + '. ' : '') +
      'Delayed open opportunities represent ' +
      fmt(risk.actual) +
      ' of separate exposure.'
    add('Executive summary', ['Decision context'], [[summary]])
  }
  const kpis = ds.map((d) => {
    const m = measure(data, d, p),
      prev = measure(data, d, previous(p))
    return [
      d,
      m.label,
      fmt(m.target, m.unit),
      fmt(m.actual, m.unit),
      fmt(m.achievement, '%'),
      fmt(prev.actual, m.unit),
    ]
  })
  if (index === 4)
    add(
      'Data quality by department',
      ['Department', 'Records', 'Missing required values', 'No notes', 'Target'],
      ds.map((d) => {
        const m = measure(data, d, p)
        return [
          d,
          String(m.n),
          String(
            m.records.filter((r) => mandatory(d).some((k) => r[k] === undefined || r[k] === '')).length,
          ),
          String(m.records.filter((r) => !note(r)).length),
          m.target == null ? 'Missing' : 'Available',
        ]
      }),
    )
  const actions = s.actions.filter(
    (a) =>
      (!dept || a.dept === dept) &&
      (!issue || a.issue === issue) &&
      (!market || findings.some((f) => f.id === a.issue)),
  )
  if (index === 5)
    add(
      'Action register',
      ['Task', 'Owner', 'Due', 'Status', 'Outcome'],
      actions.map((a) => [a.id + ' · ' + a.title, a.owner, a.due, a.status, a.outcome]),
    )
  if (index === 3) {
    const links = dependencies(
      current.filter((r) => r._dept === 'Sales' && stalled(r, p)),
      s.rows,
    )
    add(
      'Cross-functional relationships',
      ['Department', 'Strength', 'Source', 'Sales deal', 'Reference'],
      links.slice(0, 20).map((l) => [l.dept, l.kind, l.t._id, l.r._id, l.via]),
    )
  }
  add('Performance against plan', ['Department', 'KPI', 'Target', 'Actual', 'Achieved', 'Prior'], kpis)
  if (ds.includes('Sales')) {
    const risk = measure(data, 'Sales', p, 9),
      rev = measure(data, 'Sales', p)
    add(
      'Revenue and exposure',
      ['Closed won', 'Revenue variance', 'Delayed pipeline', 'Open deals at risk'],
      [
        [
          fmt(rev.actual),
          fmt(rev.variance, '€', true),
          fmt(risk.actual),
          String(measure(data, 'Sales', p, 11).actual ?? '—'),
        ],
      ],
    )
    add(
      'Variance by sales vertical',
      ['Vertical', 'Target', 'Actual', 'Variance', 'Net share'],
      breakdown(data, 'Vertical', p).map((g) => [
        g.name,
        fmt(g.target),
        fmt(g.actual),
        fmt(g.variance, '€', true),
        fmt(g.share, '%'),
      ]),
    )
  }
  add(
    'Material findings and evidence',
    ['Finding', 'Observed result', 'Affected', 'Sample source IDs'],
    findings.map((f) => [
      f.id + ' · ' + f.title,
      f.description,
      String(f.records.length),
      f.records
        .slice(0, 2)
        .map((r) => r._id)
        .join(', '),
    ]),
  )
  const delayed = records.filter((r) => stalled(r, p))
  add(
    'Documented factors on delayed deals',
    ['Local classification', 'Deals', 'Exposure', 'Example source'],
    themes(delayed, s.rules).map((g) => [
      g.label,
      String(g.records.length),
      fmt(g.total),
      g.records[0]._id,
    ]),
  )
  add(
    'Recommended decisions',
    ['Finding', 'Next action', 'Suggested owner', 'Follow-up'],
    findings.map((f) => [
      f.id,
      f.action,
      decisionFor(s.decisions, f, p).owner || owner(f.dept),
      offset(today(), 7),
    ]),
  )
  add(
    'Interpretation and limitations',
    ['Evidence limits'],
    [
      [
        (!records.length ? 'No matching records. ' : '') +
          'Open pipeline is potential exposure, not a confirmed loss. Reported blockers are explanations from records, not proven causes. Check reporting lag, customer readiness and product mix with owners. Missing targets and zero denominators are shown as dashes. ' +
          (records.length < 5 ? 'Very small sample. ' : '') +
          'Local analysis.',
      ],
    ],
  )
  return {
    title: index === 0 && offset(p.start, 6) !== p.end ? 'Executive briefing' : reportNames[index],
    subtitle: [s.name, periodLabel(p), dept, market, issue].filter(Boolean).join('  ·  '),
    time: now(),
    sources,
    sections,
    records,
  }
}
export const exportRows = (records: Row[]) => {
  const cols = unique(records.flatMap((r) => Object.keys(r).filter((k) => !k.startsWith('_'))))
  return [
    ['Source', 'Business unit', 'Table', 'Date', 'Record ID', ...cols],
    ...records.map((r) => [
      r._source,
      r._dept,
      r._table,
      r._date,
      r._id,
      ...cols.map((c) => r[c] ?? ''),
    ]),
  ]
}
