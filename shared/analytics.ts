import {
  type Decision,
  type Row,
  type Range,
  departments,
  sum,
  ratio,
  fmt,
  unique,
  inRange,
  previous,
  note,
  rangeFor,
  month,
  owner,
} from './model'
export const definitions = [
  [
    'Closed-won revenue',
    '€',
    'higher',
    'Sum of won deal values against separate revenue targets for complete reporting months. Open deals are excluded.',
  ],
  [
    'Lead qualification',
    '%',
    'higher',
    'Qualified leads ÷ leads. Market qualification targets are weighted by leads.',
  ],
  [
    'Processing time',
    ' h',
    'lower',
    'Total processing hours ÷ cases, against the mean case SLA. Shorter is better.',
  ],
  [
    'Product adoption',
    '%',
    'higher',
    'Active users ÷ eligible users. The target is weighted by eligible users.',
  ],
  [
    'SLA compliance',
    '%',
    'higher',
    'Tickets within their resolution SLA ÷ measured tickets. The workspace service objective is 95%.',
  ],
  [
    'Operating costs',
    '€',
    'lower',
    'Expense transactions against cost centre budgets. Income is excluded. Lower spend is favourable.',
  ],
  ['Hiring fulfilment', '%', 'higher', 'Actual hires ÷ planned hires, against 100% of the hiring plan.'],
  [
    'Open pipeline',
    '€',
    'higher',
    'Sum of the face value of all open opportunities. This is potential business, not booked revenue.',
  ],
  [
    'Weighted pipeline',
    '€',
    'higher',
    'Open value × recorded probability, summed. Missing probability excludes the deal.',
  ],
  [
    'Pipeline exposure',
    '€',
    'lower',
    'Value of open opportunities with a documented delay or an expected close before period end. Not a forecast of lost revenue.',
  ],
  ['Win rate', '%', 'higher', 'Won deals ÷ all decided deals. Each opportunity is counted once.'],
  [
    'Delayed opportunities',
    '',
    'lower',
    'Distinct open deals with a delay reason or past expected close.',
  ],
  [
    'Stage duration',
    ' days',
    'lower',
    'Mean elapsed days since entry for dated open opportunities at period end, capped at today.',
  ],
  [
    'Revenue variance',
    '€',
    'higher',
    'Closed-won revenue minus period target. Revenue shortfall is the positive part of target minus actual.',
  ],
  [
    'Achievement',
    '%',
    'higher',
    'Actual ÷ target for growth metrics. Target ÷ actual for cost and duration. No denominator yields no percentage.',
  ],
  [
    'Net contribution',
    '%',
    'higher',
    'Child variance ÷ parent variance. Offsets can be negative, and a single loss can exceed 100%. Gross share divides a loss by all losses before offsets.',
  ],
  [
    'Critical investigations',
    '',
    'lower',
    'Open critical findings in the reporting period, excluding resolved issues.',
  ],
  ['Overdue actions', '', 'lower', 'Open tasks due before today, across the workspace.'],
  [
    'Revenue concentration',
    '%',
    'lower',
    'Largest account’s won revenue ÷ total won revenue. Only measured when account identifiers are present.',
  ],
  [
    'Data completeness',
    '%',
    'higher',
    'Populated required fields ÷ expected required fields across records.',
  ],
  [
    'Revenue target',
    '€',
    'higher',
    'Sum of monthly revenue plans by vertical and market. No allocation to individual deals.',
  ],
  [
    'Revenue at risk',
    '€',
    'lower',
    'Open delayed pipeline weighted by known probabilities. This estimate excludes deals without a probability.',
  ],
  [
    'Stage conversion',
    '%',
    'higher',
    'Distinct opportunities entering the next stage ÷ distinct opportunities entering the selected stage. Requires stage history.',
  ],
  [
    'Potential financial exposure',
    '€',
    'lower',
    'Unweighted value of distinct delayed open opportunities linked to the selected finding. Closed business is excluded.',
  ],
]
export const primary = (d: string) => definitions[departments.indexOf(d)] || definitions[0]
export const main = (r: Row) => r._table === 'Data Entry'
export const open = (r: Row) => r.Deal_Status === 'Open'
export const won = (r: Row) => r.Deal_Status === 'Won'
export const stalled = (r: Row, p: Range) =>
  open(r) && !!(r.Delay_Reason || (r.Expected_Close_Date && r.Expected_Close_Date < p.end))
