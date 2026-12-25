export const departments = [
  'Sales',
  'Marketing',
  'Operations',
  'Product',
  'Customer Success',
  'Finance',
  'Human Resources',
]
export const owners = [
  'Elena Rossi',
  'Lukas Weber',
  'Sofia Costa',
  'Jonas Berg',
  'Camille Laurent',
  'Markus Klein',
  'Anna Fischer',
]
export const markets = [
  'Germany',
  'Austria',
  'Italy',
  'Spain',
  'France',
  'Sweden',
  'Portugal',
  'Belgium',
]
export const verticals = ['Enterprise Sales', 'SME Sales', 'Channel Partnerships', 'Account Management']
export const segments = ['POS Vendors', 'Retailers', 'System Integrators', 'Hospitality']
export const products = ['Connect API', 'Core Platform', 'Ledger Sync']
export const stages = [
  'Qualification',
  'Discovery',
  'Technical Validation',
  'Negotiation',
  'Closed Won',
  'Closed Lost',
]
export const reasons = [
  'Missing API documentation',
  'Integration compatibility issues',
  'Pending compliance clarification',
  'Delayed sandbox access',
]
export const tables: Record<string, string[]> = {
  Sales: ['Data Entry', 'Targets', 'Stage History'],
  Marketing: ['Data Entry', 'Targets'],
  Operations: ['Data Entry'],
  Product: ['Data Entry'],
  'Customer Success': ['Data Entry', 'Customers'],
  Finance: ['Data Entry', 'Budgets'],
  'Human Resources': ['Data Entry'],
}
export const columns: Record<string, string> = {
  Sales:
    'Opportunity_ID Account_ID Account_Name Reporting_Period Vertical Market Customer_Segment Product Sales_Owner Deal_Value Currency Created_Date Expected_Close_Date Actual_Close_Date Current_Stage Stage_Entered_Date Deal_Status Probability Lost_Reason Delay_Reason Sales_Notes Next_Action Dependency_Department Related_Ticket_ID Last_Updated',
  Targets: 'Target_ID Reporting_Period Vertical Market Metric Target_Value Currency',
  'Stage History': 'Event_ID Opportunity_ID Current_Stage Stage_Entered_Date Exit_Date',
  Marketing:
    'Campaign_ID Campaign_Name Market Channel Reporting_Period Campaign_Owner Budget Actual_Spend Leads Qualified_Leads Opportunities Attributed_Revenue Campaign_Notes Blocker Related_Sales_Campaign_ID',
  Operations:
    'Case_ID Process_ID Process_Name Division Market Process_Owner Start_Date Completion_Date SLA_Hours Actual_Processing_Hours Status Exception_Type Delay_Reason Dependency_Department Related_Record_ID Operational_Notes',
  Product:
    'Feature_ID Product Feature_Name Market Release_Target_Date Actual_Release_Date Eligible_Users Active_Users Adoption_Target Status Product_Owner Blocker Dependency_Department Related_Ticket_ID Product_Notes',
  'Customer Success':
    'Ticket_ID Customer_ID Market Customer_Segment Product Issue_Category Opened_Date Resolved_Date Priority Resolution_Time SLA_Target CSAT_Score Customer_Status Churn_Reason Related_Opportunity_ID Support_Notes',
  Customers: 'Customer_ID Reporting_Period Customer_Status Churn_Reason Market',
  Finance:
    'Transaction_ID Reporting_Period Department Cost_Center Category Actual_Amount Currency Transaction_Type Due_Date Payment_Date Payment_Status Variance_Reason Finance_Notes',
  Budgets: 'Budget_ID Reporting_Period Department Cost_Center Category Budget Currency',
  'Human Resources':
    'Requisition_ID Department Role Market Planned_Hires Actual_Hires Opening_Date Closing_Date Hiring_Stage Recruitment_Owner Vacancy_Status Delay_Reason Capacity_Notes',
}
const required: Record<string, string> = {
  Sales: 'Opportunity_ID Reporting_Period Vertical Market Deal_Value Deal_Status',
  Targets: 'Target_ID Reporting_Period Metric Target_Value',
  'Stage History': 'Event_ID Opportunity_ID Current_Stage Stage_Entered_Date',
  Marketing: 'Campaign_ID Reporting_Period Market Leads Qualified_Leads',
  Operations: 'Case_ID Start_Date Market SLA_Hours Actual_Processing_Hours',
  Product: 'Feature_ID Product Release_Target_Date Eligible_Users Active_Users Adoption_Target',
  'Customer Success': 'Ticket_ID Opened_Date Market Resolution_Time SLA_Target',
  Customers: 'Customer_ID Reporting_Period Customer_Status',
  Finance: 'Transaction_ID Reporting_Period Department Actual_Amount',
  Budgets: 'Budget_ID Reporting_Period Department Budget',
  'Human Resources': 'Requisition_ID Opening_Date Department Planned_Hires Actual_Hires',
}
export const fields = (d: string, t = 'Data Entry') => columns[t === 'Data Entry' ? d : t].split(' ')
export const mandatory = (d: string, t = 'Data Entry') => required[t === 'Data Entry' ? d : t].split(' ')
export const numeric =
  'Target_Value Deal_Value Probability Budget Actual_Spend Leads Qualified_Leads Opportunities Attributed_Revenue SLA_Hours Actual_Processing_Hours Eligible_Users Active_Users Adoption_Target Resolution_Time SLA_Target CSAT_Score Actual_Amount Planned_Hires Actual_Hires'.split(
    ' ',
  )
export const money =
  'Target_Value Deal_Value Budget Actual_Spend Attributed_Revenue Actual_Amount'.split(' ')
