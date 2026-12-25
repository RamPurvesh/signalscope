import { useState, useRef, useMemo } from 'react'
import {
  Upload,
  Download,
  FileSpreadsheet,
  FileText,
  Check,
  ChevronRight,
  ChevronLeft,
  CloudUpload,
  Undo2,
  ArrowRight,
  CircleCheck,
  AlertTriangle,
  CheckCircle2,
  Database,
  FileDown,
  ShieldCheck,
  FileWarning,
  History,
  Loader2,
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
  type State,
  type ImportLog,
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
  tables,
  fields,
  mandatory,
} from '../shared/model'
import {
  measure,
  main,
  investigate,
  definitions,
  stalled,
  primary,
  group,
  themes,
} from '../shared/analytics'
import {
  type Sheet,
  type Mapping,
  type Mode,
  suggest,
  mapKey,
  mappingFor,
  validate,
  preview,
  commit,
  rollback,
} from '../shared/imports'
import { api } from './storage'
const samples = [
  'Sales_Baseline.xlsx',
  'Sales_Updated.xlsx',
  'Sales_Data_Quality_Issues.xlsx',
  'Sales_Custom_Columns.csv',
  'Product_Dependencies.xlsx',
  'Customer_Support.xlsx',
]
const descriptions = [
  'Original month and all revenue plans',
  'Recovered opportunities with matching IDs',
  'Rejected rows and a duplicate ID',
  'Aliases, decimal commas and EU dates',
  'Product blockers with ticket references',
  'Support tickets and customer records',
]
const steps = ['Select data', 'Map columns', 'Data quality', 'Import impact', 'Analyze results']
function useDownload() {
  const { s, toast } = useApp()
  const [busy, setBusy] = useState('')
  const get = async (d: string, filled = false, format = 'xlsx', sample = '') => {
    const name =
      sample ||
      d.replaceAll(' ', '_') +
        (filled ? '_Example' : '_Template') +
        '.' +
        (format === 'csv' && tables[d].length > 1 ? 'zip' : format)
    setBusy(name)
    try {
      const io = await import('../shared/files')
      io.download(await io.template(d, filled, format, s.anchor, sample), name)
    } catch (e: any) {
      toast(e.message)
    } finally {
      setBusy('')
    }
  }
  return { get, busy }
}
export function Library() {
  const { go } = useApp(),
    { get, busy } = useDownload()
  return (
    <>
      <Heading
        title="Template Library"
        sub="Use one workbook per department. Examples and instructions are kept separate from data entry."
        period={false}
      >
        <button className="primary" onClick={() => go('Data Imports', { upload: true })}>
          <Upload />
          Upload data
        </button>
      </Heading>
      {busy && <div className="notice">Preparing {busy}…</div>}
      <Panel title="Demo files" extra={<Badge tone="blue">Synthetic data</Badge>}>
        <div className="pad three files">
          {samples.map((file, i) => (
            <button
              key={file}
              title={file}
              disabled={!!busy}
              onClick={() =>
                get(
                  i === 5 ? departments[4] : i === 4 ? 'Product' : 'Sales',
                  true,
                  i === 3 ? 'csv' : 'xlsx',
                  file,
                )
              }
            >
              <FileSpreadsheet />
              <div>
                <b>{file}</b>
                <p>{descriptions[i]}</p>
              </div>
              <Download />
            </button>
          ))}
        </div>
      </Panel>
      <Panel title="Department templates">
        <Table
          search={false}
          rows={departments}
          cols={[
            ['Department', (d) => <Dept d={d} />, (d) => d],
            ['Data tables', (d) => tables[d].join(' · ')],
            ['Fields', (d) => fields(d).length],
            ['Blank template', (d) => <Downloads d={d} get={get} />, undefined, 'fixed'],
            ['Populated example', (d) => <Downloads d={d} get={get} filled />, undefined, 'fixed'],
            [
              '',
              (d) => (
                <button className="link" onClick={() => go('Data Imports', { upload: true, dept: d })}>
                  Import
                </button>
              ),
            ],
          ]}
        />
      </Panel>
    </>
  )
}
function Downloads({
  d,
  get,
  filled = false,
}: {
  d: string
  get: ReturnType<typeof useDownload>['get']
  filled?: boolean
}) {
  return (
    <div className="row">
      <button
        className="small"
        title={d + ' ' + (filled ? 'example' : 'blank') + ' Excel'}
        onClick={() => get(d, filled)}
      >
        <Download />
        XLSX
      </button>
      <button className="small" title={d + ' CSV'} onClick={() => get(d, filled, 'csv')}>
        {tables[d].length > 1 ? 'CSV bundle' : 'CSV'}
      </button>
    </div>
  )
}
function useUndo() {
  const { s, save, show, go, setP } = useApp()
  const latest = s.imports.find((i) => !i.undone)
  function undo() {
    if (!latest) return
    show(
      <>
        <DrawerTitle title="Undo latest import?" />
        <div className="pad stack">
          <p>
            Restore the records from before {latest.file}. All other activity and decisions will be
            retained.
          </p>
          <button
            className="primary"
            onClick={async () => {
              if (await save(rollback(s), 'Import undone', latest.id, latest.file)) {
                setP(rangeFor(s.anchor))
                go('Data Imports')
              }
            }}
          >
            Confirm undo
          </button>
        </div>
      </>,
      true,
    )
  }
  return { undo, latest }
}
function ImportHistory() {
  const { s, show } = useApp(),
    { undo, latest } = useUndo()
  const details = (l: ImportLog) =>
    show(
      <>
        <DrawerTitle title={l.file} sub={l.id} />
        <div className="pad stack">
          <p>
            {l.mode} · {l.periods.join(', ')}
          </p>
          <p>
            {l.added} added · {l.updated} updated · {l.duplicates} duplicates · {l.rejected} rejected
          </p>
          {l.errors.map((e, i) => (
            <blockquote key={i}>{e}</blockquote>
          ))}
          {l === latest && <button onClick={undo}>Undo import</button>}
        </div>
      </>,
    )
  return (
    <Panel title="Import history">
      <Table
        rows={s.imports}
        onRow={details}
        empty={
          <Empty
            title="No uploads yet"
            text="Your uploads and validation results will appear here. Demo records are stored separately from your own workspace."
          />
        }
        cols={[
          [
            'File',
            (l) => (
              <button className="link" onClick={() => details(l)}>
                {l.file}
              </button>
            ),
            (l) => l.file,
          ],
          ['Department', (l) => l.dept],
          ['Date', (l) => dateLabel(l.time)],
          ['Added', (l) => l.added],
          ['Updated', (l) => l.updated],
          ['Rejected', (l) => l.rejected],
          ['Status', (l) => <Badge>{l.undone ? 'Undone' : 'Completed'}</Badge>, (l) => l.undone],
          [
            '',
            (l) =>
              l === latest ? (
                <button className="small" onClick={undo}>
                  <Undo2 />
                  Undo import
                </button>
              ) : null,
          ],
        ]}
      />
    </Panel>
  )
}
export function Quality() {
  const { s, go, data, p, inspect } = useApp()
  const rows = departments.map((d) => {
    const a = data.filter((r) => r._dept === d && main(r)),
      fields = mandatory(d)
    const absent = a.reduce((n, r) => n + fields.filter((f) => r[f] == null || r[f] === '').length, 0)
    const missing = a.filter((r) => !note(r)),
      m = measure(s.rows, d, p)
    return {
      d,
      n: a.length,
      complete: ratio(a.length * fields.length - absent, a.length * fields.length),
      missing,
      plan: m.target == null ? 'Missing' : 'Available',
      failed: s.imports.filter((i) => i.dept === d && !i.undone).reduce((n, i) => n + i.rejected, 0),
    }
  })
  return (
    <>
      <Heading title="Data Quality" sub="Required fields, missing context and validation history" />
      <Panel title="Completeness by department" extra={<InfoBtn i={19} />}>
        <Table
          search={false}
          rows={rows}
          cols={[
            ['Department', (r) => <Dept d={r.d} />, (r) => r.d],
            ['Records', (r) => r.n],
            ['Completeness', (r) => fmt(r.complete, '%'), (r) => r.complete],
            ['Target', (r) => r.plan],
            [
              'Without notes',
              (r) => (
                <button className="link" onClick={() => inspect(r.missing, 'Missing explanations')}>
                  {r.missing.length}
                </button>
              ),
              (r) => r.missing.length,
            ],
            ['Rejected in uploads', (r) => r.failed],
          ]}
        />
      </Panel>
      <ImportHistory />
    </>
  )
}
export function Imports() {
  const { s, arg, go, show, save, setP, toast, inspect, ai } = useApp(),
    { undo } = useUndo(),
    { get, busy } = useDownload()
  const [step, setStep] = useState(0),
    [d, dept] = useState<string>(arg?.dept || s.imports[0]?.dept || 'Sales'),
    [sheets, setSheets] = useState<Sheet[]>([]),
    [file, setFile] = useState<File>(),
    [err, error] = useState(''),
    [loading, load] = useState(false),
    [drag, setDrag] = useState(false)
  const [mapping, map] = useState<Mapping>({}),
    [review, setReview] = useState<string[]>([]),
    [remember, setRemember] = useState(false),
    [mode, setMode] = useState<Mode>('Append'),
    [period, select] = useState(''),
    [result, setResult] = useState<{ log: ImportLog; rows: Row[] }>()
  const fileRef = useRef<HTMLInputElement>(null)
  const signature = (sh: Sheet[]) =>
    d + '|' + sh.map((s) => s.table + ':' + s.headers.join('|')).join('~')
  function apply(sh: Sheet[]) {
    setSheets(sh)
    const saved = s.mappings[signature(sh)] || {}
    const normalized = Object.fromEntries(
      sh.flatMap((t) => t.headers.map((h) => [mapKey(t, h), saved[t.table + '::' + h]])),
    )
    const a = mappingFor(d, sh, normalized)
    map(a.map)
    setReview(a.review)
  }
  const choose = async (f?: File) => {
    if (!f) return
    error('')
    setFile(f)
    setSheets([])
    load(true)
    setMode('Append')
    try {
      const io = await import('../shared/files')
      const sh = await io.readFile(f, d)
      apply(sh)
      if (f.name === 'Sales_Updated.xlsx') setMode('Update existing records')
    } catch (e: any) {
      error(e.message || 'Unable to read the selected file.')
    } finally {
      load(false)
    }
  }
  const check = useMemo(() => {
    if (step < 2 || step > 3) return null
    try {
      return { valid: validate(s, d, sheets, mapping, file!.name) }
    } catch (e: any) {
      return { error: e.message }
    }
  }, [s, sheets, mapping, step])
  const valid = check?.valid
  const periods = unique(valid?.rows.map((r) => r._date.slice(0, 7)) || []).sort(),
    selected = periods.includes(period) ? period : periods.at(-1) || s.anchor
  const impact = useMemo(() => {
    if (!valid || step !== 3) return null
    try {
      return { plan: preview(s, valid, mode, selected) }
    } catch (e: any) {
      return { error: e.message }
    }
  }, [s, valid, mode, selected, step])
  const plan = impact?.plan,
    before = measure(s.rows, d, rangeFor(selected)),
    after = plan && measure(plan.rows, d, rangeFor(selected))
  async function submit() {
    if (!valid || !file || !plan) return
    load(true)
    error('')
    try {
      const next = commit(s, valid, mode, selected, file.name)
      if (remember)
        next.mappings = {
          ...s.mappings,
          [signature(sheets)]: Object.fromEntries(
            sheets.flatMap((t) => t.headers.map((h) => [t.table + '::' + h, mapping[mapKey(t, h)]])),
          ),
        }
      if (
        await save(
          next,
          'Import completed',
          next.imports[0].id,
          file.name + ' · ' + plan.written.length + ' rows',
        )
      ) {
        setP(rangeFor(selected))
        setStep(4)
        setResult({ log: next.imports[0], rows: plan.inserted })
      }
    } catch (e: any) {
      error(e.message)
    } finally {
      load(false)
    }
  }
  const count = sheets.reduce((n, t) => n + t.rows.length, 0)
  if (!arg?.upload)
    return (
      <>
        <Heading
          title="Data Imports"
          period={false}
          sub="Import Excel and CSV files, review changes and undo recent uploads."
        >
          <button onClick={() => go('Template Library')}>Template Library</button>
          <button className="primary" onClick={() => go('Data Imports', { upload: true })}>
            <Upload />
            New import
          </button>
        </Heading>
        <Panel title="Workspace sources">
          <div className="pad stack">
            {group(s.rows, '_source').map((g) => (
              <button className="claim" key={g.name} onClick={() => inspect(g.items, g.name)}>
                <Database />
                {g.name}
                <span>{g.items.length.toLocaleString()} records</span>
              </button>
            ))}
            {!s.rows.length && <Empty />}
          </div>
        </Panel>
        <ImportHistory />
      </>
    )
  const blockers = review.length > 0
  async function requestSuggestions() {
    show(null)
    load(true)
    const revised = { ...mapping }
    let count = 0
    try {
      for (const t of sheets) {
        const headers = t.headers.filter((h) => review.includes(mapKey(t, h)))
        if (!headers.length) continue
        const result = await api('mapping', { dept: d, table: t.table, headers, consent: true })
        for (const { header, field } of result) {
          revised[mapKey(t, header)] = field
          count++
        }
      }
      map(revised)
      toast(
        count
          ? count + ' AI suggestions. Review and confirm before continuing.'
          : 'No verified suggestions. Review the mapping manually.',
      )
    } catch {
      toast('Mapping service unavailable. Local suggestions remain active.')
    } finally {
      load(false)
    }
  }
  const promptMapping = () =>
    show(
      <>
        <DrawerTitle title="Request mapping suggestions?" />
        <div className="pad stack">
          <p>
            Send unresolved column names and the destination schema to OpenAI. No row values will be
            shared. Confirm you have permission to share the headers.
          </p>
          <button className="primary" onClick={requestSuggestions}>
            Consent and suggest fields
          </button>
        </div>
      </>,
      true,
    )
  const grouped = sheets.flatMap((t) =>
    t.headers.map((h, j) => ({
      t,
      h,
      k: mapKey(t, h),
      sample: t.rows[0][j],
      confidence: suggest(d, t.table, h).confidence,
    })),
  )
  const isBusy = loading || !!busy
  return (
    <>
      <Heading title="Upload data" back="Data Imports" sub={s.name + ' · ' + d} period={false}>
        <button onClick={() => go('Template Library')}>
          <FileSpreadsheet />
          Template Library
        </button>
      </Heading>
      <div className="panel steps">
        {steps.map((label, i) => (
          <button
            className={i === step ? 'here' : step > i ? 'finished' : ''}
            key={label}
            disabled={i >= step || step === 4 || loading}
            onClick={() => {
              error('')
              setStep(i)
            }}
          >
            <span>{i < step ? <Check size={14} /> : i + 1}</span>
            {label}
          </button>
        ))}
      </div>
      {step === 0 && (
        <Panel title="Select data">
          <div className="pad stack">
            <div className="row wrap">
              <label>
                Department
                <Select
                  label="Department"
                  options={departments}
                  value={d}
                  onChange={(v) => {
                    dept(v)
                    setFile(undefined)
                    setSheets([])
                    error('')
                  }}
                />
              </label>
              <div className="fill" />
              <button onClick={() => get(d)}>
                <Download />
                Blank template
              </button>
              <button onClick={() => get(d, true)}>
                <FileSpreadsheet />
                Example workbook
              </button>
            </div>
            <input
              key={d}
              ref={fileRef}
              type="file"
              hidden
              accept=".xlsx,.csv"
              onChange={(e) => {
                choose(e.target.files?.[0])
                e.target.value = ''
              }}
            />
            <button
              className={'drop ' + (drag ? 'drag' : '')}
              onDragOver={(e) => {
                e.preventDefault()
                setDrag(true)
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDrag(false)
                choose(e.dataTransfer.files[0])
              }}
              disabled={isBusy}
              onClick={() => fileRef.current?.click()}
            >
              <CloudUpload />
              <b>{loading ? 'Reading workbook…' : file ? file.name : 'Drag and drop your file here'}</b>
              <span>
                {file
                  ? (file.size / 1024).toFixed(1) +
                    ' KB · ' +
                    sheets.length +
                    ' data sheets · ' +
                    count +
                    ' records'
                  : 'Excel (.xlsx) or CSV · Up to 8 MB'}
              </span>
              <span className="btn">{file ? 'Choose another file' : 'Browse files'}</span>
            </button>
            {sheets.map((t, i) => (
              <div className="row wrap" key={i}>
                <FileSpreadsheet size={16} />
                <b>{t.name}</b> · {t.rows.length} rows
                <div className="fill" />
                <Select
                  label={'Table for ' + t.name}
                  options={tables[d]}
                  value={t.table}
                  onChange={(v) => apply(sheets.map((a) => (a === t ? { ...a, table: v } : a)))}
                />
              </div>
            ))}
            {!!s.imports.length && (
              <div className="row wrap">
                Recent templates{' '}
                {unique(s.imports.map((i) => i.dept)).map((v) => (
                  <button className="link" key={v} onClick={() => get(v)}>
                    {v}
                  </button>
                ))}
              </div>
            )}
            <p>
              Data stays in this workspace. Use values only. Formulas, macros and external workbook links
              are not supported. CSV bundles should be extracted and uploaded one table at a time.
            </p>
          </div>
        </Panel>
      )}
      {step === 1 && (
        <Panel
          title="Confirm column mapping"
          extra={<Badge tone="blue">{grouped.length} columns</Badge>}
        >
          <div className="pad stack">
            <p>
              Exact names and known aliases are mapped locally. Confirm review items or choose Ignore.
              Required fields have an asterisk.
            </p>
            {blockers && (
              <div className="row wrap">
                <Badge>Review {review.length} columns</Badge>
                {ai && (
                  <button disabled={loading} onClick={promptMapping}>
                    {loading ? 'Reviewing headers…' : 'Suggest with AI'}
                  </button>
                )}
                <button className="link" onClick={() => setReview([])}>
                  Confirm proposed mappings and ignored columns
                </button>
              </div>
            )}
            <label className="row">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Remember this mapping for matching imports
            </label>
          </div>
          <Table
            rows={grouped}
            size={100}
            search={false}
            cols={[
              ['Sheet', (r) => r.t.name],
              ['Original column', (r) => r.h],
              ['Sample', (r) => <span className="truncate">{r.sample}</span>, (r) => r.sample],
              [
                'Destination field',
                (r) => (
                  <Select
                    label={'Map ' + r.h}
                    value={mapping[r.k]}
                    options={[
                      ['', 'Ignore column'],
                      ...fields(d, r.t.table).map((f) => [
                        f,
                        f + (mandatory(d, r.t.table).includes(f) ? ' *' : ''),
                      ]),
                    ]}
                    onChange={(v) => {
                      map({ ...mapping, [r.k]: v })
                      setReview(review.filter((k) => k !== r.k))
                    }}
                  />
                ),
                (r) => mapping[r.k],
              ],
              [
                'Match',
                (r) => (
                  <Badge tone={review.includes(r.k) ? 'orange' : 'green'}>
                    {review.includes(r.k)
                      ? 'Review'
                      : r.confidence === 'Review'
                        ? 'Confirmed'
                        : r.confidence}
                  </Badge>
                ),
                (r) => r.confidence,
              ],
            ]}
          />
        </Panel>
      )}
      {step === 2 && valid && (
        <>
          <Panel
            title="Data quality check"
            extra={
              !!valid.issues.length && (
                <button
                  onClick={async () => {
                    const io = await import('../shared/files')
                    io.download(
                      io.csv([
                        ['Sheet', 'Row', 'ID', 'Severity', 'Explanation', 'Original values'],
                        ...valid.issues.map((i) => [
                          i.sheet,
                          i.row,
                          i.id,
                          i.blocking ? 'Rejected' : 'Warning',
                          i.error,
                          i.input.join(' | '),
                        ]),
                      ]),
                      'Validation_results.csv',
                    )
                  }}
                >
                  <Download />
                  Download issues
                </button>
              )
            }
          >
            <div className="stats">
              <div>
                Ready to import<strong>{valid.rows.length}</strong>
              </div>
              <div>
                Rejected<strong>{valid.rejected}</strong>
              </div>
              <div>
                Duplicate IDs<strong>{valid.duplicates}</strong>
              </div>
              <div>
                Warnings<strong>{valid.issues.filter((i) => !i.blocking).length}</strong>
              </div>
            </div>
            {valid.issues.length ? (
              <Table
                rows={valid.issues}
                cols={[
                  ['Sheet', (i) => i.sheet],
                  ['Row', (i) => i.row],
                  ['ID', (i) => i.id],
                  [
                    'Severity',
                    (i) => <Badge>{i.blocking ? 'Error' : 'Warning'}</Badge>,
                    (i) => i.blocking,
                  ],
                  ['Explanation', (i) => i.error],
                ]}
              />
            ) : (
              <div className="pad positive">
                <CircleCheck /> All validation checks passed
              </div>
            )}
          </Panel>
          <Panel title="Valid row preview">
            <Records rows={valid.rows} />
          </Panel>
        </>
      )}
      {step === 3 && (
        <Panel title="Preview import impact">
          <div className="pad stack">
            <div className="row wrap">
              <label>
                Import mode
                <Select
                  label="Import mode"
                  value={mode}
                  onChange={(v) => setMode(v as Mode)}
                  options={['Append', 'Update existing records', 'Replace selected reporting period']}
                />
              </label>
              <label>
                {mode.startsWith('Replace') ? 'Period to replace' : 'Metric preview period'}
                <Select label="Period" value={selected} onChange={select} options={periods} />
              </label>
            </div>
            <div className="notice">
              {mode === 'Append'
                ? 'Existing IDs and duplicated plans will be skipped.'
                : mode.startsWith('Replace')
                  ? 'The selected month will be replaced for each table in the upload. Other periods and omitted tables are retained.'
                  : 'Matched IDs will be replaced with complete incoming rows. Unmatched IDs will be added.'}
            </div>
            {plan && after && (
              <>
                <div className="stats">
                  {['Added', 'Updated', 'Duplicates', 'Rejected', 'Removed'].map((l, i) => (
                    <div key={l}>
                      {l}
                      <strong>
                        {
                          [
                            plan.added,
                            plan.updated,
                            plan.duplicates,
                            valid?.rejected,
                            mode.startsWith('Replace') ? plan.undo.length : 0,
                          ][i]
                        }
                      </strong>
                    </div>
                  ))}
                </div>
                <h3>
                  {after.label} · {selected}
                </h3>
                <div className="row">
                  <b>{fmt(before.actual, before.unit)}</b>
                  <ArrowRight size={17} />
                  <b>{fmt(after.actual, after.unit)}</b>
                </div>
                <p>
                  Affected periods · {plan.periods.join(', ') || 'None'}. Only valid rows will be
                  committed.
                </p>
                {!plan.written.length && (
                  <div className="warning">
                    No new records. Use update mode to revise existing identifiers.
                  </div>
                )}
              </>
            )}
          </div>
        </Panel>
      )}
      {step === 4 && result && <ImportResult result={result} period={selected} undo={undo} />}
      {(err || check?.error || impact?.error) && (
        <div className="warning" role="alert">
          {err || check?.error || impact?.error}
        </div>
      )}
      {step < 4 && (
        <div className="row flowFoot">
          <button
            disabled={isBusy}
            onClick={() => {
              error('')
              step === 0 ? go('Data Imports') : setStep(step - 1)
            }}
          >
            {step ? 'Back' : 'Cancel'}
          </button>
          <div className="fill" />
          <button
            className="primary"
            disabled={isBusy || [!count, blockers, !valid?.rows.length, !plan?.written.length][step]}
            onClick={() => {
              error('')
              if (step === 3) submit()
              else {
                setStep(step + 1)
                window.scrollTo(0, 0)
              }
            }}
          >
            {loading
              ? 'Processing…'
              : ['Continue to mapping', 'Run quality check', 'Preview impact', 'Confirm import'][step]}
          </button>
        </div>
      )}
    </>
  )
}
function ImportResult({
  result,
  period,
  undo,
}: {
  result: { log: ImportLog; rows: Row[] }
  period: string
  undo: () => void
}) {
  const { go, s, findings } = useApp(),
    { log, rows } = result,
    p = rangeFor(period)
  const facts = rows.filter((r) => main(r) && inRange(r, p)),
    risk = facts.filter((r) => stalled(r, p)),
    m = measure(s.rows, log.dept, p),
    issues = findings.filter((f) => f.dept === log.dept)
  return (
    <>
      <Panel title="Import complete" extra={<Badge tone="green">{log.id}</Badge>}>
        <div className="pad stack">
          <h3>
            {rows.length} records committed from {log.file}
          </h3>
          <p>
            {log.added} added · {log.updated} updated · {log.duplicates} duplicate records skipped ·{' '}
            {log.rejected} rejected
          </p>
          <div className="notice">
            {period} · {m.label} is now {fmt(m.actual, m.unit)} against {fmt(m.target, m.unit)}.{' '}
            {log.dept === 'Sales' &&
              fmt(sum(risk, 'Deal_Value')) + ' in delayed open pipeline from the file.'}{' '}
            {issues.length} current department findings.
          </div>
          {issues.map((f) => (
            <button key={f.id} className="claim" onClick={() => go('Investigations', { id: f.id })}>
              <span>
                <b>{f.title}</b> · {f.description}. {f.action}.
              </span>
              <ChevronRight />
            </button>
          ))}
          <div className="row wrap">
            <button className="primary" onClick={() => go('Executive Overview')}>
              View performance
            </button>
            <button onClick={() => go('Performance Explorer', { dept: log.dept, auto: true })}>
              Investigate findings
            </button>
            <button onClick={() => go('Data Quality')}>Review data quality</button>
            <button onClick={() => go('Reports', { preview: true, dept: log.dept })}>
              Generate report
            </button>
            <button onClick={undo}>
              <Undo2 />
              Undo import
            </button>
          </div>
        </div>
      </Panel>
    </>
  )
}
