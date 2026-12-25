import { type Report, exportRows } from './reports'
import { addSheet, csv } from './files'
import Excel from 'exceljs'
export async function makeReport(report: Report, format: string) {
  if (format === 'csv') return csv(exportRows(report.records))
  if (format === 'xlsx') {
    const book = new Excel.Workbook()
    addSheet(
      book,
      'Report',
      ['SignalScope', report.title],
      [
        ['Scope', report.subtitle],
        ['Generated', report.time],
        ['Sources', report.sources],
      ],
    )
    report.sections.forEach((g, i) =>
      addSheet(book, i + 1 + ' ' + g.title.slice(0, 26), g.heads, g.rows),
    )
    const [heads, ...rows] = exportRows(report.records)
    addSheet(book, 'Source records', heads, rows)
    return book.xlsx.writeBuffer()
  }
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  const font = await import('./reportFonts')
  for (const [style, bytes] of [
    ['normal', font.regular],
    ['bold', font.bold],
  ]) {
    const file = 'LiberationSans-' + style + '.ttf'
    doc.addFileToVFS(file, bytes)
    doc.addFont(file, 'LiberationSans', style)
  }
  const clean = (s: string) => s.replaceAll('−', '-')
  const W = doc.internal.pageSize.getWidth(),
    H = doc.internal.pageSize.getHeight()
  let y = 68
  doc.setTextColor('#132941').setFont('LiberationSans', 'bold').setFontSize(21)
  doc.text(report.title, 38, y)
  doc.setFont('LiberationSans', 'normal').setFontSize(10).setTextColor('#455d76')
  const info = doc.splitTextToSize(report.subtitle + '\nSources: ' + report.sources, 510)
  doc.text(info, 38, y + 20)
  y += 32 + info.length * 13
  for (const section of report.sections) {
    if (y > H - 125) {
      doc.addPage()
      y = 58
    }
    doc
      .setTextColor('#142e49')
      .setFontSize(12)
      .setFont('LiberationSans', 'bold')
      .text(section.title, 38, y)
    autoTable(doc, {
      startY: y + 9,
      margin: { left: 38, right: 38, top: 50, bottom: 48 },
      theme: 'striped',
      head: [section.heads],
      body: section.rows.map((r) => r.map(clean)),
      styles: {
        font: 'LiberationSans',
        fontSize: 8.6,
        cellPadding: 6.5,
        textColor: '#253c54',
        overflow: 'linebreak',
        valign: 'middle',
      },
      headStyles: { fillColor: '#234667', textColor: '#ffffff' },
      alternateRowStyles: { fillColor: '#f2f6fb' },
      rowPageBreak: 'avoid',
    })
    y = (doc as any).lastAutoTable.finalY + 25
  }
  for (let i = 1; i <= doc.getNumberOfPages(); i++) {
    doc.setPage(i)
    doc
      .setFont('LiberationSans', 'bold')
      .setFontSize(11)
      .setTextColor('#2365ce')
      .text('SignalScope', 38, 28)
    doc
      .setDrawColor('#d9e3ed')
      .line(38, 36, W - 38, 36)
      .line(38, H - 37, W - 38, H - 37)
    doc
      .setFont('LiberationSans', 'normal')
      .setFontSize(8)
      .setTextColor('#536b83')
      .text('Generated ' + report.time + '     |     ' + report.title, 38, H - 21)
      .text(i + ' / ' + doc.getNumberOfPages(), W - 38, H - 21, { align: 'right' })
  }
  return doc.output('arraybuffer')
}
