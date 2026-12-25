import { useState, useRef, useEffect } from 'react'
import {
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Clock3,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  ChevronDown,
  ChartNoAxesCombined,
  FileText,
  CalendarClock,
  ListFilter,
  Target,
  Euro,
  BriefcaseBusiness,
  OctagonAlert,
  Database,
  RefreshCw,
  Ellipsis,
  Headphones,
  Activity,
  Search,
  SlidersHorizontal,
  CircleCheck,
  ChartColumnDecreasing,
  Expand,
  Download,
  ScanSearch,
} from 'lucide-react'
import {
  useApp,
  Badge,
  Dept,
  Person,
  Panel,
  Heading,
  InfoBtn,
  Menu,
  Table,
  Spark,
  Empty,
  SearchBox,
  Select,
  DrawerTitle,
  Records,
} from './ui'
import {
  type Row,
  departments,
  owner,
  fmt,
  previous,
  today,
  unique,
  periodLabel,
  inRange,
  ratio,
  sum,
} from '../shared/model'
import {
  measure,
  main,
  breakdown,
  trend,
  investigate,
  definitions,
  anomaly,
  type Finding,
} from '../shared/analytics'
export function KPIs() {
  const { s, p, active, explain, go } = useApp()
  const sales = measure(s.rows, 'Sales', p),
    prev = measure(s.rows, 'Sales', previous(p)),
    risk = measure(s.rows, 'Sales', p, 9),
    late = measure(s.rows, 'Sales', p, 11)
  const critical = active.filter((f) => f.priority === 'Critical').length,
    over = s.actions.filter((a) => a.status !== 'Done' && a.due < today())
  const change =
    prev.actual && sales.actual != null ? ratio(sales.actual - prev.actual, prev.actual) : null
  const kpis = [
    {
      label: 'Actual revenue',
      value: fmt(sales.actual),
      foot:
        change != null ? (
          <>
            <span className={change < 0 ? 'negative' : 'positive'}>
              {change < 0 ? <ArrowDownRight /> : <ArrowUpRight />}
              {fmt(Math.abs(change), '%')}
            </span>{' '}
            vs last period
          </>
        ) : (
          'No comparison'
        ),
      Icon: Euro,
      i: 0,
      color: 'blue',
    },
    {
      label: 'Revenue target',
      value: fmt(sales.target),
      foot:
        sales.achievement != null ? (
          <>
            <b>{fmt(sales.achievement, '%')}</b> achieved
          </>
        ) : (
          'No comparable plan'
        ),
      Icon: Target,
      i: 20,
      color: 'blue',
    },
    {
      label: 'Revenue variance',
      value: fmt(sales.variance, '€', true),
      foot:
        sales.pctVariance != null ? (
          <>
            <span className={(sales.variance || 0) < 0 ? 'negative' : 'positive'}>
              {(sales.variance || 0) < 0 ? <ArrowDownRight /> : <ArrowUpRight />}
              {fmt(Math.abs(sales.pctVariance), '%')}
            </span>{' '}
            vs target
          </>
        ) : (
          'No comparable plan'
        ),
      Icon: (sales.variance || 0) < 0 ? TrendingDown : TrendingUp,
      i: 13,
      color: (sales.variance || 0) < 0 ? 'red' : 'green',
      tint: true,
    },
    {
      label: 'Pipeline exposure',
      value: fmt(risk.actual),
      foot: fmt(late.actual, '') + ' delayed deals',
      Icon: BriefcaseBusiness,
      i: 9,
      color: 'orange',
    },
    {
      label: 'Critical issues',
      value: String(critical),
      foot: 'Open investigations',
      Icon: OctagonAlert,
      i: 16,
      color: 'red',
      tint: true,
    },
    {
      label: 'Overdue actions',
      value: String(over.length),
      foot: 'Across workspace',
      Icon: CalendarClock,
      i: 17,
      color: 'orange',
      tint: true,
    },
  ]
  return (
    <div className="kpis">
      {kpis.map(({ label, value, foot, Icon, i, color, tint }) => (
        <button
          key={i}
          className="panel kpi"
          title={'How is ' + label.toLowerCase() + ' calculated?'}
          onClick={() => explain(i)}
        >
          <span className="kLabel">
            <Icon className={'ink-' + color} />
            {label}
          </span>
          <strong className={tint ? 'ink-' + color : ''}>{value}</strong>
          <span className="foot">{foot}</span>
        </button>
      ))}
    </div>
  )
}
const short = (v: number, sign = false) =>
  v === 0
    ? '€0'
    : fmt(Math.abs(v) >= 1000000 ? v / 1000000 : Math.abs(v) >= 1000 ? v / 1000 : v, '€', sign) +
      (Math.abs(v) >= 1000000 ? 'M' : Math.abs(v) >= 1000 ? 'k' : '')
