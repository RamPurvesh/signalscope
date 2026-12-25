import Excel from 'exceljs'
import Papa from 'papaparse'
import { zipSync, strToU8, Unzip } from 'fflate'
import { type Sheet, dateValue, dangerous, isDate } from './imports'
import {
  type Row,
  fields,
  mandatory,
  numeric,
  money,
  tables,
  dropdowns,
  day,
  month,
  unique,
  rangeFor,
  departments,
} from './model'
import { generate } from './seed'
export const samples = [
  'Sales_Baseline.xlsx',
  'Sales_Updated.xlsx',
  'Sales_Data_Quality_Issues.xlsx',
  'Sales_Custom_Columns.csv',
  'Product_Dependencies.xlsx',
  'Customer_Support.xlsx',
]
const safe = (v: any) => (typeof v === 'string' && dangerous(v) ? "'" + v : (v ?? ''))
export const csv = (rows: any[][]) => '\uFEFF' + Papa.unparse(rows.map((row) => row.map(safe)))
export function download(data: any, name: string) {
  const url = URL.createObjectURL(
    new Blob([data], {
      type: name.endsWith('csv')
        ? 'text/csv;charset=utf-8'
        : name.endsWith('.xlsx')
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'application/octet-stream',
    }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
export function addSheet(
  w: Excel.Workbook,
  name: string,
  cols: string[],
  rows: any[][],
  req: string[] = [],
) {
  const sheet = w.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] })
  sheet.columns = cols.map((c, i) => ({
    header: c,
    key: c,
    width: Math.max(
      17,
      Math.min(65, c.length + 6),
      ...rows.slice(0, 40).map((r) => Math.min(65, String(r[i] ?? '').length + 3)),
    ),
  }))
  sheet.addRows(rows.map((row) => row.map(safe)))
  sheet.getRow(1).height = 27
  sheet.getRow(1).eachCell((cell, n) => {
    const required = req.includes(cols[n - 1])
    cell.font = { color: { argb: 'FFFFFFFF' }, bold: true }
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: required ? 'FF126E82' : 'FF152F4D' },
    }
    cell.alignment = { vertical: 'middle', indent: 1 }
    if (required) cell.note = 'Required field'
  })
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } }
  return sheet
}
export function example(d: string, anchor = month(-1), sample = '') {
  let rows = generate(anchor).rows.filter((r) => r._dept === d && r._date.startsWith(anchor))
  if (sample === samples[1]) {
    const delayed = rows.filter((r) => r.Delay_Reason)
    delayed.forEach((r, i) => {
      if (i < 3 || (i >= 10 && i < 17) || (i >= 20 && i < 25)) {
        const prev = rows.find((h) => h.Event_ID === 'EV-' + r._id + '-1')
        if (prev) prev.Exit_Date = anchor + '-22'
        for (const j of [2, 3]) {
          const eventId = 'EV-' + r._id + '-' + j
          rows.push({
            ...r,
            _id: eventId,
            _table: 'Stage History',
            Event_ID: eventId,
            Current_Stage: j === 2 ? 'Negotiation' : 'Closed Won',
            Stage_Entered_Date: anchor + (j === 2 ? '-22' : '-28'),
            Exit_Date: j === 2 ? anchor + '-28' : '',
          })
        }
        Object.assign(r, {
          Deal_Status: 'Won',
          Current_Stage: 'Closed Won',
          Probability: 1,
          Actual_Close_Date: anchor + '-28',
          Stage_Entered_Date: anchor + '-28',
          Delay_Reason: '',
          Sales_Notes: 'Validation completed and contract signed.',
          Dependency_Department: '',
          Next_Action: 'Hand over to implementation',
        })
      }
    })
  }
  if (sample === samples[2]) {
    rows = rows.filter((r) => r._table === 'Data Entry').slice(0, 10)
    rows[1].Opportunity_ID = rows[0].Opportunity_ID
    rows[2].Deal_Value = 'not a number'
    rows[3].Market = ''
    rows[4].Actual_Close_Date = '31.02.2025'
    rows[5].Currency = 'GBP'
    rows[6].Deal_Status = 'Open'
  }
  return rows
}
export async function template(
  d: string,
  filled = false,
  format = 'xlsx',
  anchor = month(-1),
  sample = '',
) {
  const data = example(d, anchor, sample)
  if (sample === samples[3])
    return (
      '\uFEFF' +
      Papa.unparse(
        [
          [
            'Deal ID',
            'Company',
            'Period',
            'Business vertical',
            'Region',
            'Opportunity Amount',
            'Status',
            'Sales Representative',
            'Close Date',
            'Description',
            'Currency',
          ],
          ...data
            .filter((r) => r.Deal_Status === 'Won')
            .slice(0, 12)
            .map((r, i) => [
              'NEW-' + i,
              r.Account_Name,
              anchor,
              r.Vertical,
              r.Market,
              r.Deal_Value + ',50',
              'Won',
              r.Sales_Owner,
              r.Actual_Close_Date.split('-').reverse().join('.'),
              r.Sales_Notes,
              'EUR',
            ]),
        ],
        { delimiter: ';' },
      )
    )
  const workbook = new Excel.Workbook(),
    bundle: Record<string, Uint8Array> = {}
  addSheet(
    workbook,
    'Instructions',
    ['SignalScope • ' + d, 'Data import guide'],
    [
      ['1   Prepare', 'Enter one record per row in Data Entry. Teal headers are required.'],
      ['2   Plan', 'Enter monthly targets or budgets only once per allocation.'],
      ['3   Format', 'Use EUR, YYYY-MM reporting periods, and DD.MM.YYYY dates.'],
      ['4   Review', 'Use unique IDs. No formulas, macros or external links.'],
      ['5   Upload', 'Example Records is ignored. Upload completed sheets together.'],
      ['Missing values', 'Leave optional fields blank. Enter percentages as 30% or 0.30.'],
    ],
  )
  const dict: any[][] = []
  for (const t of tables[d]) {
    const cols = fields(d, t),
      req = mandatory(d, t)
    const rows = filled ? data.filter((r) => r._table === t).map((r) => cols.map((c) => r[c] ?? '')) : []
    bundle[t + '.csv'] = strToU8(csv([cols, ...rows]))
    const sheet = addSheet(workbook, t, cols, rows, req)
    cols.forEach((c, i) => {
      const col = sheet.getColumn(i + 1),
        ex = data.find((r) => r._table === t && r[c] != null)?.[c]
      if (isDate(c)) {
        col.numFmt = 'dd.mm.yyyy'
        col.eachCell((cell, n) => {
          if (n > 1 && cell.value && dateValue(String(cell.value)))
            cell.value = new Date(String(cell.value))
        })
      }
      if (money.includes(c)) col.numFmt = '"€"#,##0.00'
      if (['Probability', 'Adoption_Target'].includes(c) || (c === 'Target_Value' && d === 'Marketing'))
        col.numFmt = '0.0%'
      if (dropdowns[c])
        (sheet as any).dataValidations.add(col.letter + '2:' + col.letter + '5001', {
          type: 'list',
          allowBlank: !req.includes(c),
          formulae: ['"' + dropdowns[c].join(',') + '"'],
          showErrorMessage: true,
          error: 'Select a reference value.',
        })
      const type = isDate(c)
        ? 'Calendar date'
        : c === 'Reporting_Period'
          ? 'Reporting month YYYY-MM'
          : numeric.includes(c)
            ? money.includes(c)
              ? 'Amount in EUR'
              : 'Number'
            : c.endsWith('_ID')
              ? 'Stable record identifier'
              : 'Text'
      dict.push([
        t,
        c,
        req.includes(c) ? 'Required' : 'Optional',
        type,
        c.replaceAll('_', ' ') + ' · ' + (dropdowns[c]?.join(', ') || type),
        ex ?? '',
      ])
    })
  }
  addSheet(
    workbook,
    'Reference Values',
    ['Field', 'Allowed / suggested values'],
    Object.entries(dropdowns).map(([k, v]) => [k, v.join(', ')]),
  )
  addSheet(
    workbook,
    'Data Dictionary',
    ['Sheet', 'Column', 'Requirement', 'Format', 'Description', 'Example'],
    dict,
  )
  addSheet(
    workbook,
    'Example Records',
    fields(d),
    data
      .filter((r) => r._table === 'Data Entry')
      .slice(0, 4)
      .map((r) => fields(d).map((c) => r[c])),
  )
  if (format === 'csv') return tables[d].length > 1 ? zipSync(bundle) : bundle['Data Entry.csv']
  return workbook.xlsx.writeBuffer()
}
function guardArchive(bytes: Uint8Array) {
  // Inspect central directory sizes before handing compressed XML to the workbook reader.
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let end = bytes.length - 22
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw Error('Not a valid Excel file.')
  let at = v.getUint32(end + 16, true),
    size = 0
  const count = v.getUint16(end + 10, true)
  if (count > 400) throw Error('Too many workbook parts.')
  for (let i = 0; i < count; i++) {
    if (v.getUint32(at, true) !== 0x02014b50) throw Error('Corrupt workbook.')
    const n = v.getUint16(at + 28, true),
      path = new TextDecoder().decode(bytes.slice(at + 46, at + 46 + n))
    size += v.getUint32(at + 24, true)
    if (
      size > 32000000 ||
      /\.bin|externalLinks|embeddings|\.\.\/|vbaProject|activeX|macrosheet/i.test(path) ||
      v.getUint16(at + 8, true) & 1
    )
      throw Error('Unsafe, encrypted or oversized workbook. Save a clean XLSX under 32 MB expanded.')
    at += 46 + n + v.getUint16(at + 30, true) + v.getUint16(at + 32, true)
  }
}
export async function readFile(file: File, d: string): Promise<Sheet[]> {
  if (!file.size || file.size > 8 * 1024 * 1024)
    throw Error('Select a non-empty XLSX or CSV up to 8 MB.')
  const sheets: Sheet[] = []
  function parse(name: string, values: string[][]) {
    const headers = values[0]?.map((h) => String(h).trim()) || []
    const rows = values.slice(1).filter((r) => r.some((v) => String(v).trim()))
    if (!rows.length) return
    if (
      rows.length > 15000 ||
      headers.length > 100 ||
      !headers.length ||
      headers.some((h) => !h || h.length > 120) ||
      unique(headers).length !== headers.length ||
      rows.some((r) => r.length > headers.length)
    )
      throw Error(
        'Use unique, non-empty headers and at most 15,000 rows and 100 columns per sheet. Check delimiter and column counts.',
      )
    const table =
      tables[d].find((t) => t.toLowerCase() === name.replace(/\.csv$/i, '').toLowerCase()) ||
      'Data Entry'
    sheets.push({ table, name, headers, rows })
  }
  if (/\.csv$/i.test(file.name)) {
    const parsed = Papa.parse<string[]>((await file.text()).replace(/^\uFEFF/, ''), {
      skipEmptyLines: 'greedy',
      delimitersToGuess: [';', ',', '\t', '|'],
    })
    if (parsed.errors.length) throw Error('CSV parsing failed. Check quote marks and separators.')
    parse(file.name, parsed.data)
  } else if (/\.xlsx$/i.test(file.name)) {
    const bytes = await file.arrayBuffer()
    guardArchive(new Uint8Array(bytes))
    const w = new Excel.Workbook()
    await w.xlsx.load(bytes as any)
    for (const sheet of w.worksheets) {
      if (sheet.rowCount > 16000 || sheet.columnCount > 100) throw Error('Worksheet too large.')
      const skip = ['Instructions', 'Example Records', 'Data Dictionary', 'Reference Values'].includes(
        sheet.name,
      )
      const values: string[][] = []
      sheet.eachRow((row) => {
        const cells: string[] = []
        row.eachCell({ includeEmpty: true }, (cell, col) => {
          const v = cell.value
          if (v && typeof v === 'object' && !(v instanceof Date) && !('richText' in v))
            throw Error(
              'Unsupported formula, link or object at ' +
                sheet.name +
                ' ' +
                cell.address +
                '. Paste values only.',
            )
          cells[col - 1] = v instanceof Date ? day(v) : String(cell.text ?? '')
        })
        values.push(cells)
      })
      if (!skip) parse(sheet.name, values)
    }
  } else throw Error('Supported formats are .xlsx and .csv.')
  if (!sheets.length)
    throw Error('No data rows found. Add records to Data Entry. Example Records is ignored.')
  return sheets
}
