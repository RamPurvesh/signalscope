import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useId,
  type ReactNode as Node,
} from 'react'
import {
  ArrowUpDown,
  ArrowDown,
  ArrowUp,
  ChevronRight,
  ChevronLeft,
  Search,
  ChevronDown,
  X,
  Info,
  TrendingUp,
  Megaphone,
  Settings2,
  Boxes,
  Headphones,
  Landmark,
  Users,
  FileSearch,
  Inbox,
  Check,
  CalendarDays,
  BriefcaseBusiness,
  CalendarClock,
  Package,
  ChartNoAxesCombined,
  Cog,
  Wallet,
  LayoutGrid,
  Funnel,
} from 'lucide-react'
import {
  type State,
  type Row,
  type Range,
  type Action,
  departments,
  recordName,
  recordOwner,
  note,
  fmt,
  dateLabel,
  month,
  periodLabel,
  rangeFor,
  offset,
  today,
  owner,
} from '../shared/model'
import { type Finding, definitions, main, measure } from '../shared/analytics'
export type Save = (next: State, event: string, ref?: string, details?: string) => Promise<boolean>
export type Context = {
  s: State
  p: Range
  setP: (p: Range) => void
  go: (page: string, arg?: any) => void
  page: string
  arg: any
  save: Save
  show: (content: Node | null, modal?: boolean) => void
  data: Row[]
  findings: Finding[]
  active: Finding[]
  toast: (msg: string) => void
  inspect: (records: Row[], title?: string, why?: string) => void
  explain: (index: number) => void
  action: (i?: Finding, a?: Action) => void
  reset: () => void
  ai: boolean
  switchTo: (id: string) => void
  id: string
}
export const AppContext = createContext<Context>(null!)
export const useApp = () => useContext(AppContext)
export const deptIcons = [TrendingUp, Megaphone, Cog, Package, Headphones, Landmark, Users]
export const colors = ['blue', 'violet', 'teal', 'orange', 'cyan', 'green', 'pink']
export function Dept({ d }: { d: string }) {
  const idx = departments.indexOf(d),
    Icon = deptIcons[idx] || BriefcaseBusiness
  return (
    <span className="dept">
      <span className={'symbol ' + colors[idx]}>
        <Icon size={16} />
      </span>
      {d}
    </span>
  )
}
export function Avatar({ name }: { name: string }) {
  return (
    <span className={'avatar ' + colors[(name.charCodeAt(0) + name.length) % 7]}>
      {name
        .split(' ')
        .map((w) => w[0])
        .slice(0, 2)
        .join('')}
    </span>
  )
}
export function Person({ name }: { name: string }) {
  return (
    <span className="row gap6">
      <Avatar name={name} />
      {name}
    </span>
  )
}
export function Badge({
  children,
  tone = '',
  dot = false,
}: {
  children: Node
  tone?: string
  dot?: boolean
}) {
  if (!tone)
    tone = ['On track', 'Done', 'Resolved', 'Agreed', 'Completed', 'Excellent'].includes(
      String(children),
    )
      ? 'green'
      : ['Critical', 'Rejected', 'Overdue', 'Error'].includes(String(children))
        ? 'red'
        : ['At risk', 'High', 'Warning', 'In review'].includes(String(children))
          ? 'orange'
          : ['Medium', 'Open', 'In progress'].includes(String(children))
            ? 'blue'
            : 'grey'
  return (
    <span className={'badge ' + tone}>
      {dot && <i />}
      {children}
    </span>
  )
}
export function InfoBtn({ i }: { i: number }) {
  const a = useApp()
  return (
    <button
      className="bare muted"
      title={'How is ' + definitions[i][0] + ' calculated?'}
      onClick={() => a.explain(i)}
    >
      <Info size={15} />
    </button>
  )
}
export function Empty({
  title = 'No matching records',
  text = 'Change the period or filters to broaden this selection.',
  children,
}: {
  title?: string
  text?: string
  children?: Node
}) {
  return (
    <div className="empty">
      <Inbox size={29} />
      <h3>{title}</h3>
      <span>{text}</span>
      {children}
    </div>
  )
}
export function Panel({
  title,
  extra,
  children,
  cls = '',
}: {
  title?: Node
  extra?: Node
  children: Node
  cls?: string
}) {
  return (
    <section className={'panel ' + cls}>
      {(title || extra) && (
        <div className="panelHead">
          <h2>{title}</h2>
          <div className="row">{extra}</div>
        </div>
      )}
      {children}
    </section>
  )
}
export function Select({
  value,
  onChange,
  options,
  label,
  cls = '',
}: {
  value: string
  onChange: (v: string) => void
  options: (string | string[])[]
  label: string
  cls?: string
}) {
  return (
    <select className={cls} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((x) =>
        typeof x === 'string' ? (
          <option key={x}>{x}</option>
        ) : (
          <option key={x[0]} value={x[0]}>
            {x[1]}
          </option>
        ),
      )}
    </select>
  )
}
export function Tabs({
  tabs,
  value,
  onChange,
}: {
  tabs: string[]
  value: string
  onChange: (s: string) => void
}) {
  return (
    <div className="tabs">
      {tabs.map((t) => (
        <button key={t} className={t === value ? 'selected' : ''} onClick={() => onChange(t)}>
          {t}
        </button>
      ))}
    </div>
  )
}
export function Toggle({
  items,
  value,
  change,
}: {
  items: (string | [string, Node])[]
  value: string
  change: (s: string) => void
}) {
  return (
    <div className="toggle">
      {items.map((a) => {
        let [k, label] = typeof a === 'string' ? [a, a] : a
        return (
          <button key={k} className={value === k ? 'selected' : ''} onClick={() => change(k)}>
            {label}
          </button>
        )
      })}
    </div>
  )
}
export function Menu({
  trigger,
  children,
  cls = '',
  button = '',
  title,
}: {
  trigger: Node
  children: Node
  cls?: string
  button?: string
  title?: string
}) {
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const close = (e: Event) => {
      if (!ref.current?.contains(e.target as any)) ref.current?.removeAttribute('open')
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') ref.current?.removeAttribute('open')
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [])
  return (
    <details className={'menu ' + cls} ref={ref}>
      <summary title={title} className={button}>
        {trigger}
      </summary>
      <div
        className="popover"
        onClick={(e) => {
          if ((e.target as Element).closest('button')) ref.current?.removeAttribute('open')
        }}
      >
        {children}
      </div>
    </details>
  )
}
export function Period() {
  const { s, p, setP, show } = useApp()
  const base = s.anchor,
    y = base.slice(0, 4),
    m = +base.slice(5, 7),
    q = month(-((m - 1) % 3), base)
  const ranges: [string, Range][] = [
    ['Latest complete month', rangeFor(base)],
    ['Current month', rangeFor(month())],
    ['Previous month', rangeFor(month(-1, p.start))],
    ['Quarter', { start: q + '-01', end: rangeFor(month(2, q)).end }],
    ['Year', { start: y + '-01-01', end: y + '-12-31' }],
  ]
  return (
    <Menu
      cls="period"
      button="btn"
      trigger={
        <>
          <CalendarDays size={16} />
          {periodLabel(p)}
          <ChevronDown size={15} />
        </>
      }
    >
      <small>Reporting period</small>
      {ranges.map(([k, r]) => (
        <button key={k} onClick={() => setP(r)}>
          {k}
          {p.start === r.start && p.end === r.end && <Check size={15} />}
        </button>
      ))}
      <button onClick={() => show(<DateForm />, true)}>Custom date range</button>
      <hr />
      {Array.from({ length: 12 }, (_, i) => month(-i, base)).map((b) => (
        <button key={b} onClick={() => setP(rangeFor(b))}>
          {dateLabel(b + '-01', true)}
        </button>
      ))}
    </Menu>
  )
}
function DateForm() {
  const { setP, p, show } = useApp()
  const [r, set] = useState(p)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        setP(r)
        show(null)
      }}
    >
      <DrawerTitle title="Custom reporting period" />
      <div className="pad stack">
        <label>
          Start date
          <input
            type="date"
            required
            value={r.start}
            onChange={(e) => set({ ...r, start: e.target.value })}
          />
        </label>
        <label>
          End date
          <input
            type="date"
            min={r.start}
            required
            value={r.end}
            onChange={(e) => set({ ...r, end: e.target.value })}
          />
        </label>
        <p>Monthly targets are compared only for full months.</p>
        <button className="primary">Apply range</button>
      </div>
    </form>
  )
}
export function Heading({
  title,
  sub,
  children,
  period = true,
  back,
}: {
  title: string
  sub?: Node
  children?: Node
  period?: boolean
  back?: string
}) {
  const { go } = useApp()
  return (
    <div className="heading">
      <div>
        {back && (
          <button className="link crumb" onClick={() => go(back)}>
            {back}
            <ChevronRight size={14} />
          </button>
        )}
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
      <div className="row wrap">
        {period && <Period />}
        {children}
      </div>
    </div>
  )
}
export function DrawerTitle({ title, sub }: { title: string; sub?: string }) {
  const { show } = useApp()
  return (
    <div className="drawerTitle">
      <div>
        {sub && <small>{sub}</small>}
        <h2>{title}</h2>
      </div>
      <button title="Close" className="icon bare" onClick={() => show(null)} type="button">
        <X />
      </button>
    </div>
  )
}
export function Definition({ index }: { index: number }) {
  let [name, unit, direction, formula] = definitions[index]
  return (
    <>
      <DrawerTitle title={name} sub="How is this calculated?" />
      <div className="pad stack">
        <Badge tone="blue">{direction === 'higher' ? 'Higher is better' : 'Lower is better'}</Badge>
        <h3>Calculation</h3>
        <p>{formula}</p>
        <h3>Reading the result</h3>
        <p>
          Amounts use EUR. Percentage changes in rates are reported in percentage points. A dash means a
          value, a valid denominator or a comparable plan is missing.
        </p>
        <p>
          Growth achievement is actual divided by target. For costs and durations the ratio is reversed.
          Below 85% is critical, below 100% is at risk.
        </p>
      </div>
    </>
  )
}
export function Evidence({
  records,
  title = 'Source records',
  why,
}: {
  records: Row[]
  title?: string
  why?: string
}) {
  const [q, setQ] = useState(''),
    [limit, setLimit] = useState(25)
  const rows = records.filter((r) => Object.values(r).join(' ').toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <DrawerTitle title={title} sub={'Evidence · ' + records.length + ' records'} />
      <div className="pad stack">
        {why && <p>{why}</p>}
        <SearchBox q={q} set={setQ} placeholder="Find a source record" />
        {!rows.length && <Empty />}
        {rows.slice(0, limit).map((r, i) => (
          <details className="record" key={r._id + i} open={i === 0}>
            <summary>
              <ChevronRight size={16} />
              <div>
                <b>{recordName(r)}</b>
                <span>
                  {r._dept} · {r._id}
                </span>
              </div>
              {r.Deal_Value != null && <b>{fmt(r.Deal_Value)}</b>}
            </summary>
            <div className="pad stack">
              <p>
                {r._source} · {dateLabel(r._date)} · {recordOwner(r)}
              </p>
              {note(r) && <blockquote>{note(r)}</blockquote>}
              <dl>
                {Object.entries(r)
                  .filter(([k, v]) => !k.startsWith('_') && v !== '')
                  .map(([k, v]) => (
                    <React.Fragment key={k}>
                      <dt>{k.replaceAll('_', ' ')}</dt>
                      <dd>{String(v)}</dd>
                    </React.Fragment>
                  ))}
              </dl>
            </div>
          </details>
        ))}
        {rows.length > limit && <button onClick={() => setLimit(limit + 25)}>Show more</button>}
      </div>
    </>
  )
}
export function SearchBox({
  q,
  set,
  placeholder = 'Search records',
}: {
  q: string
  set: (s: string) => void
  placeholder?: string
}) {
  return (
    <div className="searchbox">
      <Search size={16} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={q}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  )
}
export type Col<T> = [string, (v: T) => Node, ((v: T) => any)?, string?]
export function Table<T>({
  rows,
  cols,
  search = true,
  size = 15,
  onRow,
  toolbar,
  empty,
  cls = '',
}: {
  rows: T[]
  cols: Col<T>[]
  search?: boolean
  size?: number
  onRow?: (v: T) => void
  toolbar?: Node
  empty?: Node
  cls?: string
}) {
  const [sort, setSort] = useState([-1, 1]),
    [q, setQ] = useState(''),
    [page, setPage] = useState(0)
  const filtered = q
    ? rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q.toLowerCase()))
    : rows
  const [idx, dir] = sort,
    fn = cols[idx]?.[2] || cols[idx]?.[1]
  const ordered = fn
    ? [...filtered].sort((a, b) => {
        let x = fn(a),
          y = fn(b)
        return (
          dir *
          (typeof x === 'number' && typeof y === 'number'
            ? x - y
            : String(x).localeCompare(String(y), undefined, { numeric: true }))
        )
      })
    : filtered
  const last = Math.max(0, Math.ceil(ordered.length / size) - 1),
    pg = Math.min(page, last)
  return (
    <>
      {(search || toolbar) && (
        <div className="toolbar">
          {search && (
            <SearchBox
              q={q}
              set={(v) => {
                setQ(v)
                setPage(0)
              }}
            />
          )}
          {toolbar}
        </div>
      )}
      <div className={'scroll ' + cls}>
        <table>
          <thead>
            <tr>
              {cols.map(([name, render, key, c], i) => (
                <th className={c} key={i}>
                  {name && c !== 'fixed' ? (
                    <button onClick={() => setSort([i, i === idx ? -dir : 1])}>
                      {name}
                      {idx === i ? (
                        dir > 0 ? (
                          <ArrowUp />
                        ) : (
                          <ArrowDown />
                        )
                      ) : (
                        <ArrowUpDown className="sortIcon" />
                      )}
                    </button>
                  ) : (
                    name
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ordered.slice(pg * size, (pg + 1) * size).map((r, i) => (
              <tr
                key={i}
                className={onRow ? 'clickable' : ''}
                onClick={(e) => {
                  if (!(e.target as Element).closest('button,select,a,input')) onRow?.(r)
                }}
              >
                {cols.map(([, render, , c], j) => (
                  <td key={j} className={c}>
                    {render(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!ordered.length && (empty || <Empty />)}
      {last > 0 && (
        <div className="pager">
          <span>
            {pg * size + 1}–{Math.min((pg + 1) * size, ordered.length)} of {ordered.length}
          </span>
          <button aria-label="Previous page" disabled={!pg} onClick={() => setPage(pg - 1)}>
            <ChevronLeft />
          </button>
          <button aria-label="Next page" disabled={pg === last} onClick={() => setPage(pg + 1)}>
            <ChevronRight />
          </button>
        </div>
      )}
    </>
  )
}
export function Records({ rows }: { rows: Row[] }) {
  const { inspect } = useApp()
  return (
    <Table
      rows={rows}
      onRow={(r) => inspect([r])}
      cols={[
        [
          'Record',
          (r) => (
            <button className="link" onClick={() => inspect([r])}>
              {r._id}
            </button>
          ),
          (r) => r._id,
        ],
        ['Name', recordName],
        ['Market', (r) => r.Market || '—'],
        ['Owner', recordOwner],
        ['Date', (r) => r._date],
        ['Status', (r) => r.Deal_Status || r.Status || r.Payment_Status || r.Priority || '—'],
        ['Value', (r) => fmt(r.Deal_Value ?? r.Actual_Amount), (r) => r.Deal_Value],
        ['Evidence', (r) => <span className="truncate">{note(r) || '—'}</span>, note],
      ]}
    />
  )
}
export function Spark({ values, color = 'green' }: { values: (number | null)[]; color?: string }) {
  const id = useId(),
    nums = values.filter((x) => x != null) as number[],
    min = Math.min(...nums),
    max = Math.max(...nums)
  if (nums.length < 2) return <>—</>
  const line = nums
    .map((x, i) =>
      [2 + (i * 78) / (nums.length - 1), 22 - (18 * (x - min)) / (max - min || 1)].join(','),
    )
    .join(' ')
  return (
    <svg
      viewBox="0 0 82 28"
      className={'spark ink-' + color}
      aria-label={nums.map((n) => n.toFixed(1)).join(', ')}
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".18" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={'2,28 ' + line + ' 80,28'} fill={'url(#' + id + ')'} />
      <polyline
        points={line}
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  )
}