export function Waterfall() {
  const { s, p, inspect, go, show, explain } = useApp(),
    ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(610),
    [table, setTable] = useState(false)
  useEffect(() => {
    const obs = new ResizeObserver(([e]) => setWidth(Math.max(300, Math.floor(e.contentRect.width))))
    obs.observe(ref.current!)
    return () => obs.disconnect()
  }, [])
  const sales = measure(s.rows, 'Sales', p),
    groups = breakdown(s.rows, 'Vertical', p)
  let running = sales.target || 0
  const bars = [
    { name: 'Target', from: 0, to: running, total: true, records: sales.plans },
    ...groups.map((g) => {
      const from = running
      running += g.variance || 0
      return { name: g.name, from, to: running, total: false, records: [...g.plans, ...g.records] }
    }),
    { name: 'Actual', from: 0, to: sales.actual || 0, total: true, records: sales.records },
  ]
  const max = Math.max(...bars.map((b) => b.to)),
    min = Math.min(...bars.map((b) => b.to))
  const spread = Math.max(max - min, max * 0.115, 1)
  const raw = spread / 3,
    scale = Math.pow(10, Math.floor(Math.log10(raw))),
    step = ([1, 2, 2.5, 5, 10].find((v) => v * scale >= raw) || 10) * scale
  const low = Math.max(0, Math.floor((min - 0.2 * spread) / step) * step),
    high = Math.ceil((max + spread * 0.15) / step) * step
  const H = 225,
    W = width,
    x0 = 58,
    B = (W - x0 - 8) / bars.length,
    w = Math.min(B * 0.64, 92),
    y = (v: number) => 174 - ((v - low) / (high - low)) * 151
  const colors = ['#3478ed', '#15a882', '#e55760']
  const incomplete =
    groups.some((g) => g.target == null) ||
    sales.target == null ||
    Math.abs(running - (sales.actual || 0)) > 0.01
  return (
    <Panel
      cls="chartPanel"
      title="Revenue variance"
      extra={
        <Menu title="Chart options" button="bare icon" trigger={<Ellipsis size={19} />}>
          <button onClick={() => setTable(!table)}>{table ? 'Show waterfall' : 'Show as table'}</button>
          <button onClick={() => explain(13)}>How is this calculated?</button>
          <button onClick={() => go('Performance Explorer')}>Explore revenue</button>
        </Menu>
      }
    >
      <div className="legend">
        {['Total', 'Positive', 'Negative'].map((l, i) => (
          <span key={l}>
            <i style={{ background: colors[i] }} />
            {l}
          </span>
        ))}
      </div>
      <div ref={ref} className="chartBox">
        {incomplete ? (
          <Empty
            title="No comparable vertical plan"
            text="Add a target for each vertical and select complete months."
          />
        ) : table || width < 460 || bars.length > 8 ? (
          <Table
            rows={bars}
            search={false}
            cols={[
              ['Vertical', (b) => b.name],
              ['Value', (b) => fmt(b.total ? b.to : b.to - b.from)],
              ['Running total', (b) => fmt(b.to)],
            ]}
            onRow={(b) => inspect(b.records, b.name)}
          />
        ) : (
          <svg className="waterfall" viewBox={'0 0 ' + W + ' ' + H} key={p.start + running}>
            {Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => low + i * step).map(
              (v) => (
                <g key={v}>
                  <text x={x0 - 10} y={y(v) + 4} textAnchor="end" className="tick">
                    {short(v)}
                  </text>
                  <line
                    x1={x0}
                    x2={W - 8}
                    y1={y(v)}
                    y2={y(v)}
                    stroke="#dfe6f0"
                    strokeDasharray={v === low ? '' : '3 3'}
                  />
                </g>
              ),
            )}
            {bars.map((b, i) => {
              const mid = x0 + B * (i + 0.5),
                end = y(b.to),
                start = b.total ? 174 : y(b.from),
                top = Math.min(end, start),
                delta = b.to - b.from,
                fill = colors[b.total ? 0 : delta >= 0 ? 1 : 2]
              const label = short(delta, !b.total),
                words = b.name.split(' '),
                name = words.length === 1 ? [b.name] : [words[0], words.slice(1).join(' ')]
              const open = () =>
                inspect(b.records, b.name + ' · ' + label, 'Revenue bridge · ' + periodLabel(p))
              return (
                <g
                  key={i}
                  className="bar"
                  role="button"
                  aria-label={b.name + ' ' + fmt(delta)}
                  tabIndex={0}
                  onClick={open}
                  onKeyDown={(e) => e.key === 'Enter' && open()}
                >
                  <title>
                    {b.name} · {fmt(delta)} · View evidence
                  </title>
                  <rect x={mid - B / 2} y="0" width={B} height={H} fill="transparent" />
                  {i !== bars.length - 1 && (
                    <line
                      x1={mid + w / 2}
                      x2={mid + B - w / 2}
                      y1={end}
                      y2={end}
                      stroke="#8f9fb4"
                      strokeDasharray="4 3"
                    />
                  )}
                  <rect
                    x={mid - w / 2}
                    width={w}
                    y={top}
                    height={Math.max(3, Math.abs(start - end))}
                    fill={fill}
                    rx="3"
                  />
                  <text
                    x={mid}
                    y={top - 9}
                    fontWeight="650"
                    fontSize="12.5"
                    fill={b.total ? '#192d47' : delta >= 0 ? '#078465' : '#ce3748'}
                  >
                    {label}
                  </text>
                  {name.map((l, j) => (
                    <text key={j} x={mid} className="xLabel" y={194 + 15 * j}>
                      {l.length > Math.floor(B / 6) ? l.slice(0, Math.floor(B / 6) - 1) + '…' : l}
                    </text>
                  ))}
                </g>
              )
            })}
          </svg>
        )}
      </div>
    </Panel>
  )
}
export function Attention() {
  const { active, go } = useApp()
  const icons = [TrendingDown, Clock3, Headphones, Activity]
  return (
    <Panel
      cls="attention"
      title="Requires attention"
      extra={
        <button className="link" onClick={() => go('Investigations')}>
          View all <ChevronRight size={15} />
        </button>
      }
    >
      {active.slice(0, 3).map((f, i) => {
        const Icon = icons[+f.id.slice(-1) - 1] || Activity
        return (
          <button key={f.id} className="alertRow" onClick={() => go('Investigations', { id: f.id })}>
            <span className={'symbol ' + (f.priority === 'Critical' ? 'red' : 'orange')}>
              <Icon size={20} />
            </span>
            <span className="stack">
              <b>{f.title}</b>
              <span>{f.description}</span>
            </span>
            <ChevronRight size={17} />
          </button>
        )
      })}
      {!active.length && (
        <Empty title="No open findings" text="No material deviations were found in this period." />
      )}
    </Panel>
  )
}
export function Departments({ home = false }: { home?: boolean }) {
  const { s, p, active, go, inspect, explain, arg } = useApp()
  const [filter, set] = useState(''),
    [q, setQ] = useState(''),
    [search, setSearch] = useState(false)
  const all = departments.map((d) => {
    const m = measure(s.rows, d, p),
      prev = measure(s.rows, d, previous(p)),
      delta =
        m.actual != null && prev.actual != null
          ? m.unit === '%'
            ? m.actual - prev.actual
            : ratio(m.actual - prev.actual, prev.actual)
          : null
    const values = trend(s.rows, d, p)
    return {
      ...m,
      d,
      delta,
      values,
      issues: active.filter((f) => f.dept === d).length,
      good: delta != null && (m.dir === 'lower' ? delta <= 0 : delta >= 0),
    }
  })
  const rows = all.filter(
    (r) =>
      (!filter || r.status === filter) &&
      (r.d + r.label + owner(r.d)).toLowerCase().includes(q.toLowerCase()),
  )
  const selected = !home && arg?.dept ? all.find((r) => r.d === arg.dept) : null
  const open = (d: string) => go('Performance Explorer', { dept: d, auto: true })
  if (selected)
    return (
      <>
        <Heading title={selected.d} back="Departments" sub={<Person name={owner(selected.d)} />}>
          <button className="primary" onClick={() => open(selected.d)}>
            Investigate
          </button>
        </Heading>
        <Panel title={selected.label} extra={<InfoBtn i={departments.indexOf(selected.d)} />}>
          <div className="stats">
            {['Actual', 'Target', 'Achievement', 'Records'].map((k, i) => (
              <div key={k}>
                {k}
                <strong>
                  {
                    [
                      fmt(selected.actual, selected.unit),
                      fmt(selected.target, selected.unit),
                      fmt(selected.achievement, '%'),
                      selected.n,
                    ][i]
                  }
                </strong>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Department records">
          <Records rows={selected.records} />
        </Panel>
      </>
    )
  return (
    <>
      {!home && <Heading title="Departments" sub="Performance, owners and underlying records" />}
      <Panel
        cls="departmentPanel"
        title="Department performance"
        extra={
          <>
            {(search || !home) && <SearchBox q={q} set={setQ} placeholder="Find department" />}
            {home && !search && (
              <button title="Search departments" className="bare icon" onClick={() => setSearch(true)}>
                <Search size={17} />
              </button>
            )}
            <Menu
              button="btn small"
              trigger={
                <>
                  <ListFilter size={16} />
                  {filter || 'Filter'}
                  <ChevronDown size={13} />
                </>
              }
            >
              {['', 'On track', 'At risk', 'Critical', 'No target'].map((v) => (
                <button key={v} onClick={() => set(v)}>
                  {v || 'All statuses'}
                </button>
              ))}
            </Menu>
          </>
        }
      >
        <Table
          search={false}
          rows={rows}
          onRow={(r) => go('Departments', { dept: r.d })}
          cols={[
            [
              'Department',
              (r) => (
                <button className="bare" onClick={() => go('Departments', { dept: r.d })}>
                  <Dept d={r.d} />
                </button>
              ),
              (r) => r.d,
            ],
            [
              'Primary KPI',
              (r) => (
                <button
                  className="bare kpiLink"
                  title="How is this calculated?"
                  onClick={() => explain(departments.indexOf(r.d))}
                >
                  {r.label}
                </button>
              ),
              (r) => r.label,
            ],
            ['Target', (r) => fmt(r.target, r.unit), (r) => r.target, 'num'],
            ['Actual', (r) => <b>{fmt(r.actual, r.unit)}</b>, (r) => r.actual, 'num'],
            ['Achieved', (r) => <b>{fmt(r.achievement, '%')}</b>, (r) => r.achievement, 'num'],
            [
              'Change',
              (r) =>
                r.delta == null ? (
                  '—'
                ) : (
                  <span
                    title="Compared with the preceding period"
                    className={r.good ? 'positive' : 'negative'}
                  >
                    {r.delta >= 0 ? <ArrowUpRight /> : <ArrowDownRight />}
                    {fmt(Math.abs(r.delta), r.unit === '%' ? ' pp' : '%')}
                  </span>
                ),
              (r) => r.delta,
              'num',
            ],
            [
              'Trend',
              (r) => (
                <Spark
                  values={r.values}
                  color={r.good ? 'green' : r.status === 'Critical' ? 'red' : 'orange'}
                />
              ),
              (r) => r.delta,
              'fixed',
            ],
            ['Status', (r) => <Badge dot>{r.status}</Badge>, (r) => r.status],
            ['Owner', (r) => <Person name={owner(r.d)} />, (r) => owner(r.d)],
            [
              'Issues',
              (r) => (
                <button
                  className={'issueCount ' + (r.issues ? 'blue' : 'grey')}
                  onClick={() => go('Investigations', { dept: r.d })}
                >
                  {r.issues}
                </button>
              ),
              (r) => r.issues,
            ],
            [
              '',
              (r) => (
                <button className="link" onClick={() => open(r.d)}>
                  Investigate <ChevronRight size={14} />
                </button>
              ),
            ],
          ]}
        />
      </Panel>
    </>
  )
}
export function Overview() {
  const { s, p, active, go, show, data, inspect } = useApp()
  const sources = unique(data.map((r) => r._source)),
    time = new Date(s.updated).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  const m = measure(s.rows, 'Sales', p)
  return (
    <>
      <Heading
        title="Executive Overview"
        sub={
          <>
            <span className="row gap6">
              <RefreshCw size={13} /> Updated {time}
            </span>
            <i className="separator" />
            <button className="bare" onClick={() => go('Data Imports')}>
              <Database size={14} />
              {s.demo && sources.length === 1 && sources[0] === 'Northstar demo'
                ? 'Demo data'
                : sources.length + ' data source' + (sources.length === 1 ? '' : 's')}
            </button>
          </>
        }
      >
        <button onClick={() => go('Reports', { preview: true })}>
          <FileText size={16} />
          Generate report
        </button>
      </Heading>
      {!data.length ? (
        <Panel>
          <Empty
            title={s.rows.length ? 'No records in this period' : 'Your workspace is ready'}
            text="Select a different period or upload a departmental CSV or Excel workbook."
          >
            <button className="primary" onClick={() => go('Data Imports', { upload: true })}>
              Upload data
            </button>
          </Empty>
        </Panel>
      ) : (
        <>
          <KPIs />
          <div className="overviewGrid">
            <Waterfall />
            <Attention />
          </div>
          <Departments home />
          <Panel title="Management briefing" extra={<Badge tone="grey">Local analysis</Badge>}>
            <div className="pad stack">
              {m.n > 0 && (
                <button
                  className="claim"
                  onClick={() => inspect([...m.plans, ...m.records], 'Sales performance')}
                >
                  Closed-won sales total {fmt(m.actual)}
                  {m.target != null
                    ? ' against ' + fmt(m.target) + ' planned.'
                    : ' with no comparable revenue plan.'}{' '}
                  <ChevronRight />
                </button>
              )}
              {active.slice(0, 3).map((f) => (
                <button
                  className="claim"
                  key={f.id}
                  onClick={() => inspect([...f.records, ...f.reference], f.title, f.description)}
                >
                  <span>
                    <b>{f.title}</b> · {f.description}. {f.action}.
                  </span>
                  <ChevronRight />
                </button>
              ))}
            </div>
          </Panel>
        </>
      )}
    </>
  )
}