export const breach = (r: Row) => r.Resolution_Time > r.SLA_Target
export const group = (rows: Row[], key: string) => {
  const map = new Map<string, Row[]>()
  for (const r of rows) {
    const val = r[key] || 'Unspecified'
    if (!map.has(val)) map.set(val, [])
    map.get(val)!.push(r)
  }
  return Array.from(map, ([name, items]) => ({ name, items }))
}
export function score(a: number | null, t: number | null, direction: string, upper?: number) {
  const variance = a == null || t == null ? null : a - t
  const achievement =
    a == null || t == null
      ? null
      : direction === 'lower'
        ? ratio(t, a)
        : direction === 'range' && upper != null
          ? a < t
            ? ratio(a, t)
            : a > upper
              ? ratio(upper, a)
              : 100
          : ratio(a, t)
  const met =
    a != null &&
    t != null &&
    (direction === 'lower' ? a <= t : direction === 'range' ? a >= t && a <= (upper ?? t) : a >= t)
  return {
    actual: a,
    target: t,
    variance,
    achievement,
    pctVariance: variance != null && t ? ratio(variance, t) : null,
    status: met
      ? 'On track'
      : achievement == null
        ? 'No target'
        : achievement < 85
          ? 'Critical'
          : 'At risk',
  }
}
export function measure(
  data: Row[],
  d = 'Sales',
  p?: Range,
  index = departments.indexOf(d),
  allowTarget = true,
) {
  const rows = data.filter((r) => r._dept === d && (!p || inRange(r, p)))
  const records = rows.filter(main),
    n = records.length,
    plans = rows.filter((r) => ['Targets', 'Budgets'].includes(r._table))
  const full = !p || (p.start.endsWith('-01') && rangeFor(p.end.slice(0, 7)).end === p.end)
  const comparable = records.every((r) =>
    plans.some(
      (t) =>
        t.Reporting_Period === r.Reporting_Period &&
        (!t.Market || r.Market === t.Market) &&
        (!t.Vertical || r.Vertical === t.Vertical) &&
        (!t.Department || r.Department === t.Department) &&
        (!t.Cost_Center || r.Cost_Center === t.Cost_Center),
    ),
  )
  const target = allowTarget && full && plans.length && comparable ? plans : null
  const [label, unit, dir] = definitions[index]
  const s = (a: number | null, t: number | null = null) => ({
    label,
    unit,
    dir,
    ...score(a, t, dir),
    records,
    n,
    plans,
  })
  const values = (k: string) => sum(records, k)
  if (!n && !plans.length) return s(null)
  const active = records.filter(open),
    delayed = records.filter((r) => stalled(r, p || rangeFor(r._date.slice(0, 7))))
  switch (index) {
    case 0:
      return s(sum(records.filter(won), 'Deal_Value'), target ? sum(target, 'Target_Value') : null)
    case 1: {
      const expected = records.map((r) =>
        target?.find(
          (t) => t.Reporting_Period === r.Reporting_Period && (!t.Market || r.Market === t.Market),
        ),
      )
      return s(
        ratio(values('Qualified_Leads'), values('Leads')),
        expected.every(Boolean)
          ? ratio(
              records.reduce((v, r, i) => v + r.Leads * expected[i]!.Target_Value, 0),
              values('Leads'),
            )
          : null,
      )
    }
    case 2:
      return s(values('Actual_Processing_Hours') / n, values('SLA_Hours') / n)
    case 3:
      return s(
        ratio(values('Active_Users'), values('Eligible_Users')),
        ratio(
          records.reduce((n, r) => n + r.Adoption_Target * r.Eligible_Users, 0),
          values('Eligible_Users'),
        ),
      )
    case 4:
      return s(ratio(records.filter((r) => !breach(r)).length, n), 95)
    case 5:
      return s(
        sum(
          records.filter((r) => r.Transaction_Type !== 'Income'),
          'Actual_Amount',
        ),
        target ? sum(target, 'Budget') : null,
      )
    case 6:
      return s(ratio(values('Actual_Hires'), values('Planned_Hires')), 100)
    case 7:
      return s(sum(active, 'Deal_Value'))
    case 8:
    case 21: {
      const a = (index === 8 ? active : delayed).filter((r) => r.Probability != null)
      return s(a.length ? a.reduce((v, r) => v + r.Deal_Value * r.Probability, 0) : null)
    }
    case 9:
      return s(sum(delayed, 'Deal_Value'))
    case 10:
      return s(ratio(records.filter(won).length, n - active.length))
    case 11:
      return s(delayed.length)
    case 12: {
      const a = active.filter((r) => r.Stage_Entered_Date)
      return s(
        a.length
          ? a.reduce(
              (v, r) =>
                v +
                Math.max(
                  0,
                  Math.floor(
                    (Math.min(Date.now(), +new Date(p?.end || r._date)) -
                      +new Date(r.Stage_Entered_Date)) /
                      86400000,
                  ),
                ),
              0,
            ) / a.length
          : null,
      )
    }
    case 18: {
      const a = records.filter(won)
      return s(
        a.every((r) => r.Account_ID)
          ? ratio(
              Math.max(0, ...group(a, 'Account_ID').map((g) => sum(g.items, 'Deal_Value'))),
              sum(a, 'Deal_Value'),
            )
          : null,
      )
    }
    default:
      return s(null)
  }
}
export function trend(data: Row[], d: string, p: Range, index = departments.indexOf(d), length = 10) {
  return Array.from(
    { length },
    (_, i) =>
      measure(data, d, i === length - 1 ? p : rangeFor(month(i - length + 1, p.start)), index).actual,
  )
}
export function anomaly(values: (number | null)[]) {
  const base = values.slice(0, -1).filter((x) => x != null) as number[],
    a = values.at(-1)
  if (base.length < 4 || a == null) return false
  const mean = base.reduce((x, y) => x + y) / base.length,
    sd = Math.sqrt(base.reduce((x, y) => x + (y - mean) ** 2, 0) / base.length)
  return Math.abs(a - mean) > 2 * sd
}
export function breakdown(
  data: Row[],
  key: string,
  p: Range,
  d = 'Sales',
  index = departments.indexOf(d),
  allow = true,
) {
  const parent = measure(data, d, p, index, allow)
  const items = group(
    data.filter((r) => r._dept === d),
    key,
  )
    .map((g) => ({ ...g, ...measure(g.items, d, p, index, allow) }))
    .filter((b) => b.n || b.plans.length)
  const gross = items.reduce((x, b) => x + Math.max(0, -(b.variance || 0)), 0)
  return items.map((b) => ({
    ...b,
    share:
      b.variance != null && parent.variance && [0, 5].includes(index)
        ? ratio(b.variance, parent.variance)
        : null,
    gross: b.variance != null && gross && index === 0 ? ratio(Math.max(0, -b.variance), gross) : null,
  }))
}
export type Finding = {
  id: string
  title: string
  description: string
  dept: string
  priority: string
  records: Row[]
  exposure: number
  action: string
  scope: Record<string, string>
  reference: Row[]
}
export function issueContext(f: Finding, p: Range) {
  return JSON.stringify([p.start, p.end, f.dept, f.title, f.scope])
}
export function decisionFor(decisions: Record<string, Decision>, f: Finding, p: Range): Decision {
  const key = issueContext(f, p)
  return decisions[key] || {}
}
export const riskSort = (a: { variance: number | null }, b: { variance: number | null }) =>
  (a.variance ?? Infinity) - (b.variance ?? Infinity)
