import { useState, type FormEvent } from 'react'
import {
  Check,
  ChevronRight,
  Plus,
  Clock3,
  ArrowRight,
  MessageSquare,
  FileText,
  ThumbsDown,
  ThumbsUp,
  Network,
  Workflow,
  UserRound,
  BookOpen,
  CalendarClock,
  List,
  Columns3,
  Link,
  RefreshCw,
  ShieldCheck,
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
  Tabs,
  Toggle,
} from './ui'
import {
  type Row,
  type Action,
  type Decision,
  departments,
  owner,
  owners,
  fmt,
  previous,
  today,
  unique,
  periodLabel,
  inRange,
  ratio,
  sum,
  now,
  note,
  dateLabel,
  month,
  offset,
  rangeFor,
  recordName,
  recordOwner,
} from '../shared/model'
import {
  decisionFor,
  issueContext,
  measure,
  main,
  breakdown,
  trend,
  investigate,
  definitions,
  anomaly,
  type Finding,
  dependencies,
  themes,
  stalled,
  categories,
  primary,
  open,
} from '../shared/analytics'
import { api } from './storage'
const statusList = ['To do', 'In progress', 'Done']
export function Investigations() {
  const { s, id, p, arg, go, findings, active, action, save, show, inspect, ai, toast } = useApp()
  const [tab, setTab] = useState(arg?.tab || 'Overview'),
    [dept, setDept] = useState(arg?.dept || ''),
    [state, setStatus] = useState(''),
    [suggestions, setSuggestions] = useState<any[]>([]),
    [busy, setBusy] = useState(false)
  const f = findings.find((i) => i.id === arg?.id)
  const status = (i: Finding) => decisionFor(s.decisions, i, p).status || 'Open',
    assigned = (i: Finding) => decisionFor(s.decisions, i, p).owner || owner(i.dept)
  if (!arg?.id)
    return (
      <>
        <Heading title="Investigations" sub={active.length + ' open findings · Local analysis'}>
          <button onClick={() => go('Performance Explorer', { auto: true })} className="primary">
            Investigate automatically
          </button>
        </Heading>
        <Panel title="Performance findings">
          <Table
            rows={findings.filter((i) => (!dept || dept === i.dept) && (!state || status(i) === state))}
            toolbar={
              <>
                <Select
                  label="Department"
                  options={[['', 'All departments'], ...departments]}
                  value={dept}
                  onChange={setDept}
                />
                <Select
                  label="Status"
                  options={[['', 'All statuses'], 'Open', 'Resolved']}
                  value={state}
                  onChange={setStatus}
                />
              </>
            }
            onRow={(i) => go('Investigations', { id: i.id })}
            cols={[
              [
                'Investigation',
                (i) => (
                  <button className="link" onClick={() => go('Investigations', { id: i.id })}>
                    {i.title}
                  </button>
                ),
                (i) => i.title,
              ],
              ['ID', (i) => i.id],
              ['Priority', (i) => <Badge dot>{i.priority}</Badge>, (i) => i.priority],
              ['Department', (i) => i.dept],
              ['Exposure', (i) => fmt(i.exposure || null), (i) => i.exposure],
              ['Records', (i) => i.records.length],
              ['Owner', (i) => <Person name={assigned(i)} />, assigned],
              ['Status', (i) => <Badge>{status(i)}</Badge>, status],
            ]}
          />
        </Panel>
      </>
    )
  if (!f)
    return (
      <>
        <Heading back="Investigations" title="Investigation history" />
        <Panel>
          <Empty
            title="This signal is absent in this period"
            text="Select a previous period or review recorded decisions and actions."
          >
            <button onClick={() => go('Activity History')}>Activity history</button>
          </Empty>
        </Panel>
      </>
    )
  const decision = decisionFor(s.decisions, f, p),
    resolved = decision.status === 'Resolved',
    log = s.log.filter(
      (l) => l.ref === f.id || s.actions.some((a) => a.issue === f.id && a.id === l.ref),
    )
  const records = f.records,
    delayed = records.filter((r) => stalled(r, p)),
    relevant = delayed.length ? delayed : records
  const linked = dependencies(
    f.dept === 'Sales'
      ? relevant
      : s.rows.filter((r) =>
          records.some(
            (t) =>
              t.Related_Opportunity_ID === r._id ||
              (r.Related_Ticket_ID === t.Related_Ticket_ID && !!t.Related_Ticket_ID),
          ),
        ),
    s.rows,
  )
  const evidence = unique([...records, ...f.reference])
  const groups = themes(relevant, s.rules)
  const dep = measure(s.rows, f.dept, p),
    prev = measure(s.rows, f.dept, previous(p))
  const past = investigate(s.rows, previous(p)).find((i) => i.id === f.id && i.title === f.title)
  const assign = async (patch: Decision, event: string, rule = '') => {
    const detail = Object.values(patch).join(' · ')
    const next = {
      ...decision,
      ...patch,
      refs: records.map((r) => r._id),
      detected: decision.detected || s.updated,
      updated: now(),
      title: f.title,
      dept: f.dept,
    }
    const rules = rule && patch.classification ? { ...s.rules, [rule]: patch.classification } : s.rules
    if (
      await save(
        { ...s, rules, decisions: { ...s.decisions, [issueContext(f, p)]: next } },
        event,
        f.id,
        detail,
      )
    )
      show(null)
  }
  const analyze = async () => {
    show(null)
    setBusy(true)
    try {
      const r = await api('analyze/' + id, {
        consent: true,
        ids: unique([...relevant, ...linked.map((l) => l.t)])
          .slice(0, 60)
          .map((r) => r._id),
      })
      setSuggestions(r.findings)
      if (r.error) toast(r.error)
    } catch {
      toast('AI unavailable. Local analysis is active.')
    } finally {
      setBusy(false)
    }
  }
  const promptAI = () =>
    show(
      <>
        <DrawerTitle title="Request AI classification?" />
        <div className="pad stack">
          <p>
            Share IDs and excerpts from up to 60 relevant records with OpenAI for this request. Only
            proceed if your organization permits this transfer. Local analysis remains available.
          </p>
          <button className="primary" onClick={analyze}>
            Consent and analyze
          </button>
        </div>
      </>,
      true,
    )
  const source = () => inspect(evidence, f.title, f.description)
  const issueActions = s.actions.filter((a) => a.issue === f.id)
  return (
    <>
      <Heading
        title={f.title}
        back="Investigations"
        sub={
          <>
            <b>{f.id}</b>
            <Badge dot>{f.priority}</Badge>
            <Badge>{status(f)}</Badge>
            <span>{f.dept}</span>
          </>
        }
      >
        <button onClick={() => go('Reports', { issue: f.id, preview: true })}>
          <FileText />
          Briefing
        </button>
        <button className="primary" onClick={() => action(f)}>
          <Plus />
          Create action
        </button>
      </Heading>
      <Panel cls="issueMeta">
        <div className="toolbar">
          <Person name={assigned(f)} />
          <button
            className="link"
            onClick={() => show(<Review issue={f} onSave={assign} assignOnly />, true)}
          >
            Assign
          </button>
          <span>Detected {dateLabel(decision.detected || s.updated)}</span>
          <span>Updated {dateLabel(decision.updated || s.updated)}</span>
          <span>
            Exposure <b>{fmt(f.exposure || null)}</b> <InfoBtn i={23} />
          </span>
          <div className="fill" />
          <button
            className="small"
            onClick={() =>
              assign(
                { status: resolved ? 'Open' : 'Resolved' },
                resolved ? 'Investigation reopened' : 'Investigation resolved',
              )
            }
          >
            {resolved ? 'Reopen' : 'Mark resolved'}
          </button>
        </div>
      </Panel>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={['Overview', 'Evidence', 'Affected Records', 'Dependencies', 'Actions', 'Timeline']}
      />
      {tab === 'Overview' && (
        <div className="workGrid">
          <div className="stack">
            <Panel title="Business finding" extra={<Badge tone="blue">Verified figures</Badge>}>
              <div className="pad stack">
                <button className="claim lead" onClick={source}>
                  {f.description}
                  <ChevronRight />
                </button>
                <p>
                  {f.dept} · {dep.label} is {fmt(dep.actual, dep.unit)} against{' '}
                  {fmt(dep.target, dep.unit)}. The previous period recorded {fmt(prev.actual, prev.unit)}
                  .
                </p>
                <div className="row wrap">
                  <Spark
                    values={trend(s.rows, f.dept, p)}
                    color={dep.status === 'On track' ? 'green' : 'red'}
                  />
                  <Badge>{dep.status}</Badge>
                  {past && (
                    <button
                      className="link"
                      onClick={() => inspect(past.records, 'Previous period', past.description)}
                    >
                      Also detected last period
                    </button>
                  )}
                </div>
                <div className="row wrap">
                  <button onClick={() => go('Performance Explorer', { dept: f.dept, auto: true })}>
                    Investigate breakdown
                  </button>
                  <button onClick={source}>View sources</button>
                </div>
              </div>
            </Panel>
            <Panel title="Contributing factors" extra={<Badge tone="grey">Local analysis</Badge>}>
              <div className="pad stack">
                <p>
                  {delayed.length
                    ? 'Documented reasons on delayed deals, ranked by exposure.'
                    : 'Themes extracted from record notes.'}{' '}
                  These are potential contributors. A direct cause has not been established.
                </p>
                {groups.map((g) => (
                  <button
                    key={g.label}
                    className="factor"
                    onClick={() =>
                      inspect(
                        g.records,
                        g.label,
                        'Local rules matched source notes or a recorded delay reason.',
                      )
                    }
                  >
                    <span>{g.label}</span>
                    <b>{g.records.length} records</b>
                    <strong>{fmt(g.total || null)}</strong>
                    <ChevronRight size={16} />
                  </button>
                ))}
              </div>
            </Panel>
          </div>
          <div className="stack">
            <Panel title="Recommended next step">
              <div className="pad stack">
                <h3>{f.action}</h3>
                <Person name={assigned(f)} />
                <p>
                  Follow up by {dateLabel(offset(today(), 7))}. Confirm ownership and the expected
                  outcome.
                </p>
                <button onClick={() => setTab('Dependencies')}>
                  Review dependencies ({linked.length})
                </button>
              </div>
            </Panel>
            <Panel
              title="Review finding"
              extra={decision.feedback && <Badge>{decision.feedback}</Badge>}
            >
              <div className="pad stack">
                <div className="row wrap">
                  <button onClick={() => assign({ feedback: 'Agreed' }, 'Finding agreed')}>
                    <ThumbsUp />
                    Agree
                  </button>
                  <button onClick={() => assign({ feedback: 'Rejected' }, 'Finding rejected')}>
                    <ThumbsDown />
                    Reject
                  </button>
                </div>
                {decision.classification && <b>{decision.classification}</b>}
                {decision.context && <blockquote>{decision.context}</blockquote>}
                <button onClick={() => show(<Review issue={f} onSave={assign} />)}>
                  Correct or add context
                </button>
              </div>
            </Panel>
            <Panel title="Evidence limits">
              <div className="pad stack">
                <p>
                  {records.length < 5 ? 'Small sample. ' : ''}
                  {relevant.filter((r) => !note(r)).length} relevant records lack explanatory notes.
                  Check for alternative explanations such as reporting lag or changes in mix. Open value
                  is not a realized loss.
                </p>
              </div>
            </Panel>
          </div>
        </div>
      )}
      {tab === 'Evidence' && (
        <>
          <Panel
            title="Evidence register"
            extra={
              <>
                <Badge>{ai ? 'Local + optional AI' : 'Local analysis'}</Badge>
                {ai && (
                  <button onClick={promptAI} disabled={busy}>
                    {busy ? 'Analyzing…' : 'Request AI review'}
                  </button>
                )}
              </>
            }
          >
            <div className="pad stack">
              <button className="claim" onClick={source}>
                <Badge tone="green">Verified fact</Badge>
                {f.description}
                <ChevronRight />
              </button>
              {groups.map((g) => (
                <button className="claim" key={g.label} onClick={() => inspect(g.records, g.label)}>
                  <Badge tone="blue">Documented theme</Badge>
                  {g.label} · {g.records.length} records
                  <ChevronRight />
                </button>
              ))}
              {suggestions.map((g, i) => (
                <button
                  key={i}
                  className="claim"
                  onClick={() =>
                    inspect(
                      s.rows.filter((r) => r._id === g.id),
                      g.category,
                    )
                  }
                >
                  <Badge>AI suggestion</Badge>
                  {g.category} · “{g.excerpt}”<ChevronRight />
                </button>
              ))}
              <div className="notice">
                Hypothesis only · Similar timing or a shared product may point to a common blocker.
                Confirm it with the record owners.
              </div>
            </div>
          </Panel>
          <Panel title="Supporting records">
            <Records rows={unique([...evidence, ...linked.map((l) => l.t)])} />
          </Panel>
        </>
      )}
      {tab === 'Affected Records' && (
        <Panel title={records.length + ' affected records'}>
          <Records rows={records} />
        </Panel>
      )}
      {tab === 'Dependencies' && <Dependencies links={linked} />}
      {tab === 'Actions' && (
        <Panel title="Linked actions">
          <ActionList rows={issueActions} />
        </Panel>
      )}
      {tab === 'Timeline' && (
        <Panel title="Investigation timeline">
          <div className="pad stack">
            {log.map((l, i) => (
              <div className="event" key={i}>
                <b>{l.event}</b>
                <p>
                  {new Date(l.time).toLocaleString()} · {l.details}
                </p>
              </div>
            ))}
            <div className="event">
              <b>Signal detected</b>
              <p>
                {f.description} · {periodLabel(p)}
              </p>
            </div>
          </div>
        </Panel>
      )}
    </>
  )
}
function Review({
  issue,
  onSave,
  assignOnly = false,
}: {
  issue: Finding
  onSave: (patch: Decision, event: string, rule?: string) => void
  assignOnly?: boolean
}) {
  const { s, p } = useApp(),
    d = decisionFor(s.decisions, issue, p)
  const [person, set] = useState(d.owner || owner(issue.dept)),
    [text, context] = useState(d.context || ''),
    [category, classify] = useState(d.classification || ''),
    [rule, select] = useState('')
  return (
    <>
      <DrawerTitle title={assignOnly ? 'Assign investigation' : 'Review classification'} />
      <div className="pad stack">
        {assignOnly ? (
          <label>
            Investigation owner
            <Select label="Investigation owner" value={person} onChange={set} options={owners} />
          </label>
        ) : (
          <>
            <label>
              Corrected classification
              <Select
                value={category}
                onChange={classify}
                options={[['', 'Keep current classification'], ...categories]}
                label="Classification"
              />
            </label>
            {category && (
              <label>
                Apply this rule to future matching reasons
                <Select
                  label="Save rule"
                  options={[
                    ['', 'This finding only'],
                    ...unique(issue.records.map((r) => r.Delay_Reason).filter(Boolean)),
                  ]}
                  value={rule}
                  onChange={select}
                />
              </label>
            )}
            <label>
              Context
              <textarea value={text} onChange={(e) => context(e.target.value)} />
            </label>
          </>
        )}
        <button
          className="primary"
          onClick={() =>
            onSave(
              assignOnly ? { owner: person } : { context: text, classification: category },
              assignOnly ? 'Investigation assigned' : 'Review saved',
              rule,
            )
          }
        >
          Save changes
        </button>
      </div>
    </>
  )
}
function Dependencies({ links }: { links: ReturnType<typeof dependencies> }) {
  const { inspect, p } = useApp(),
    [mode, set] = useState('Diagram'),
    [filters, filter] = useState<Record<string, string>>({})
  type L = (typeof links)[number]
  const choices: Record<string, (l: L) => string> = {
    Department: (l) => l.dept,
    Market: (l) => l.r.Market,
    Product: (l) => l.r.Product,
    Customer: (l) => l.r.Account_Name,
    Strength: (l) => l.kind,
    Exposure: (l) => (stalled(l.r, p) ? 'Exposed' : 'No exposure'),
  }
  const selected = links.filter((l) =>
    Object.entries(filters).every(([k, v]) => !v || choices[k](l) === v),
  )
  const click = (l: L) =>
    inspect(
      unique([l.t, l.r]),
      l.kind + ' relationship',
      l.via +
        ' · ' +
        (l.kind === 'Inferred'
          ? 'Hypothesis only. No explicit record link.'
          : 'Direct ID or stated dependency.'),
    )
  return (
    <Panel
      title="Cross-department dependencies"
      extra={<Toggle items={['Diagram', 'Table']} value={mode} change={set} />}
    >
      <div className="toolbar">
        {Object.entries(choices).map(([k, fn]) => (
          <Select
            key={k}
            label={k}
            options={[['', k], ...unique(links.map(fn).filter(Boolean))]}
            value={filters[k] || ''}
            onChange={(v) => filter({ ...filters, [k]: v })}
          />
        ))}
      </div>
      {mode === 'Diagram' ? (
        <div className="pad stack">
          <div className="legend">
            <span>━━ Documented</span>
            <span>┄┄ Inferred</span>
            <span>Relationships do not prove causation.</span>
          </div>
          {unique(selected.map((l) => l.kind + l.dept + l.r.Current_Stage)).map((key) => {
            const ls = selected.filter((l) => l.kind + l.dept + l.r.Current_Stage === key),
              l = ls[0],
              items = unique(ls.map((x) => x.r))
            return (
              <button
                key={key}
                className={'chain ' + l.kind}
                onClick={() =>
                  inspect(
                    unique(ls.flatMap((x) => [x.t, x.r])),
                    l.dept + ' · ' + l.kind,
                    l.kind === 'Inferred'
                      ? 'Shared market, product and month. Hypothesis only.'
                      : 'Shared identifiers or named dependency.',
                  )
                }
              >
                <span>
                  {l.dept}
                  <small>{l.kind}</small>
                </span>
                <i />
                <span>
                  {l.r.Current_Stage || 'Sales'}
                  <small>{items.length} opportunities</small>
                </span>
                <i />
                <span>
                  {fmt(
                    sum(
                      items.filter((r) => stalled(r, p)),
                      'Deal_Value',
                    ),
                  )}
                  <small>Potential exposure</small>
                </span>
              </button>
            )
          })}
          {!selected.length && (
            <Empty
              title="No linked dependencies"
              text="Check matching ticket IDs, customer references or stated dependencies."
            />
          )}
          <p>
            Inspect a path for original records. An opportunity may be referenced in multiple paths.
            Exposure across paths is not additive.
          </p>
        </div>
      ) : (
        <Table
          rows={selected}
          onRow={click}
          cols={[
            ['Department', (l) => l.dept],
            [
              'Source',
              (l) => (
                <button className="link" onClick={() => click(l)}>
                  {l.t._id}
                </button>
              ),
              (l) => l.t._id,
            ],
            ['Relationship', (l) => l.via],
            ['Strength', (l) => l.kind],
            ['Opportunity', (l) => l.r._id],
            ['Exposure', (l) => fmt(stalled(l.r, p) ? l.r.Deal_Value : 0)],
          ]}
        />
      )}
    </Panel>
  )
}
export function ActionForm({ issue, existing }: { issue?: Finding; existing?: Action }) {
  const { s, p, save, show, findings } = useApp()
  const [comment, setComment] = useState('')
  const d = issue?.dept || departments[0]
  const [a, set] = useState<Action>(
    existing || {
      id: 'ACT-' + (100 + s.actions.length),
      title: issue?.action || '',
      issue: issue?.id || '',
      dept: d,
      owner: (issue && decisionFor(s.decisions, issue, p).owner) || owner(d),
      priority: issue?.priority || 'Medium',
      due: offset(today(), 7),
      status: 'To do',
      outcome: 'Return the primary KPI to target',
      baseline: measure(s.rows, d, p).actual,
      period: p.end.slice(0, 7),
      comments: [],
    },
  )
  const change = (key: string, v: string) =>
    set({
      ...a,
      [key]: v,
      ...(key === 'dept' ? { owner: owner(v), baseline: measure(s.rows, v, p).actual } : {}),
    })
  const input = (key: keyof Action, label: string, opts?: (string | string[])[], type = 'text') => (
    <label>
      {label}
      {opts ? (
        <Select label={label} options={opts} value={String(a[key])} onChange={(v) => change(key, v)} />
      ) : (
        <input
          required
          type={type}
          value={String(a[key])}
          onChange={(e) => change(key, e.target.value)}
        />
      )}
    </label>
  )
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const updated = comment
      ? { ...a, comments: [...a.comments, now().slice(0, 10) + ' · ' + comment] }
      : a
    const next = existing ? s.actions.map((i) => (i.id === a.id ? updated : i)) : [updated, ...s.actions]
    if (
      await save(
        { ...s, actions: next },
        existing ? 'Action updated' : 'Action created',
        a.id,
        a.title + ' · ' + a.status + ' · ' + a.owner + ' · ' + comment,
      )
    )
      show(null)
  }
  return (
    <form onSubmit={submit}>
      <DrawerTitle title={existing ? 'Edit corrective action' : 'Create corrective action'} sub={a.id} />
      <div className="pad stack">
        {input('title', 'Action title')}
        {input('issue', 'Linked investigation', [
          ['', 'No linked investigation'],
          ...findings.map((f) => [f.id, f.title]),
        ])}
        <div className="formGrid">
          {input('dept', 'Department', departments)}
          {input('owner', 'Assigned owner', owners)}
          {input('priority', 'Priority', ['Critical', 'High', 'Medium', 'Low'])}
          {input('due', 'Due date', undefined, 'date')}
          {input('status', 'Status', statusList)}
          <label>
            Baseline · {primary(a.dept)[0]}
            <b>{fmt(a.baseline, primary(a.dept)[1])}</b>
          </label>
        </div>
        {input('outcome', 'Expected outcome')}
        {a.comments.map((v, i) => (
          <blockquote key={i}>{v}</blockquote>
        ))}
        <label>
          Add comment
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} />
        </label>
        <button className="primary">{existing ? 'Save changes' : 'Create action'}</button>
      </div>
    </form>
  )
}
function ActionList({ rows }: { rows: Action[] }) {
  const { s, action, save, p, go } = useApp()
  function follow(a: Action) {
    const latest = s.rows
      .filter((r) => r._dept === a.dept && main(r))
      .map((r) => r._date.slice(0, 7))
      .sort()
      .at(-1)
    if (!latest || a.baseline == null || latest < a.period) return '—'
    const m = measure(s.rows, a.dept, rangeFor(latest))
    if (m.actual == null) return '—'
    const diff = m.actual - a.baseline
    return (
      <span
        title={'Latest available · ' + latest}
        className={!diff ? 'muted' : (m.dir === 'lower' ? diff < 0 : diff > 0) ? 'positive' : 'negative'}
      >
        {fmt(m.actual, m.unit)} ({fmt(diff, m.unit === '%' ? ' pp' : m.unit, true)})
      </span>
    )
  }
  return (
    <Table
      rows={rows}
      onRow={(a) => action(undefined, a)}
      cols={[
        [
          'Action',
          (a) => (
            <button className="link" onClick={() => action(undefined, a)}>
              {a.title}
            </button>
          ),
          (a) => a.title,
        ],
        ['ID', (a) => a.id],
        ['Status', (a) => <Badge>{a.status}</Badge>, (a) => a.status],
        [
          'Due date',
          (a) => (
            <span className={a.due < today() && a.status !== 'Done' ? 'ink-red' : ''}>
              {dateLabel(a.due)}
            </span>
          ),
          (a) => a.due,
        ],
        ['Owner', (a) => <Person name={a.owner} />, (a) => a.owner],
        ['Priority', (a) => a.priority],
        [
          'Investigation',
          (a) => (
            <button className="link" onClick={() => go('Investigations', { id: a.issue })}>
              {a.issue}
            </button>
          ),
          (a) => a.issue,
        ],
        ['Baseline', (a) => fmt(a.baseline, primary(a.dept)[1])],
        ['Follow-up', follow, (a) => a.dept],
        [
          '',
          (a) => (
            <button
              className="small"
              onClick={() =>
                save(
                  {
                    ...s,
                    actions: s.actions.map((b) =>
                      b === a ? { ...a, status: a.status === 'Done' ? 'To do' : 'Done' } : b,
                    ),
                  },
                  a.status === 'Done' ? 'Action reopened' : 'Action completed',
                  a.id,
                  a.title,
                )
              }
            >
              {a.status === 'Done' ? 'Reopen' : 'Complete'}
            </button>
          ),
        ],
        ['Department', (a) => a.dept],
      ]}
    />
  )
}
export function Actions() {
  const { action, s } = useApp(),
    [mode, set] = useState('List'),
    [status, filter] = useState(''),
    [d, dept] = useState(''),
    [o, person] = useState('')
  const rows = s.actions.filter(
    (a) =>
      (!status ||
        status === a.status ||
        (status === 'Overdue' && a.due < today() && a.status !== 'Done')) &&
      (!d || d === a.dept) &&
      (!o || o === a.owner),
  )
  return (
    <>
      <Heading
        title="Action Center"
        sub="Compare the latest observed KPI with its baseline. Changes do not establish impact."
        period={false}
      >
        <button className="primary" onClick={() => action()}>
          <Plus />
          Create action
        </button>
      </Heading>
      <div className="row wrap">
        <Select
          label="Status filter"
          options={[['', 'All statuses'], 'Overdue', ...statusList]}
          value={status}
          onChange={filter}
        />
        <Select
          label="Department filter"
          options={[['', 'All departments'], ...departments]}
          value={d}
          onChange={dept}
        />
        <Select
          label="Owner filter"
          options={[['', 'All owners'], ...owners]}
          value={o}
          onChange={person}
        />
        <div className="fill" />
        <Toggle items={['List', 'Kanban']} value={mode} change={set} />
      </div>
      {mode === 'List' ? (
        <Panel title={'Corrective actions · ' + rows.length}>
          <ActionList rows={rows} />
        </Panel>
      ) : (
        <div className="three">
          {statusList.map((k) => (
            <div key={k} className="stack">
              <h3>{k}</h3>
              {rows
                .filter((a) => a.status === k)
                .map((a) => (
                  <button
                    key={a.id}
                    onClick={() => action(undefined, a)}
                    className="panel pad task stack"
                  >
                    <Badge>{a.priority}</Badge>
                    <b>{a.title}</b>
                    <Person name={a.owner} />
                    <span className="muted">
                      {a.id} · {dateLabel(a.due)}
                    </span>
                  </button>
                ))}
            </div>
          ))}
        </div>
      )}
    </>
  )
}
