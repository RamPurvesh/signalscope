import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Filter,
  GitFork,
  ListTree,
  Table2,
  ScanSearch,
  FolderOpen,
  Bookmark,
  ArrowUp,
  ArrowDown,
  SlidersHorizontal,
  StopCircle,
  FileText,
  Info,
} from 'lucide-react'
import {
  useApp,
  Badge,
  Panel,
  Heading,
  InfoBtn,
  Menu,
  Table,
  Spark,
  Empty,
  Select,
  DrawerTitle,
  Records,
  Toggle,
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
  recordOwner,
  ratio,
  sum,
  recordName,
  month,
  rangeFor,
  stages,
} from '../shared/model'
import {
  measure,
  main,
  breakdown,
  trend,
  definitions,
  anomaly,
  stalled,
  group,
  open,
  won,
  themes,
  investigate,
} from '../shared/analytics'
const hierarchies = [
  ['Vertical', 'Market', 'Customer_Segment', 'Current_Stage'],
  ['Market', 'Channel'],
  ['Division', 'Market', 'Process_Name'],
  ['Product', 'Market', 'Status'],
  ['Product', 'Market', 'Customer_Segment', 'Issue_Category'],
  ['Department', 'Cost_Center', 'Category'],
  ['Department', 'Market', 'Hiring_Stage'],
]
const display = (key: string) =>
  (
    ({
      Customer_Segment: 'Customer segment',
      Current_Stage: 'Process stage',
      Vertical: 'Business vertical',
    }) as Record<string, string>
  )[key] || key.replaceAll('_', ' ')
