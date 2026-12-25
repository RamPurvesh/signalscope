import { measure } from './analytics'
import {
  rangeFor,
  type State,
  type Row,
  departments,
  markets,
  verticals,
  segments,
  products,
  stages,
  reasons,
  makeRow,
  month,
  owner,
  now,
  offset,
  today,
} from './model'
const names = [
  'Alba',
  'Nordlicht',
  'Vela',
  'Helix',
  'Delta',
  'Berg',
  'Forma',
  'Verde',
  'Prisma',
  'Linea',
  'Solara',
  'Terra',
  'Lumen',
  'Viola',
  'Orion',
  'Crest',
  'Axia',
  'Evo',
  'Bianca',
  'Mare',
  'Atlas',
  'Arco',
  'Flux',
  'Faro',
  'Nova',
  'Porta',
  'Livio',
  'Nero',
  'Astra',
  'Torre',
]
const suffix = [
  'Retail',
  'Systems',
  'POS',
  'Networks',
  'Digital',
  'Commerce',
  'Pay',
  'Solutions',
  'Labs',
  'Point',
  'Partners',
  'Cloud',
]
const salesAliases = [
  'Lea Becker',
  'Anton Huber',
  'Marco Conti',
  'Clara Díaz',
  'Lou Bernard',
  'Olle Lund',
  'João Reis',
  'Marie Peeters',
]
const rates = [0.89, 0.94, 0.92, 1.02, 0.98, 0.91, 0.96, 1.04, 0.97, 1.01, 0.964, 0.9]
export function generate(anchor = month(-1), empty = false): State {
  let seed = 1729
  const rand = (max: number) => {
    seed = (seed * 16807) % 2147483647
    return Math.floor((seed / 2147483647) * max)
  }
  const rows: Row[] = []
  const state: State = {
    name: empty ? 'My workspace' : 'Northstar Systems',
    anchor,
    rows,
    actions: [],
    decisions: {},
    views: {},
    rules: {},
    log: [],
    imports: [],
    mappings: {},
    updated: now(),
    rev: 0,
    demo: !empty,
  }
  if (empty) return state
  function add(idx: number, data: Record<string, any>, t = 'Data Entry') {
    let r = makeRow(departments[idx], t, data)
    rows.push(r)
    return r
  }
  for (let m = 0; m < 12; m++) {
    const p = month(m - 11, anchor),
      last = m === 11,
      dt = (n: number) => p + '-' + String(n).padStart(2, '0')
    let deal = 0
    const deals: Row[] = []
    const plans = [
      [85, 40, 65, 56, 60, 35, 28, 31],
      [60, 30, 40, 30, 30, 20, 20, 20],
      [50, 20, 120, 60],
      [20, 10, 15, 12, 15, 10, 8, 10],
    ]
    const won = [
      [90, 42, 66, 60, 62, 37, 29, 34],
      [58, 30, 38, 28, 31, 20, 19, 21],
      [50, 15, 30, 35],
      [21, 11, 16, 13, 16, 10, 9, 9],
    ]
    for (let v = 0; v < 4; v++)
      plans[v].forEach((amount, k) => {
        const Market = markets[k],
          Vertical = verticals[v],
          target = amount * 1000
        add(
          0,
          {
            Target_ID: 'T-' + p + '-' + v + k,
            Reporting_Period: p,
            Vertical,
            Market,
            Metric: 'Revenue',
            Target_Value: target,
            Currency: 'EUR',
          },
          'Targets',
        )
        let remaining = last ? won[v][k] * 1000 : Math.round(target * rates[m])
        const delayed = v === 2 && k === 2 ? (last ? 30 : 3 + m) : 0
        for (let j = 0; j < 10 + delayed; j++) {
          const id = 'OP-' + p.replace('-', '') + '-' + String(++deal).padStart(3, '0')
          const isWon = j < 5,
            stall = j >= 10,
            ix = j - 10,
            open = stall || j >= 8
          const reason = stall
            ? reasons[last ? (ix < 12 ? 0 : ix < 20 ? 1 : ix < 26 ? 2 : 3) : rand(4)]
            : ''
          const related = stall && ix % 3 !== 2
          const value = isWon
            ? j === 4
              ? remaining
              : Math.round((remaining / (5 - j)) * (0.72 + rand(57) / 100))
            : stall
              ? ix < 10
                ? 7200
                : ix < 20
                  ? 6200
                  : 5000
              : 2000 + rand(75) * 100
          if (isWon) remaining -= value
          const closed = dt(3 + rand(25)),
            entered = stall ? offset(dt(1), -rand(23)) : open ? dt(23 + rand(5)) : closed
          const status = isWon ? 'Won' : open ? 'Open' : 'Lost',
            stage = isWon ? stages[4] : stall ? stages[2] : open ? stages[j % 2 ? 3 : 1] : stages[5]
          const account = 'AC-' + p.replace('-', '') + '-' + deal
          const record = add(0, {
            Opportunity_ID: id,
            Account_ID: account,
            Account_Name:
              names[stall ? ix : deal % 30] +
              ' ' +
              suffix[stall ? 2 : Math.floor(deal / 30)] +
              ' ' +
              ['DE', 'AT', 'IT', 'ES', 'FR', 'SE', 'PT', 'BE'][k],
            Reporting_Period: p,
            Vertical,
            Market,
            Customer_Segment: stall ? segments[0] : segments[rand(4)],
            Product: stall ? products[0] : products[rand(3)],
            Sales_Owner: salesAliases[k],
            Deal_Value: value,
            Currency: 'EUR',
            Created_Date: offset(entered, -(10 + rand(40))),
            Expected_Close_Date: open ? (stall ? dt(28) : offset(month(1, p) + '-01', -1)) : closed,
            Actual_Close_Date: open ? '' : closed,
            Current_Stage: stage,
            Stage_Entered_Date: entered,
            Deal_Status: status,
            Probability: isWon ? 1 : !open ? 0 : stall ? 0.45 : 0.65,
            Lost_Reason: open || isWon ? '' : ['Pricing', 'Contract terms', 'No decision'][rand(3)],
            Delay_Reason: reason,
            Sales_Notes: stall
              ? [
                  'Partner needs the callback signature guide before POS validation.',
                  'Retail adapter cannot process the new response format.',
                  'Legal team requested written confirmation on regional storage.',
                  'Test tenant credentials have not arrived.',
                ][reasons.indexOf(reason)] +
                ' Follow-up with ' +
                salesAliases[k] +
                ' on ' +
                dt((ix % 18) + 6) +
                '.'
              : isWon
                ? 'Terms accepted. Implementation handover scheduled.'
                : open
                  ? 'Procurement call scheduled for next week.'
                  : 'Decision recorded after customer review.',
            Next_Action: stall
              ? 'Review blocker with partner engineer'
              : open
                ? 'Confirm buyer approval'
                : '',
            Dependency_Department: stall
              ? reason === reasons[2]
                ? 'Operations'
                : reason === reasons[3]
                  ? 'Customer Success'
                  : 'Product'
              : '',
            Related_Ticket_ID: related ? 'CS-' + p + '-L' + ix : '',
            Last_Updated: dt(28),
          })
          deals.push(record)
          if (stall || isWon) {
            for (const [j, stageName] of [
              stages[1],
              stages[2],
              ...(isWon ? [stages[3], stages[4]] : []),
            ].entries()) {
              const dates = [
                record.Created_Date,
                stall ? entered : offset(entered, -8),
                offset(entered, -3),
                entered,
              ]
              const history = add(
                0,
                {
                  Event_ID: 'EV-' + id + '-' + j,
                  Opportunity_ID: id,
                  Current_Stage: stageName,
                  Stage_Entered_Date: dates[j],
                  Exit_Date: stall && j === 1 ? '' : dates[j + 1] || '',
                },
                'Stage History',
              )
              history._date = record._date
            }
          }
          if (stall) {
            if (related) {
              add(4, {
                Ticket_ID: record.Related_Ticket_ID,
                Customer_ID: account,
                Product: record.Product,
                Market,
                Customer_Segment: record.Customer_Segment,
                Issue_Category: reason,
                Opened_Date: dt(2 + (ix % 10)),
                Priority: 'High',
                Resolution_Time: 40 + ix,
                SLA_Target: 24,
                Customer_Status: 'Trial',
                Related_Opportunity_ID: id,
                Support_Notes: [
                  'Partner requested signed webhook examples. Documentation team notified.',
                  'Engineering reproduced an adapter mismatch in staging.',
                  'Data residency question forwarded for review.',
                  'Sandbox invitation pending.',
                ][reasons.indexOf(reason)],
              })
              if (record.Dependency_Department === 'Product')
                add(3, {
                  Feature_ID: 'PR-' + p + '-' + ix,
                  Product: record.Product,
                  Feature_Name:
                    ix < 12 ? 'Callback examples for POS partners' : 'Adapter compatibility patch',
                  Market,
                  Release_Target_Date: dt(14),
                  Eligible_Users: 30,
                  Active_Users: 14,
                  Adoption_Target: 0.8,
                  Status: 'Blocked',
                  Product_Owner: owner('Product'),
                  Blocker: reason,
                  Related_Ticket_ID: record.Related_Ticket_ID,
                  Product_Notes:
                    ix < 12
                      ? 'Documentation update awaiting engineering review. No published example for this ticket.'
                      : 'Fix in review with the platform team.',
                })
            }
          }
        }
      })
    markets.forEach((Market, k) => {
      const common = { Market, Reporting_Period: p }
      const leads = last ? 180 + k * 6 : 120 + k * 5 + rand(15)
      const q = [0.32, 0.37, 0.31, 0.38, 0.35, 0.36, 0.33, 0.31, 0.36, 0.38, 0.35, 0.256][m]
      add(1, {
        ...common,
        Campaign_ID: 'MK-' + p + k,
        Campaign_Name: Market + ' partner webinar',
        Channel: k % 2 ? 'Webinar' : 'Events',
        Campaign_Owner: owner('Marketing'),
        Budget: 6000,
        Actual_Spend: 5400 + rand(800),
        Leads: leads,
        Qualified_Leads: Math.round(leads * q),
        Opportunities: 14 + rand(10),
        Attributed_Revenue: 18000 + rand(6000),
        Campaign_Notes: last
          ? 'New audience mix after open registration. Check account fit.'
          : 'Registration list reviewed.',
      })
      add(
        1,
        {
          Target_ID: 'MT-' + p + k,
          Reporting_Period: p,
          Market,
          Metric: 'Qualification rate',
          Target_Value: 0.32,
        },
        'Targets',
      )
      for (let j = 0; j < 15; j++) {
        let hours = last
          ? k === 3
            ? 55
            : 15 + rand(4)
          : k === 3
            ? 21 + m
            : 20 + rand(6) + [5, 3, 4, 0, 3, -1, 1, 3, 0, 1, -1][m]
        add(2, {
          Case_ID: 'CA-' + p + k + '-' + j,
          Process_ID: 'ONB',
          Process_Name: 'Partner onboarding',
          Division: k === 3 ? 'Iberia' : 'Platform',
          Market,
          Process_Owner: owner('Operations'),
          Start_Date: dt(j + 1),
          Completion_Date: dt(j + 1 + Math.ceil(hours / 24)),
          SLA_Hours: 24,
          Actual_Processing_Hours: hours,
          Status: 'Completed',
          Delay_Reason: hours > 30 ? 'Capacity constraint' : '',
          Operational_Notes:
            hours > 30 ? 'Manual review queue exceeded staffing plan.' : 'Standard checks completed.',
        })
      }
      add(3, {
        Feature_ID: 'FT-' + p + k,
        Product: products[1],
        Feature_Name: 'Receipt export ' + Market,
        Market,
        Release_Target_Date: dt(6),
        Actual_Release_Date: dt(5),
        Eligible_Users: 1000,
        Active_Users: 735 + rand(95) + m * 4,
        Adoption_Target: 0.75,
        Status: 'Live',
        Product_Owner: owner('Product'),
        Product_Notes: 'Rolled out to eligible accounts.',
      })
      for (let j = 0; j < 7; j++) {
        const r = deals.filter((x) => x.Market === Market && x.Deal_Status === 'Won')[j]
        const hours = 2 + rand(21) + (j === 0 && m % 3 === 0 ? 18 : 0)
        add(4, {
          Ticket_ID: 'CS-' + p + '-' + k + j,
          Customer_ID: r.Account_ID,
          Market,
          Customer_Segment: r.Customer_Segment,
          Product: r.Product,
          Issue_Category: 'Account setup',
          Opened_Date: dt(3 + j),
          Resolved_Date: dt(3 + j + Math.ceil(hours / 24)),
          Priority: 'Medium',
          Resolution_Time: hours,
          SLA_Target: 24,
          CSAT_Score: 4,
          Customer_Status: 'Active',
          Related_Opportunity_ID: r.Opportunity_ID,
          Support_Notes: 'Account configuration reviewed with administrator.',
        })
        add(
          4,
          { Customer_ID: r.Account_ID, Reporting_Period: p, Customer_Status: 'Active', Market },
          'Customers',
        )
      }
      const budget = {
        Reporting_Period: p,
        Department: departments[k % 7],
        Cost_Center: 'CC-' + k,
        Category: 'Services',
        Currency: 'EUR',
      }
      add(5, { ...budget, Budget_ID: 'BU-' + p + k, Budget: 50000 }, 'Budgets')
      add(5, {
        ...budget,
        Transaction_ID: 'TX-' + p + k,
        Actual_Amount: 44000 + rand(7000),
        Transaction_Type: 'Expense',
        Due_Date: dt(24),
        Payment_Date: dt(23),
        Payment_Status: 'Paid',
        Finance_Notes: 'Monthly supplier invoice reconciled.',
      })
      add(6, {
        Requisition_ID: 'HR-' + p + k,
        Department: departments[k % 7],
        Role: ['Account executive', 'Support engineer', 'Data analyst'][k % 3],
        Market,
        Planned_Hires: 2,
        Actual_Hires: k < (last ? 2 : m % 4) ? 1 : 2,
        Opening_Date: dt(1),
        Hiring_Stage: 'Offer',
        Recruitment_Owner: owner('Human Resources'),
        Vacancy_Status: 'In review',
        Capacity_Notes: 'Hiring plan reviewed by team lead.',
      })
    })
  }
  state.actions = [
    'Publish POS callback examples',
    'Confirm adapter test coverage',
    'Review lead qualification criteria',
    'Clear onboarding review queue',
    'Triage overdue support tickets',
  ].map((title, i) => {
    const dept = departments[[3, 0, 1, 2, 4][i]]
    return {
      id: 'ACT-10' + i,
      title,
      dept,
      issue: ['INV-102', 'INV-101', 'INV-104', 'INV-105', 'INV-103'][i],
      owner: owner(dept),
      priority: i < 2 ? 'High' : 'Medium',
      status: i % 2 ? 'In progress' : 'To do',
      due: offset(today(), [-3, -1, 3, 6, 9][i]),
      outcome: 'Return the department KPI to target',
      baseline: measure(rows, dept, rangeFor(month(-1, anchor))).actual,
      period: month(-1, anchor),
      comments: [],
    }
  })
  state.log.push({
    time: now(),
    event: 'Demo workspace initialized',
    ref: 'Northstar',
    details: rows.length + ' records including targets and related tables',
  })
  return state
}
