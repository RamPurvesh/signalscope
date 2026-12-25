import React, { useEffect, useState, useMemo, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './style.css'
import { AppContext, useApp, Definition, DrawerTitle, Menu, Avatar, Badge, Evidence, Empty } from './ui'
import { Overview, Departments } from './Overview'
import { Explorer } from './Explorer'
import { Investigations, Actions, ActionForm } from './Work'
import { Imports, Library, Quality } from './Imports'
import { Reports, Admin } from './Reports'
import { read, list, write, local } from './storage'
import {
  type State,
  type Row,
  type Range,
  now,
  rangeFor,
  recordName,
  departments,
  owner,
  inRange,
  periodLabel,
  today,
} from '../shared/model'
import { decisionFor, investigate, main } from '../shared/analytics'
import {
  PanelsTopLeft,
  LayoutDashboard,
  ChartNoAxesCombined,
  ChartNetwork,
  ScanSearch,
  Building2,
  ListChecks,
  FileChartColumn,
  Database,
  FileSpreadsheet,
  ShieldCheck,
  Plug,
  BookOpen,
  History,
  Settings,
  ChevronsUpDown,
  ChevronDown,
  ChevronRight,
  Search,
  Upload,
  Bell,
  PlayCircle,
  FlaskConical,
  PanelLeftClose,
  PanelLeftOpen,
  Menu as MenuIcon,
  X,
  CheckCheck,
  Command,
  Workflow,
  FolderInput,
  BookOpenText,
  Network,
  ChartColumn,
  TableProperties,
  Check,
  LockKeyhole,
  HardDrive,
  LifeBuoy,
  ArrowLeft,
} from 'lucide-react'
const sections = ['Workspace', 'Data management', 'Administration']
const pages = [
  'Executive Overview',
  'Performance Explorer',
  'Investigations',
  'Departments',
  'Action Center',
  'Reports',
  'Data Imports',
  'Template Library',
  'Data Quality',
  'Integrations',
  'Metric Definitions',
  'Activity History',
  'Settings',
]
const icons = [
  LayoutDashboard,
  ChartNoAxesCombined,
  ScanSearch,
  Building2,
  ListChecks,
  FileChartColumn,
  FolderInput,
  FileSpreadsheet,
  ShieldCheck,
  Plug,
  BookOpenText,
  History,
  Settings,
]
const screens = [
  Overview,
  Explorer,
  Investigations,
  Departments,
  Actions,
  Reports,
  Imports,
  Library,
  Quality,
  Admin,
  Admin,
  Admin,
  Admin,
]
function SearchPanel() {
  const { go, s, inspect, active } = useApp()
  const [q, set] = useState('')
  const match = (x: string) => x.toLowerCase().includes(q.toLowerCase())
  const results = [
    ...pages.filter(match).map((p) => ({ label: p, type: 'Page', open: () => go(p) })),
    ...active
      .filter((f) => match(f.title + f.id))
      .map((f) => ({ label: f.title, type: f.id, open: () => go('Investigations', { id: f.id }) })),
    ...s.rows
      .filter((r) => main(r) && q && match(Object.values(r).join(' ')))
      .slice(0, 30)
      .map((r) => ({ label: recordName(r), type: r._id, open: () => inspect([r]) })),
  ]
  const [idx, select] = useState(0)
  return (
    <>
      <DrawerTitle title="Search workspace" />
      <div className="pad stack">
        <input
          autoFocus
          placeholder="Search pages, investigations and records…"
          value={q}
          onChange={(e) => {
            set(e.target.value)
            select(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') results[idx]?.open()
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              select(Math.max(0, Math.min(results.length - 1, idx + (e.key === 'ArrowDown' ? 1 : -1))))
            }
          }}
        />
        <div className="results">
          {results.map((r, i) => (
            <button onClick={r.open} key={i} className={i === idx ? 'selected' : ''}>
              {r.label}
              <span>{r.type}</span>
            </button>
          ))}
          {!results.length && <Empty />}
        </div>
      </div>
    </>
  )
}
const guide: [string, string, string, any?][] = [
  [
    'Check the revenue gap',
    'Compare closed-won revenue with the target. Find the largest negative bar.',
    'Executive Overview',
  ],
  [
    'Follow the variance',
    'Review the automatic path. Channel Partnerships is partly offset by other verticals.',
    'Performance Explorer',
    { dept: 'Sales', auto: true },
  ],
  [
    'Inspect the delays',
    'Review the delayed opportunities in Technical Validation. Select any deal for original notes.',
    'Investigations',
    { id: 'INV-102', tab: 'Affected Records' },
  ],
  [
    'Verify the explanation',
    'Follow a documented ticket or product link. Inferred links are hypotheses.',
    'Investigations',
    { id: 'INV-102', tab: 'Dependencies' },
  ],
  ['Prepare the briefing', 'Export the executive report as a PDF.', 'Reports', { preview: true }],
  [
    'Assign the next step',
    'Use Create action to assign a corrective task and due date.',
    'Investigations',
    { id: 'INV-102', tab: 'Actions' },
  ],
  ['Download updated data', 'Download Sales_Updated.xlsx from the demo files.', 'Template Library'],
  [
    'Import the recovery',
    'Upload the file, review the mapping and select Update existing records.',
    'Data Imports',
    { upload: true },
  ],
  [
    'Review the change',
    'Check the revised revenue and remaining exposure. Reset the demo in Settings.',
    'Executive Overview',
  ],
]
function App() {
  const [s, setState] = useState<State>(),
    [id, setId] = useState(localStorage.getItem('scope-id') || 'demo'),
    [period, setPeriod] = useState<Range>(),
    [spaces, setSpaces] = useState<any[]>([]),
    [ai, setAi] = useState(false)
  const [route, setRoute] = useState<{ page: string; arg?: any }>(
      history.state?.page ? history.state : { page: pages[0] },
    ),
    { page, arg } = route
  const [layer, setLayer] = useState<{ node: ReactNode; modal: boolean } | null>(null),
    [msg, setMsg] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [mini, setMini] = useState(window.innerWidth <= 1190 && window.innerWidth > 950),
    [mobile, setMobile] = useState(false),
    [step, setStep] = useState(-1)
  const dialog = useRef<HTMLDialogElement>(null),
    timer = useRef<any>(null)
  const toast = (m: string) => {
    setMsg(m)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMsg(''), 3900)
  }
  const show = (node: ReactNode, modal = false) => setLayer(node ? { node, modal } : null)
  const go = (page: string, arg?: any) => {
    const a = { page, arg }
    setRoute(a)
    history.pushState(a, '', '#' + page.toLowerCase().replaceAll(' ', '-'))
    setMobile(false)
    show(null)
    window.scrollTo(0, 0)
  }
  const switchTo = (v: string) => {
    localStorage.setItem('scope-id', v)
    setId(v)
    setStep(-1)
    go(pages[0])
  }
  const reload = () =>
    list().then((x) => {
      setSpaces(x.list.filter((i: any) => i.id.startsWith('archive')))
      setAi(x.ai)
    })
  useEffect(() => {
    let mounted = true
    setState(undefined)
    setError('')
    read(id)
      .then((r) => {
        if (!mounted) return
        setState(r)
        setPeriod(rangeFor(localStorage.getItem('period-' + id) || r.anchor))
        reload()
      })
      .catch((e) => setError(e.message))
    return () => {
      mounted = false
    }
  }, [id])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        show(<SearchPanel />, true)
      }
      if (e.key === 'Escape') {
        setMobile(false)
        show(null)
      }
    }
    const onBack = () => {
      show(null)
      setRoute(history.state || { page: pages[0] })
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('popstate', onBack)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('popstate', onBack)
    }
  }, [])
  useEffect(() => {
    if (layer && dialog.current) {
      dialog.current.showModal()
      dialog.current.scrollTop = 0
      dialog.current.querySelector<HTMLInputElement>('[autofocus]')?.focus()
    } else dialog.current?.close()
  }, [layer])
  const findings = useMemo(() => (s && period ? investigate(s.rows, period) : []), [s?.rows, period])
  const data = useMemo(
    () => (s && period ? s.rows.filter((r) => inRange(r, period)) : []),
    [s?.rows, period],
  )
  if (error)
    return (
      <Empty title="Unable to open workspace" text={error}>
        <button
          onClick={() => {
            localStorage.removeItem('scope-id')
            location.reload()
          }}
        >
          Reload demo
        </button>
      </Empty>
    )
  if (!s || !period)
    return (
      <div className="skeleton">
        <div />
        <div />
        <div />
      </div>
    )
  const active = findings.filter((f) => decisionFor(s.decisions, f, period).status !== 'Resolved')
  const setP = (p: Range) => {
    setPeriod(p)
    if (p.start.endsWith('-01') && rangeFor(p.start.slice(0, 7)).end === p.end)
      localStorage.setItem('period-' + id, p.start.slice(0, 7))
  }
  const save = async (next: State, event: string, ref = '', details = '') => {
    if (busy) return false
    setBusy(true)
    try {
      const time = now()
      const updated = await write(
        id,
        { ...next, updated: time, log: [{ time, event, ref, details }, ...next.log] },
        next.rows !== s.rows,
      )
      setState(updated)
      toast(event)
      return true
    } catch (e: any) {
      toast(e.message)
      return false
    } finally {
      setBusy(false)
    }
  }
  const reset = () =>
    show(
      <>
        <DrawerTitle title="Reset demo workspace?" />
        <div className="pad stack">
          <p>
            Restore the original Northstar records and tasks. A demo containing imports will be archived
            under the workspace menu. Your separate workspace is unaffected.
          </p>
          <button
            className="primary"
            onClick={async () => {
              try {
                const next = await write(id, s, true, true)
                setState(next)
                setP(rangeFor(next.anchor))
                setStep(-1)
                reload()
                go(pages[0])
                toast('Demo restored')
              } catch (e: any) {
                toast(e.message)
              }
            }}
          >
            Reset demo workspace
          </button>
        </div>
      </>,
      true,
    )
  const jump = (n: number) => {
    setStep(n)
    if (guide[n]) go(guide[n][2], guide[n][3])
  }
  const idx = pages.indexOf(page),
    Screen = screens[idx] || Overview
  return (
    <AppContext.Provider
      value={{
        s,
        p: period,
        setP,
        go,
        page,
        arg,
        save,
        show,
        data,
        findings,
        active,
        toast,
        inspect: (r, t, w) => show(<Evidence records={r} title={t} why={w} />),
        explain: (i) => show(<Definition index={i} />),
        action: (i, a) => show(<ActionForm issue={i} existing={a} />),
        reset,
        ai,
        switchTo,
        id,
      }}
    >
      <div className={'shell ' + (mini ? 'mini ' : '') + (mobile ? 'mobileOpen' : '')}>
        {mobile && <div className="scrim" onClick={() => setMobile(false)} />}
        <aside>
          <button className="logo" onClick={() => go(pages[0])}>
            <img src="/mark.svg" alt="" />
            <span>SignalScope</span>
          </button>
          <nav>
            {sections.map((title, j) => (
              <div className="navGroup" key={title}>
                <div className="groupName">{title}</div>
                {pages.map((name, i) => {
                  if ((i < 6 ? 0 : i < 10 ? 1 : 2) !== j) return null
                  const Icon = icons[i]
                  return (
                    <button
                      key={i}
                      title={name}
                      className={idx === i ? 'current' : ''}
                      onClick={() => go(name)}
                    >
                      <Icon />
                      <span>{name}</span>
                      {i === 2 && !!active.length && <em>{active.length}</em>}
                    </button>
                  )
                })}
              </div>
            ))}
          </nav>
          <div className="navFoot">
            {s.demo && (
              <button className="guideBtn" onClick={() => jump(step < 0 ? 0 : -1)} title="Guided demo">
                <PlayCircle />
                <span>{step < 0 ? 'Guided demo' : 'End guided demo'}</span>
                <ChevronRight size={15} />
              </button>
            )}
            <button
              title="Collapse sidebar"
              className="collapse"
              onClick={() => (innerWidth <= 950 ? setMobile(false) : setMini(!mini))}
            >
              {mini ? <PanelLeftOpen /> : <PanelLeftClose />}
              <span>Collapse sidebar</span>
            </button>
          </div>
        </aside>
        <div className="workspace">
          <header>
            <button title="Navigation" className="bare icon burger" onClick={() => setMobile(true)}>
              <MenuIcon />
            </button>
            <Menu
              cls="left org"
              button="bare"
              trigger={
                <>
                  <span className="orgIcon">
                    <Building2 size={18} />
                  </span>
                  <b>{s.name}</b>
                  <ChevronsUpDown size={15} />
                </>
              }
            >
              <small>Switch workspace</small>
              {[
                { id: 'demo', name: 'Northstar Systems' },
                { id: 'empty', name: 'My workspace' },
                ...spaces,
              ].map((w) => (
                <button key={w.id} onClick={() => switchTo(w.id)}>
                  {w.id === id ? s.name : w.name}
                  {w.id === id && <Check size={15} />}
                </button>
              ))}
              <hr />
              <button onClick={() => go('Settings')}>Workspace settings</button>
            </Menu>
            {s.demo && <span className="demoLabel">Demo Workspace</span>}
            <div className="fill" />
            <button
              className="globalSearch"
              title="Search workspace"
              onClick={() => show(<SearchPanel />, true)}
            >
              <Search size={17} />
              <span>Search…</span>
              <kbd>⌘ K</kbd>
            </button>
            <button
              className="primary upload"
              onClick={() => go('Data Imports', { upload: true, nonce: Date.now() })}
              title="Upload data"
            >
              <Upload size={16} />
              <span>Upload data</span>
            </button>
            <Menu
              button="bare icon bell"
              title="Notifications"
              trigger={
                <>
                  <Bell size={20} />
                  {active.length > 0 && <i />}
                </>
              }
            >
              <small>Notifications · {periodLabel(period)}</small>
              {active.map((f) => (
                <button key={f.id} onClick={() => go('Investigations', { id: f.id })}>
                  {f.title}
                </button>
              ))}
              {!active.length && <p>No open findings.</p>}
            </Menu>
            <Menu
              cls="profile"
              button="bare"
              title="User profile"
              trigger={
                <>
                  <span className="userPic">AM</span>
                  <ChevronDown size={15} />
                </>
              }
            >
              <small>Alex Morgan · Operations</small>
              <button onClick={() => go('Activity History')}>Activity history</button>
              <button onClick={() => go('Settings')}>Settings</button>
            </Menu>
          </header>
          <main>
            {step >= 0 && (
              <div className="tour">
                <PlayCircle />
                <div>
                  <b>
                    {step + 1} / {guide.length} · {guide[step][0]}
                  </b>
                  <span>{guide[step][1]}</span>
                </div>
                {step > 0 && <button onClick={() => jump(step - 1)}>Back</button>}
                <button
                  className="primary"
                  onClick={() => jump(step === guide.length - 1 ? -1 : step + 1)}
                >
                  {step === guide.length - 1 ? 'Finish' : 'Next'}
                </button>
                <button className="bare" title="End demo" onClick={() => jump(-1)}>
                  <X />
                </button>
              </div>
            )}
            <Screen key={id + page + JSON.stringify(arg)} />
          </main>
        </div>
        {busy && <div className="saving" />}
        <dialog
          ref={dialog}
          className={layer?.modal ? 'modal' : 'drawer'}
          onCancel={() => show(null)}
          onClick={(e) => {
            if (e.target === dialog.current) show(null)
          }}
        >
          <div>{layer?.node}</div>
          {msg && (
            <div className="toast" role="status">
              {msg}
            </div>
          )}
        </dialog>
        {msg && !layer && (
          <div className="toast" role="status">
            {msg}
          </div>
        )}
      </div>
    </AppContext.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