export function investigate(data: Row[], p: Range) {
  const rows = data.filter((r) => inRange(r, p)),
    results: Finding[] = []
  const add = (
    id: number,
    dept: string,
    title: string,
    description: string,
    records: Row[],
    action: string,
    scope: Record<string, string> = {},
    priority = 'High',
    reference: Row[] = [],
  ) => {
    results.push({
      id: 'INV-' + id,
      title,
      description,
      dept,
      priority,
      records,
      exposure: sum(
        records.filter((r) => stalled(r, p)),
        'Deal_Value',
      ),
      action,
      scope,
      reference,
    })
  }
  const sales = measure(rows, 'Sales', p),
    verticals = breakdown(rows, 'Vertical', p).sort(riskSort)
  const v = verticals[0]
  if (v && v.variance != null && v.variance < 0) {
    const m = breakdown(v.items, 'Market', p).sort(riskSort)[0],
      local = m && m.variance != null && m.variance < 0 && m.name !== 'Unspecified'
    const b = local ? m : v,
      scope: Record<string, string> = { Vertical: v.name }
    if (local) scope.Market = b.name
    add(
      101,
      'Sales',
      (local ? b.name + ' · ' : '') + v.name,
      fmt(-b.variance!) +
        ' below target' +
        (local ? ' · ' + fmt(b.share, '%') + ' of the vertical shortfall' : ' in closed-won revenue'),
      b.records,
      'Review ' + b.name + ' opportunities with the sales lead',
      scope,
      Math.abs(b.variance!) >= 0.05 * (sales.target || 1) ? 'Critical' : 'High',
      [
        ...b.plans,
        ...v.plans.filter((t) => !b.plans.includes(t)),
        ...v.records.filter((t) => !b.records.includes(t)),
      ],
    )
  } else if (sales.variance != null && sales.variance < 0)
    add(
      101,
      'Sales',
      'Sales below plan',
      fmt(-sales.variance) + ' below target',
      sales.records,
      'Review the sales forecast',
      {},
      'Critical',
      sales.plans,
    )
  const stalls = sales.records.filter((r) => stalled(r, p))
  if (stalls.length) {
    const top = group(stalls, 'Current_Stage').sort(
      (a, b) => sum(b.items, 'Deal_Value') - sum(a.items, 'Deal_Value'),
    )[0]
    add(
      102,
      'Sales',
      (top.name === 'Unspecified'
        ? 'Open opportunity'
        : top.name.charAt(0) + top.name.slice(1).toLowerCase()) + ' delays',
      top.items.length + ' delayed deals · ' + fmt(sum(top.items, 'Deal_Value')) + ' exposed',
      top.items,
      'Resolve ' +
        top.name.toLowerCase() +
        ' blockers with ' +
        (top.items[0].Dependency_Department || 'Sales'),
      { Current_Stage: top.name },
      sum(top.items, 'Deal_Value') >= 100000 ? 'Critical' : 'High',
    )
  }
  const cs = measure(rows, 'Customer Success', p),
    late = cs.records.filter(breach)
  if (late.length) {
    const g = group(late, 'Product').sort((a, b) => b.items.length - a.items.length)[0]
    add(
      103,
      'Customer Success',
      (g.name === 'Unspecified' ? 'Support' : g.name) + ' SLA breaches',
      g.items.length +
        ' of ' +
        late.length +
        ' overdue tickets' +
        (g.name === 'Unspecified' ? '' : ' relate to ' + g.name),
      g.items,
      'Review the support queue by product',
      { Product: g.name },
      'High',
      late.filter((r) => !g.items.includes(r)),
    )
  }
  const mk = measure(data, 'Marketing', p),
    before = measure(data, 'Marketing', previous(p))
  if (
    mk.actual != null &&
    before.actual != null &&
    mk.actual < before.actual &&
    sum(mk.records, 'Leads') > sum(before.records, 'Leads')
  )
    add(
      104,
      'Marketing',
      'Lead quality declined as volume grew',
      fmt(sum(mk.records, 'Leads'), '') +
        ' leads · qualification fell from ' +
        fmt(before.actual, '%') +
        ' to ' +
        fmt(mk.actual, '%'),
      mk.records,
      'Audit campaign qualification rules',
      {},
      'High',
      before.records,
    )
  const ops = breakdown(data, 'Market', p, 'Operations').sort((a, b) => riskSort(b, a))[0]
  if (ops && ops.variance != null && ops.variance > 0)
    add(
      105,
      'Operations',
      ops.name + ' processing delays',
      fmt(ops.actual, ' h') + ' average against ' + fmt(ops.target, ' h') + ' SLA',
      ops.records,
      'Review processing capacity in ' + ops.name,
      { Market: ops.name },
    )
  for (const [i, d] of departments.entries()) {
    const m = measure(rows, d, p)
    if (!m.n) continue
    if (m.n < 5 || (m.target == null && d === 'Sales'))
      add(
        120 + i,
        d,
        d + ' evidence is limited',
        m.n < 5
          ? 'Only ' + m.n + ' records. Interpret with caution.'
          : 'No comparable revenue plan for this selection.',
        m.records,
        'Collect additional records and complete targets',
        {},
        'Medium',
      )
    if (
      !results.some((x) => x.dept === d && x.priority !== 'Medium') &&
      m.achievement != null &&
      m.achievement < 100
    )
      add(
        110 + i,
        d,
        d + ' outside target',
        m.label + ' is ' + fmt(m.actual, m.unit) + ' against ' + fmt(m.target, m.unit),
        m.records,
        'Review ' + m.label.toLowerCase() + ' with ' + owner(d),
        {},
        m.achievement < 85 ? 'High' : 'Medium',
        m.plans,
      )
  }
  return results
}
export const categories = [
  'API documentation',
  'Integration compatibility',
  'Compliance review',
  'Sandbox access',
  'Pricing',
  'Contract negotiation',
  'Internal capacity',
  'Customer readiness',
  'Product limitations',
  'Missing information',
]
export function classify(r: Row, rules: Record<string, string> = {}) {
  const text = note(r).toLowerCase()
  if (r.Delay_Reason && Object.hasOwn(rules, r.Delay_Reason)) return rules[r.Delay_Reason]
  const i = [
    /documentation|callback|webhook/,
    /integration|adapter|compatib/,
    /compliance|legal|residency/,
    /sandbox|test tenant/,
    /pric|budget/,
    /contract|terms/,
    /capacity|staff|queue/,
    /readiness|customer review/,
    /limitation|defect|bug/,
  ].findIndex((x) => x.test(text))
  return categories[i < 0 ? 9 : i]
}
export function themes(rows: Row[], rules: Record<string, string> = {}) {
  const map = new Map<string, Row[]>()
  for (const r of rows) {
    const label = classify(r, rules)
    map.set(label, [...(map.get(label) || []), r])
  }
  return Array.from(map, ([label, records]) => ({
    label,
    records,
    total: sum(records.filter(open), 'Deal_Value'),
  })).sort((a, b) => b.total - a.total || b.records.length - a.records.length)
}
export function dependencies(records: Row[], data: Row[]) {
  const related = data.filter((r) => main(r) && r._dept !== 'Sales')
  return records
    .filter((r) => r._dept === 'Sales')
    .flatMap((r) => {
      const matches = related.filter(
        (t) =>
          t.Related_Opportunity_ID === r._id ||
          t.Related_Record_ID === r._id ||
          (r.Related_Ticket_ID &&
            (t._id === r.Related_Ticket_ID || t.Related_Ticket_ID === r.Related_Ticket_ID)),
      )
      const links = matches.map((t) => ({
        r,
        t,
        dept: t._dept,
        kind: 'Documented',
        via:
          t.Related_Opportunity_ID === r._id || t.Related_Record_ID === r._id
            ? r._id
            : r.Related_Ticket_ID,
      }))
      if (r.Dependency_Department && !links.some((l) => l.dept === r.Dependency_Department))
        links.push({
          r,
          t: r,
          dept: r.Dependency_Department,
          kind: 'Documented',
          via: 'Named dependency',
        })
      if (
        r.Product &&
        r.Market &&
        open(r) &&
        r.Dependency_Department !== 'Product' &&
        !matches.some((t) => t._dept === 'Product')
      ) {
        const t = related.find(
          (t) =>
            t._dept === 'Product' &&
            t.Blocker &&
            t.Product === r.Product &&
            t.Market === r.Market &&
            t._date.slice(0, 7) === r._date.slice(0, 7),
        )
        if (t)
          links.push({ r, t, dept: t._dept, kind: 'Inferred', via: 'Same product, market and month' })
      }
      return links
    })
}