export const dropdowns: Record<string, string[]> = {
  Market: markets,
  Vertical: verticals,
  Customer_Segment: segments,
  Product: products,
  Current_Stage: stages,
  Deal_Status: ['Won', 'Lost', 'Open'],
  Priority: ['High', 'Medium', 'Low'],
  Department: departments,
  Dependency_Department: departments,
  Currency: ['EUR'],
  Metric: ['Revenue', 'Qualification rate'],
}
export type Row = {
  _dept: string
  _table: string
  _date: string
  _source: string
  _id: string
  [key: string]: any
}
export type Range = { start: string; end: string }
export type Action = {
  id: string
  title: string
  issue: string
  dept: string
  owner: string
  priority: string
  due: string
  status: string
  outcome: string
  baseline: number | null
  period: string
  comments: string[]
}
export type Decision = {
  scopeKey?: string
  status?: string
  owner?: string
  feedback?: string
  classification?: string
  context?: string
  updated?: string
  detected?: string
  refs?: string[]
  title?: string
  dept?: string
}
export type Log = { time: string; event: string; ref: string; details: string }
export type ImportLog = {
  id: string
  time: string
  file: string
  dept: string
  added: number
  updated: number
  rejected: number
  duplicates: number
  warnings: number
  periods: string[]
  mode: string
  errors: string[]
  undo?: Row[]
  written?: string[]
  undone?: boolean
}
export type State = {
  name: string
  anchor: string
  rows: Row[]
  actions: Action[]
  decisions: Record<string, Decision>
  mappings: Record<string, Record<string, string>>
  views: Record<string, any>
  imports: ImportLog[]
  log: Log[]
  updated: string
  rev: number
  demo: boolean
  rules: Record<string, string>
}
export const now = () => new Date().toISOString()
export const day = (d: Date) => d.toISOString().slice(0, 10)
export const today = () => now().slice(0, 10)
export const offset = (date: string, n: number) => day(new Date(+new Date(date) + n * 86400000))
export function month(n = 0, base = today()) {
  let d = new Date(base.slice(0, 7) + '-01')
  d.setUTCMonth(d.getUTCMonth() + n)
  return day(d).slice(0, 7)
}
export const rangeFor = (m: string): Range => ({
  start: m + '-01',
  end: offset(month(1, m) + '-01', -1),
})
export const inRange = (r: Row, p: Range) => r._date >= p.start && r._date <= p.end
export const rowKey = (r: Row) =>
  JSON.stringify([r._dept, r._table, r._id, r._table === 'Customers' ? r.Reporting_Period : ''])
export function makeRow(
  d: string,
  t: string,
  values: Record<string, any>,
  source = 'Northstar demo',
): Row {
  const _id = String(values[fields(d, t)[0]] || '')
  const p = values.Reporting_Period
  const event =
    values.Actual_Close_Date || values.Expected_Close_Date || values.Due_Date || values.Created_Date
  const date = p
    ? event?.startsWith(p)
      ? event
      : p + '-01'
    : values.Start_Date ||
      values.Release_Target_Date ||
      values.Opened_Date ||
      values.Opening_Date ||
      values.Stage_Entered_Date
  return { ...values, _dept: d, _table: t, _source: source, _date: date, _id }
}
export const unique = <T>(a: T[]) => Array.from(new Set(a))
export const owner = (d: string) => owners[departments.indexOf(d)] || 'Unassigned'
export const recordOwner = (r: Row) =>
  r.Sales_Owner ||
  r.Process_Owner ||
  r.Product_Owner ||
  r.Campaign_Owner ||
  r.Recruitment_Owner ||
  owner(r._dept)
export const recordName = (r: Row) =>
  r.Account_Name ||
  r.Campaign_Name ||
  r.Feature_Name ||
  r.Process_Name ||
  r.Issue_Category ||
  r.Role ||
  r.Category ||
  r.Metric ||
  r._id
export const note = (r: Row) =>
  [
    r.Delay_Reason,
    r.Blocker,
    r.Lost_Reason,
    r.Sales_Notes,
    r.Support_Notes,
    r.Operational_Notes,
    r.Product_Notes,
    r.Campaign_Notes,
    r.Finance_Notes,
    r.Capacity_Notes,
  ]
    .filter(Boolean)
    .join(' · ')
export const sum = (rows: Row[], key: string) =>
  Math.round(rows.reduce((n, r) => n + (Number(r[key]) || 0), 0) * 100) / 100
export const ratio = (a: number, b: number) => (b ? (a / b) * 100 : null)
export const fmt = (n: number | null | undefined, u = '€', sign = false) =>
  n == null
    ? '—'
    : (n < 0 ? '−' : sign && n > 0 ? '+' : '') +
      (u === '€' ? '€' : '') +
      Math.abs(n).toLocaleString('en-GB', { maximumFractionDigits: u === '€' ? 2 : 1 }) +
      (u === '€' ? '' : u)
export const dateLabel = (date: string, long = false) =>
  date
    ? new Date(date).toLocaleDateString('en-GB', {
        day: long ? undefined : 'numeric',
        month: long ? 'long' : 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '—'
export const periodLabel = (p: Range) =>
  p.start.endsWith('01') && rangeFor(p.start.slice(0, 7)).end === p.end
    ? dateLabel(p.start, true)
    : dateLabel(p.start) + ' – ' + dateLabel(p.end)
export function previous(p: Range): Range {
  const end = offset(p.start, -1)
  if (p.start.endsWith('-01') && rangeFor(p.end.slice(0, 7)).end === p.end) {
    const n =
      (+p.end.slice(0, 4) - +p.start.slice(0, 4)) * 12 + +p.end.slice(5, 7) - +p.start.slice(5, 7) + 1
    return { start: month(-n, p.start) + '-01', end }
  }
  return { start: offset(end, (+new Date(p.start) - +new Date(p.end)) / 86400000), end }
}