const dims = (d: string) => hierarchies[departments.indexOf(d)]
type Path = { key: string; value: string }[]
export function Explorer() {
  const { s, p, arg, save, show, inspect, go, explain } = useApp()
  const [d, setDept] = useState<string>(arg?.dept || 'Sales'),
    [order, setOrder] = useState<string[]>(dims(d)),
    [path, setPath] = useState<Path>([]),
    [metric, setMetric] = useState(departments.indexOf(d)),
    [mode, setMode] = useState('Tree'),
    [auto, setAuto] = useState(!!arg?.auto),
    [filters, setFilters] = useState<Record<string, string>>({}),
    [config, setConfig] = useState(false)
  const rows = useMemo(
    () =>
      s.rows.filter((r) => r._dept === d && r._table !== 'Stage History' && r._table !== 'Customers'),
    [s.rows, d],
  )
  const selected = rows.filter((r) =>
    Object.entries(filters).every(([k, v]) => !v || (k === 'Owner' ? recordOwner(r) : r[k]) === v),
  )
  const limited = !!(filters.Owner || filters.Product)
  function info(data: Row[], depth: number) {
    const unsupported =
      d === 'Sales' && order.slice(0, depth).some((k) => !['Vertical', 'Market'].includes(k))
    const m = unsupported && metric === 0 ? 9 : metric
    const v = measure(data, d, p, m, !limited && !unsupported)
    return { ...v, index: m, values: trend(data, d, p, m, 8) }
  }
  const root = info(selected, 0)
  const levels = [
    {
      name: d,
      items: selected,
      ...root,
      share: null as number | null,
      gross: null as number | null,
      key: 'Department',
    },
  ]
  function children(level: (typeof levels)[number], depth: number) {
    const key = order[depth]
    if (!key) return []
    const branches = group(level.items, key)
      .map((g) => {
        const a = info(g.items, depth + 1)
        const same = a.index === level.index && [0, 5].includes(a.index)
        const share =
          same && a.variance != null && level.variance
            ? ratio(a.variance, level.variance)
            : a.index === level.index &&
                [7, 8, 9, 11].includes(a.index) &&
                a.actual != null &&
                level.actual
              ? ratio(a.actual, level.actual)
              : null
        return { ...g, ...a, key, share, gross: null as number | null }
      })
      .filter((x) => x.n || x.target != null)
    const gross = branches.reduce((a, b) => a + Math.max(0, -(b.variance || 0)), 0)
    return branches
      .map((b) => ({
        ...b,
        gross: b.index === 0 && b.variance != null ? ratio(Math.max(0, -b.variance), gross) : null,
      }))
      .sort((a, b) => {
        const priority = (x: typeof a) =>
          x.variance != null
            ? (x.dir === 'lower' ? 1 : -1) * x.variance
            : x.index === 0
              ? sum(
                  x.records.filter((r) => stalled(r, p)),
                  'Deal_Value',
                )
              : ['Win rate', 'Stage conversion'].includes(x.label)
                ? -(x.actual ?? 100)
                : x.actual || 0
        return priority(b) - priority(a)
      })
  }
  for (const [i, step] of path.entries()) {
    const branch = children(levels.at(-1)!, i).find((x) => x.name === step.value)
    if (!branch) break
    levels.push(branch)
  }
  const depth = levels.length - 1,
    focus = levels[depth],
    branches = children(focus, depth)
  const take = (name: string) => {
    setAuto(false)
    setPath([...path.slice(0, depth), { key: order[depth], value: name }])
  }
  const back = (n: number) => {
    setAuto(false)
    setPath(path.slice(0, n))
    setMode('Tree')
  }
  useEffect(() => {
    if (!auto) return
    if (!branches.length || !branches[0].n) {
      setAuto(false)
      return
    }
    const t = setTimeout(
      () => setPath([...path, { key: order[depth], value: branches[0].name }]),
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 340,
    )
    return () => clearTimeout(t)
  }, [auto, path, d, p, filters, order])
  useEffect(() => {
    if (!auto) setPath([])
  }, [p])
  const delayed = focus.records.filter((r) => stalled(r, p))
  const affected =
    focus.index === 9 || focus.index === 11
      ? delayed
      : focus.index === 7 || focus.index === 8
        ? focus.records.filter(open)
        : focus.records
  const issues = investigate(s.rows, p)
  const linked = issues.find(
    (f) =>
      f.dept === d &&
      f.records.some((r) => affected.includes(r)) &&
      (focus.index !== 9 || f.id === 'INV-102'),
  )
  const updateDept = (v: string) => {
    setDept(v)
    setOrder(dims(v))
    setMetric(departments.indexOf(v))
    setFilters({})
    back(0)
  }
  const scope = Object.keys(filters).filter((k) => filters[k]).length
  const crumb = (i: number) =>
    levels
      .slice(0, i + 1)
      .map((l) => l.name)
      .join(' / ')
  const grouped = themes(delayed, s.rules)
  const cohort = new Set(
    (path.at(-1)?.key === 'Current_Stage' ? levels.at(-2)!.records : focus.records).map((r) => r._id),
  )
  const history = s.rows.filter((r) => r._table === 'Stage History' && cohort.has(r.Opportunity_ID))
  const stage = path.find((a) => a.key === 'Current_Stage')?.value
  const histIds = unique(history.filter((r) => r.Current_Stage === stage).map((r) => r.Opportunity_ID))
  const conversion = histIds.length
    ? ratio(
        histIds.filter((id) =>
          history.some(
            (r) => r.Opportunity_ID === id && r.Current_Stage === stages[stages.indexOf(stage!) + 1],
          ),
        ).length,
        histIds.length,
      )
    : null
  const key = order[depth]
  const tag = (b: typeof focus) =>
    b.target != null ? (
      <Badge dot>{b.status}</Badge>
    ) : (
      <Badge tone={b.index === 9 && b.actual ? 'orange' : 'grey'}>
        {b.index === 9 ? 'Exposure' : 'No plan'}
      </Badge>
    )
  const Node = ({ b, level }: { b: typeof focus; level?: number }) => (
    <button
      className={
        'treeNode ' +
        (level === depth ? 'chosen' : '') +
        (level == null && b === branches[0] ? ' material' : '')
      }
      onClick={() =>
        level == null ? take(b.name) : back(level === depth ? Math.max(0, depth - 1) : level)
      }
    >
      <span className="nodeTitle">
        {level != null ? <ChevronDown /> : <ChevronRight />}
        <span>
          <b>{b.name}</b>
          <small>{b.n} records</small>
        </span>
      </span>
      <span>
        <small>{b.index === 9 ? 'Exposure' : 'Actual'}</small>
        <b>{fmt(b.actual, b.unit)}</b>
      </span>
      {b.index !== 9 && (
        <span>
          <small>Target</small>
          {fmt(b.target, b.unit)}
        </span>
      )}
      {b.variance != null ? (
        <span className={b.status === 'On track' ? 'ink-green' : 'ink-red'}>
          <small>Variance</small>
          {fmt(b.variance, b.unit === '%' ? ' pp' : b.unit, true)}
        </span>
      ) : (
        <span>
          <small>Delayed</small>
          {b.records.filter((r) => stalled(r, p)).length}
        </span>
      )}
      <span title={'Achievement ' + fmt(b.achievement, '%') + ' · Parent share ' + fmt(b.share, '%')}>
        <small>{b.share != null ? 'Share' : b.index === 9 ? 'Open' : 'Achieved'}</small>
        {b.share == null && b.index === 9
          ? b.records.filter(open).length
          : fmt(b.share ?? b.achievement, '%')}
      </span>
      <Spark
        values={b.values}
        color={b.status === 'On track' ? 'green' : b.variance != null ? 'red' : 'blue'}
      />
      {tag(b)}
    </button>
  )
  return (
    <>
      <Heading
        title="Performance Explorer"
        sub="Trace a deviation from the company plan to individual records."
      >
        <button
          className="primary"
          onClick={() => {
            if (auto) {
              setAuto(false)
              return
            }
            if (!branches.length) setPath([])
            setMode('Tree')
            setAuto(true)
          }}
        >
          {auto ? <StopCircle /> : <ScanSearch />}
          {auto ? 'Stop investigation' : 'Investigate automatically'}
        </button>
      </Heading>
      <Panel>
        <div className="toolbar explorerTools">
          <Select value={d} onChange={updateDept} label="Department" options={departments} />
          <Select
            value={String(metric)}
            label="Metric"
            onChange={(v) => {
              back(0)
              setMetric(+v)
            }}
            options={(d === 'Sales' ? [0, 7, 8, 9, 10, 11, 12, 18, 21] : [departments.indexOf(d)]).map(
              (i) => [String(i), definitions[i][0]],
            )}
          />
          <button onClick={() => setConfig(!config)}>
            <SlidersHorizontal />
            Filters & dimensions{scope ? ' (' + scope + ')' : ''}
          </button>
          <Menu
            trigger={
              <>
                <Bookmark />
                Saved views
                <ChevronDown />
              </>
            }
            button="btn"
          >
            <button onClick={() => show(<SaveView value={{ d, metric, order, filters, path }} />, true)}>
              Save current view
            </button>
            {Object.entries(s.views).map(([k, v]) => (
              <button
                key={k}
                onClick={() => {
                  setAuto(false)
                  setDept(v.d)
                  setMetric(v.metric)
                  setFilters(v.filters)
                  setOrder(v.order)
                  setPath(v.path)
                }}
              >
                {k}
              </button>
            ))}
          </Menu>
          <div className="fill" />
          <Toggle
            items={['Tree', 'Table', 'Records']}
            value={mode}
            change={(v) => {
              setAuto(false)
              setMode(v)
            }}
          />
        </div>
        {config && (
          <div className="pad stack config">
            <div className="row wrap">
              {['Market', 'Owner', 'Product'].map((k) => (
                <Select
                  key={k}
                  options={[
                    ['', k === 'Market' ? 'All markets' : 'All ' + k.toLowerCase() + 's'],
                    ...unique(
                      rows
                        .filter(main)
                        .map((r) => (k === 'Owner' ? recordOwner(r) : r[k]))
                        .filter(Boolean),
                    ).sort(),
                  ]}
                  value={filters[k] || ''}
                  label={k}
                  onChange={(v) => {
                    setFilters({ ...filters, [k]: v })
                    back(0)
                  }}
                />
              ))}
              <button
                className="link"
                onClick={() => {
                  setFilters({})
                  setOrder(dims(d))
                  back(0)
                }}
              >
                Clear filters
              </button>
            </div>
            <div className="row wrap">
              <b>Group by</b>
              {order.map((k, i) => (
                <div key={k} className="dim">
                  {display(k)}
                  {[-1, 1].map((n) => (
                    <button
                      key={n}
                      className="bare"
                      title={'Move ' + display(k) + (n < 0 ? ' earlier' : ' later')}
                      disabled={!order[i + n]}
                      onClick={() => {
                        const a = [...order]
                        a.splice(i + n, 0, ...a.splice(i, 1))
                        setOrder(a)
                        back(0)
                      }}
                    >
                      {n < 0 ? <ArrowUp /> : <ArrowDown />}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </Panel>
      <div className="row wrap crumbs">
        <button className="link" onClick={() => back(0)}>
          {s.name}
        </button>
        {levels.map((b, i) => (
          <span className="row gap6" key={i}>
            <ChevronRight size={14} />
            <button className={i === depth ? 'bare' : 'link'} onClick={() => back(i)}>
              {b.name}
            </button>
          </span>
        ))}
      </div>
      <div className="explorerGrid">
        <div className="stack">
          {mode === 'Tree' && (
            <Panel title="Performance breakdown" extra={<Badge tone="blue">{focus.label}</Badge>}>
              <div className="tree">
                {levels.map((b, i) => (
                  <div key={i} style={{ marginLeft: i * 12 }} className={i ? 'branch' : ''}>
                    <Node b={b} level={i} />
                  </div>
                ))}
                {!!branches.length && (
                  <div className="children" style={{ marginLeft: (depth + 1) * 12 }} key={depth}>
                    <small>
                      {display(key)} · {branches.length} branches
                    </small>
                    {branches.slice(0, 20).map((b) => (
                      <div key={b.name} className="branch">
                        <Node b={b} />
                      </div>
                    ))}
                    {branches.length > 20 && (
                      <button className="link" onClick={() => setMode('Table')}>
                        See every branch
                      </button>
                    )}
                  </div>
                )}
              </div>
            </Panel>
          )}
          {mode === 'Table' && !!branches.length && (
            <Panel title={'By ' + display(key).toLowerCase()}>
              <Table
                rows={branches}
                onRow={(b) => take(b.name)}
                cols={[
                  [
                    display(key),
                    (b) => (
                      <button className="link" onClick={() => take(b.name)}>
                        {b.name}
                      </button>
                    ),
                    (b) => b.name,
                  ],
                  ['Actual', (b) => fmt(b.actual, b.unit), (b) => b.actual],
                  ['Target', (b) => fmt(b.target, b.unit), (b) => b.target],
                  [
                    'Variance',
                    (b) => fmt(b.variance, b.unit === '%' ? ' pp' : b.unit, true),
                    (b) => b.variance,
                  ],
                  ['Achieved', (b) => fmt(b.achievement, '%'), (b) => b.achievement],
                  ['Share', (b) => fmt(b.share, '%'), (b) => b.share],
                  ['Gross', (b) => fmt(b.gross, '%'), (b) => b.gross],
                  ['Records', (b) => b.n],
                  ['Status', tag, (b) => b.status],
                ]}
              />
            </Panel>
          )}
          {(mode === 'Records' || !branches.length) && (
            <Panel title={'Underlying records · ' + affected.length}>
              <Records rows={affected} />
            </Panel>
          )}
        </div>
        <div className="stack">
          <Panel title={focus.name} extra={<InfoBtn i={focus.index} />}>
            <div className="pad stack">
              <span className="muted">{focus.label}</span>
              <strong className="big">{fmt(focus.actual, focus.unit)}</strong>
              <dl>
                <dt>Target</dt>
                <dd>{fmt(focus.target, focus.unit)}</dd>
                <dt>Achievement</dt>
                <dd>{fmt(focus.achievement, '%')}</dd>
                <dt>
                  Parent share <InfoBtn i={15} />
                </dt>
                <dd>{fmt(focus.share, '%')}</dd>
                {focus.gross != null && (
                  <>
                    <dt>Gross shortfall share</dt>
                    <dd>{fmt(focus.gross, '%')}</dd>
                  </>
                )}
                <dt>Records</dt>
                <dd>{focus.n}</dd>
              </dl>
              {focus.n < 5 && <div className="notice">Small sample. More evidence is needed.</div>}
              {anomaly(focus.values) && (
                <div className="notice">
                  Outside two standard deviations of the preceding monthly observations.
                </div>
              )}
              {d === 'Sales' && (
                <>
                  <p>
                    {focus.index === 9
                      ? 'No stage or segment plan is allocated. Exposure measures open, delayed value. '
                      : ''}
                    {delayed.length} delayed opportunities represent {fmt(sum(delayed, 'Deal_Value'))} in
                    potential exposure.
                  </p>
                  <dl>
                    <dt>
                      Win rate <InfoBtn i={10} />
                    </dt>
                    <dd>{fmt(measure(focus.items, d, p, 10).actual, '%')}</dd>
                    <dt>
                      Stage duration <InfoBtn i={12} />
                    </dt>
                    <dd>{fmt(measure(focus.items, d, p, 12).actual, ' days')}</dd>
                    {stage && (
                      <>
                        <dt>
                          Stage conversion <InfoBtn i={22} />
                        </dt>
                        <dd>{fmt(conversion, '%')}</dd>
                      </>
                    )}
                  </dl>
                </>
              )}
              <button onClick={() => inspect([...affected, ...focus.plans], focus.name, crumb(depth))}>
                View evidence ({affected.length + focus.plans.length})
              </button>
              {linked && (
                <button className="primary" onClick={() => go('Investigations', { id: linked.id })}>
                  Open investigation
                </button>
              )}
            </div>
          </Panel>
          {!!grouped.length && (
            <Panel title="Documented blockers">
              <div className="pad stack">
                {grouped.map((g) => (
                  <button key={g.label} className="claim" onClick={() => inspect(g.records, g.label)}>
                    {g.label}
                    <Badge>{g.records.length}</Badge>
                  </button>
                ))}
              </div>
            </Panel>
          )}
        </div>
      </div>
    </>
  )
}
function SaveView({ value }: { value: any }) {
  const { save, s, show } = useApp(),
    [name, set] = useState('')
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        if (await save({ ...s, views: { ...s.views, [name]: value } }, 'View saved', name)) show(null)
      }}
    >
      <DrawerTitle title="Save explorer view" />
      <div className="pad stack">
        <label>
          View name
          <input required value={name} onChange={(e) => set(e.target.value)} />
        </label>
        <button className="primary">Save view</button>
      </div>
    </form>
  )
}
