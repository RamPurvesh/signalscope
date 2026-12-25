import { useState, useMemo } from 'react'
import {
  FileText,
  Download,
  Printer,
  FileSpreadsheet,
  Database,
  ShieldCheck,
  HardDrive,
  Settings,
  BookOpen,
  CalendarClock,
  ListChecks,
  Network,
  ChartColumn,
  Building2,
  ChevronRight,
  RefreshCw,
  LockKeyhole,
} from 'lucide-react'
import { useApp, Badge, Dept, Panel, Heading, InfoBtn, Table, Empty, Select, DrawerTitle } from './ui'
import { departments, unique, periodLabel, owner, previous, fmt, offset } from '../shared/model'
import { definitions, main, measure } from '../shared/analytics'
import { reportNames, reportFor } from '../shared/reports'
import { local } from './storage'
const descriptions = [
  'Company KPIs, variance and decisions',
  'One department’s performance and history',
  'Revenue, delayed opportunities and evidence',
  'Documented and inferred dependencies',
  'Completeness, notes and reporting gaps',
  'Ownership, deadlines and expected outcomes',
]
export function Reports() {
  const { s, p, arg, go, data, findings, toast, setP, inspect } = useApp()
  const [index, set] = useState<number>(arg?.index ?? (arg?.issue ? 2 : arg?.dept ? 1 : 0)),
    [dept, setDept] = useState(arg?.dept || findings.find((f) => f.id === arg?.issue)?.dept || 'Sales'),
    [market, setMarket] = useState(''),
    [busy, loading] = useState('')
  const d = index === 1 || arg?.issue ? dept : index === 2 ? 'Sales' : ''
  const report = useMemo(
    () => reportFor(s, p, index, d, market, arg?.issue),
    [s, p, index, d, market, arg],
  )
  const exportFile = async (format: string) => {
    loading(format)
    try {
      const [io, exp] = await Promise.all([import('../shared/files'), import('../shared/exports')])
      io.download(
        await exp.makeReport(report, format),
        'SignalScope_' + p.end + '_' + index + '.' + format,
      )
      toast('Report prepared')
    } catch (e: any) {
      toast(e.message)
    } finally {
      loading('')
    }
  }
  if (!arg?.preview)
    return (
      <>
        <Heading
          title="Reports"
          sub="Prepare a management briefing, inspect its sources or download filtered records."
        />
        <div className="three">
          {reportNames.map((name, i) => {
            const Icon = [FileText, Building2, ChartColumn, Network, ShieldCheck, ListChecks][i]
            return (
              <button
                key={i}
                className="panel pad task stack reportCard"
                onClick={() => (
                  i === 0 && setP({ start: offset(p.end, -6), end: p.end }),
                  go('Reports', { preview: true, index: i })
                )}
              >
                <span className="symbol blue">
                  <Icon />
                </span>
                <h2>{name}</h2>
                <p>{descriptions[i]}</p>
                <span className="link">
                  Prepare report <ChevronRight size={14} />
                </span>
              </button>
            )
          })}
        </div>
      </>
    )
  return (
    <>
      <Heading title="Report preview" back="Reports">
        <button onClick={() => window.print()}>
          <Printer />
          Print
        </button>
        <button disabled={!!busy} onClick={() => exportFile('csv')}>
          CSV
        </button>
        <button disabled={!!busy} onClick={() => exportFile('xlsx')}>
          <FileSpreadsheet />
          Excel
        </button>
        <button disabled={!!busy} className="primary" onClick={() => exportFile('pdf')}>
          <Download />
          {busy ? 'Preparing…' : 'Download PDF'}
        </button>
      </Heading>
      <div className="row wrap reportTools">
        {!arg.issue && (
          <Select
            label="Report type"
            options={reportNames.map((n, i) => [String(i), n])}
            value={String(index)}
            onChange={(v) => set(+v)}
          />
        )}
        {index === 1 && (
          <Select label="Department" value={dept} onChange={setDept} options={departments} />
        )}
        <Select
          label="Market"
          value={market}
          onChange={setMarket}
          options={[['', 'All markets'], ...unique(data.map((r) => r.Market).filter(Boolean))]}
        />
        {index === 0 && (
          <button onClick={() => setP({ start: offset(p.end, -6), end: p.end })}>
            Last 7 days of period
          </button>
        )}
        <div className="fill" />
        <button onClick={() => inspect(report.records, 'Report sources')}>
          View {report.records.length} records
        </button>
      </div>
      <div className="panel paper stack">
        <b className="ink-blue">SignalScope / {s.demo ? 'Demo workspace' : 'Management reporting'}</b>
        <h1>{report.title}</h1>
        <p>
          {report.subtitle}
          <br />
          Generated {new Date(report.time).toLocaleString()} · Sources {report.sources}
        </p>
        {report.sections.map((g) => (
          <div key={g.title}>
            <h3>{g.title}</h3>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {g.heads.map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {g.rows.map((r, i) => (
                    <tr key={i}>
                      {r.map((v, j) => (
                        <td key={j}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
export function Admin() {
  const { s, p, page, go, save, ai, reset, switchTo, id, explain } = useApp()
  const [name, setName] = useState(s.name)
  if (page === 'Metric Definitions')
    return (
      <>
        <Heading title={page} period={false} sub="Calculation rules and interpretation" />
        <Panel>
          <Table
            size={30}
            rows={definitions}
            cols={[
              [
                'Metric',
                (d) => (
                  <button className="link" onClick={() => explain(definitions.indexOf(d))}>
                    {d[0]}
                  </button>
                ),
                (d) => d[0],
              ],
              ['Direction', (d) => (d[2] === 'higher' ? 'Higher is better' : 'Lower is better')],
              ['Calculation', (d) => <span className="definition">{d[3]}</span>, (d) => d[3]],
            ]}
          />
        </Panel>
      </>
    )
  if (page === 'Activity History')
    return (
      <>
        <Heading title={page} period={false} sub="Workspace changes and review decisions" />
        <Panel>
          <Table
            rows={s.log}
            cols={[
              ['Timestamp', (r) => new Date(r.time).toLocaleString(), (r) => r.time],
              ['Event', (r) => r.event],
              ['Reference', (r) => r.ref],
              ['Details', (r) => <span className="definition">{r.details}</span>, (r) => r.details],
            ]}
          />
        </Panel>
      </>
    )
  if (page === 'Integrations')
    return (
      <>
        <Heading title="Integrations" sub="Data sources and optional external analysis" period={false} />
        <div className="two">
          <Panel title="Excel and CSV" extra={<Badge tone="green">Available</Badge>}>
            <div className="pad stack">
              <p>
                Map existing columns or use validated department templates. Files are parsed in the
                browser.
              </p>
              <button onClick={() => go('Data Imports', { upload: true })}>Upload data</button>
            </div>
          </Panel>
          <Panel
            title="AI evidence review"
            extra={<Badge>{ai ? 'Configured' : 'Local analysis'}</Badge>}
          >
            <div className="pad stack">
              <p>
                {ai
                  ? 'Request an optional review on the Evidence tab. Each request requires explicit consent.'
                  : 'Keyword rules and extractive summaries run locally. No business records are sent to an external model.'}
              </p>
              <p>
                {local
                  ? 'This browser-only deployment has no AI server.'
                  : 'Set OPENAI_API_KEY on the server to enable optional AI review.'}
              </p>
            </div>
          </Panel>
          {['CRM systems', 'ERP systems'].map((x) => (
            <Panel key={x} title={x} extra={<Badge>Unavailable</Badge>}>
              <div className="pad">
                <p>Direct synchronization is unavailable. Use an Excel or CSV export.</p>
              </div>
            </Panel>
          ))}
        </div>
      </>
    )
  return (
    <>
      <Heading title="Settings" period={false} sub="Workspace preferences, data and privacy" />
      <div className="two">
        <Panel title="Workspace">
          <div className="pad stack">
            <label>
              Organization name
              <input value={name} onChange={(e) => setName(e.target.value)} disabled={s.demo} />
            </label>
            {!s.demo && (
              <button
                disabled={!name.trim() || name === s.name}
                onClick={() => save({ ...s, name: name.trim() }, 'Workspace renamed')}
              >
                Save name
              </button>
            )}
            <p>
              {s.demo
                ? 'Northstar Systems is a fictional company with synthetic records. Use the empty workspace for original files.'
                : 'Data is isolated from the Northstar demonstration.'}
            </p>
            <button onClick={() => switchTo(s.demo ? 'empty' : 'demo')}>
              {s.demo ? 'Open my workspace' : 'Open demo workspace'}
            </button>
          </div>
        </Panel>
        <Panel title="Data and privacy">
          <div className="pad stack">
            <p>
              {local
                ? 'Data is stored in this browser using IndexedDB. Clearing site data removes local changes.'
                : 'Records are stored in the workspace SQLite database. This instance is intended for a single trusted user.'}
            </p>
            <p>
              EUR reporting · Local analysis{ai ? ' with optional AI evidence review' : ''} · Explicit
              consent required for any external analysis.
            </p>
            {s.demo && (
              <button className="ink-red" onClick={reset}>
                <RefreshCw />
                Reset demo workspace
              </button>
            )}
          </div>
        </Panel>
        <Panel title="Saved configurations">
          <div className="pad stack">
            <p>
              {Object.keys(s.mappings).length} mappings · {Object.keys(s.views).length} views ·{' '}
              {Object.keys(s.rules).length} classification rules
            </p>
            {(['mappings', 'views', 'rules'] as const).map((k) =>
              Object.keys(s[k]).map((key) => (
                <div className="row" key={key}>
                  <span className="truncate">
                    {k} · {key}
                  </span>
                  <button
                    className="link"
                    onClick={() => {
                      const copy = { ...s[k] }
                      delete copy[key]
                      save({ ...s, [k]: copy }, 'Removed saved configuration', k)
                    }}
                  >
                    Remove
                  </button>
                </div>
              )),
            )}
          </div>
        </Panel>
      </div>
    </>
  )
}
