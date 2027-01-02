import jsPDF, { GState } from 'jspdf'
import type { MonthlyReportData } from '@/lib/dal/monthly-report'

type RGB = [number, number, number]

const HEADER_BG: RGB = [185, 28, 28] // brand-700
const HEADER_WORDMARK: RGB = [255, 255, 255]
const HEADER_SUB: RGB = [252, 221, 221]

const pal = {
  bg: [255, 255, 255] as RGB,
  panel: [253, 232, 232] as RGB,
  panelAlt: [254, 243, 243] as RGB,
  text: [28, 28, 30] as RGB,
  muted: [113, 113, 122] as RGB,
  accent: [185, 28, 28] as RGB,
  heat1: [252, 204, 204] as RGB,
  heat2: [239, 68, 68] as RGB,
}

function sectionLabel(doc: jsPDF, text: string, x: number, y: number): void {
  doc.setFillColor(...pal.accent)
  doc.roundedRect(x, y - 2.6, 2.4, 2.4, 0.6, 0.6, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(...pal.muted)
  doc.text(text, x + 4.5, y)
}

function highlightLine(avgCompletion: number): string {
  if (avgCompletion >= 85) return 'Outstanding consistency this month — Jai Swaminarayan!'
  if (avgCompletion >= 60) return 'Strong month overall — keep the momentum going.'
  if (avgCompletion >= 30) return 'A steady start — there is room to build further next month.'
  return 'Every activity counts — a fresh month is a fresh start.'
}

const PT_TO_MM = 25.4 / 72
const GUJARATI_RUN = /([\u0A80-\u0AFF][\u0A80-\u0AFF\s]*[\u0A80-\u0AFF]|[\u0A80-\u0AFF])/

/** The app's Gujarati font stack (Noto Sans Gujarati from next/font), loaded so a canvas can use it. */
async function gujaratiFamily(): Promise<string> {
  const family = getComputedStyle(document.body).getPropertyValue('--font-gujarati').trim() || 'sans-serif'
  await document.fonts.load(`400 40px ${family}`, 'ગુણ').catch(() => undefined)
  return family
}

/**
 * Draws text at a baseline, left-aligned, in Helvetica, with any Gujarati in it drawn by the browser.
 * jsPDF can embed a Gujarati font but can't shape it (ુ would sit beside ગ instead of under it),
 * so each Gujarati run is drawn on a canvas, which shapes it properly, and placed as an image.
 */
function textWithGujarati(doc: jsPDF, text: string, x: number, y: number, sizePt: number, color: RGB, family: string): void {
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(sizePt)
  doc.setTextColor(...color)
  let cx = x
  for (const part of text.split(GUJARATI_RUN)) {
    if (!part) continue
    if (!GUJARATI_RUN.test(part)) {
      doc.text(part, cx, y)
      cx += doc.getTextWidth(part)
      continue
    }
    const pxPerPt = 12 // sharp when zoomed in or printed
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    const font = `400 ${sizePt * pxPerPt}px ${family}`
    ctx.font = font
    const m = ctx.measureText(part)
    const ascent = Math.ceil(m.actualBoundingBoxAscent) + 2
    const descent = Math.ceil(m.actualBoundingBoxDescent) + 2
    canvas.width = Math.ceil(m.width) + 2
    canvas.height = ascent + descent
    ctx.font = font // resizing the canvas resets it
    ctx.fillStyle = `rgb(${color.join(',')})`
    ctx.fillText(part, 1, ascent)
    const mmPerPx = PT_TO_MM / pxPerPt
    doc.addImage(canvas.toDataURL('image/png'), 'PNG', cx - mmPerPx, y - ascent * mmPerPx, canvas.width * mmPerPx, canvas.height * mmPerPx)
    cx += m.width * mmPerPx
  }
}

const monthLabel = (monthKey: string) =>
  new Date(`${monthKey}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Builds and downloads a one-page PDF summary of a member's month, entirely client-side. */
export async function generateMonthlyReportPdf(data: MonthlyReportData): Promise<void> {
  const gujarati = await gujaratiFamily()
  const label = monthLabel(data.month)
  const { daysInMonth, firstWeekday } = data

  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageW = 210
  const pageH = 297
  const marginX = 18
  const contentW = pageW - marginX * 2
  let y = 0

  doc.setFillColor(...pal.bg)
  doc.rect(0, 0, pageW, pageH, 'F')

  // ---- Header: brand band ----
  const bandH = 34
  doc.setFillColor(...HEADER_BG)
  doc.rect(0, 0, pageW, bandH, 'F')
  doc.setFillColor(255, 255, 255)
  doc.setGState(new GState({ opacity: 0.08 }))
  doc.triangle(pageW * 0.62, 0, pageW, 0, pageW, bandH * 0.85, 'F')
  doc.setGState(new GState({ opacity: 1 }))

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(22)
  doc.setTextColor(...HEADER_WORDMARK)
  doc.text('Aahanik', marginX, 20)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(...HEADER_SUB)
  doc.text('MONTHLY REPORT', pageW - marginX, 14, { align: 'right' })
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.setTextColor(...HEADER_WORDMARK)
  doc.text(label, pageW - marginX, 22, { align: 'right' })

  y = bandH + 13

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.setTextColor(...pal.text)
  doc.text(data.displayName || 'Member', marginX, y)
  y += 6
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...pal.muted)
  doc.text(data.kshetra ? `${data.kshetra} Kshetra` : '—', marginX, y)
  y += 11

  // ---- Row: hero stat (left) + compact secondary stats (right) ----
  const rowStatsY = y
  const rowStatsH = 34
  const heroW = 100
  doc.setFillColor(...pal.panel)
  doc.roundedRect(marginX, rowStatsY, heroW, rowStatsH, 3, 3, 'F')
  doc.setFillColor(...pal.accent)
  doc.roundedRect(marginX, rowStatsY, 3, rowStatsH, 1.5, 1.5, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(30)
  doc.setTextColor(...pal.accent)
  doc.text(String(data.totalPoints), marginX + 12, rowStatsY + 19)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...pal.muted)
  doc.text('RAJIPO EARNED', marginX + 12, rowStatsY + 25.5)
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(8)
  doc.setTextColor(...pal.text)
  const wrappedHighlight = doc.splitTextToSize(highlightLine(data.avgCompletion), heroW - 18)
  doc.text(wrappedHighlight, marginX + 12, rowStatsY + 30.5)

  const secondary: [string, string][] = [
    ['Super days', `${data.perfectDays}/${daysInMonth}`],
    ['Best streak', String(data.bestStreak)],
    ['Avg. complete', `${data.avgCompletion}%`],
    ['ગુણ written', String(data.gunsWritten)],
  ]
  const secX = marginX + heroW + 6
  const secW = pageW - marginX - secX
  const secGap = 2.5
  const secH = (rowStatsH - secGap * (secondary.length - 1)) / secondary.length
  secondary.forEach(([label, val], i) => {
    const sy = rowStatsY + i * (secH + secGap)
    doc.setFillColor(...pal.panel)
    doc.roundedRect(secX, sy, secW, secH, 2, 2, 'F')
    doc.setFillColor(...pal.accent)
    doc.roundedRect(secX, sy, 2, secH, 1, 1, 'F')
    textWithGujarati(doc, label.toUpperCase(), secX + 5, sy + secH / 2 + 1.1, 8.5, pal.muted, gujarati)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11.5)
    doc.setTextColor(...pal.accent)
    doc.text(val, pageW - marginX - 3, sy + secH / 2 + 1.1, { align: 'right' })
  })

  y = rowStatsY + rowStatsH + 10

  // ---- Row: heatmap (left) + bonus Rajipo (right) ----
  const rowGlanceY = y
  const heatmapColW = 72
  const bonusColX = marginX + heatmapColW + 8
  const bonusColW = pageW - marginX - bonusColX

  sectionLabel(doc, 'DAILY COMPLETION', marginX, rowGlanceY)
  const dowLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
  const cellGap = 1.2
  const cell = 8.5
  let hy = rowGlanceY + 8
  dowLabels.forEach((d, i) => {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6)
    doc.setTextColor(...pal.muted)
    doc.text(d, marginX + i * (cell + cellGap) + cell / 2, hy, { align: 'center' })
  })
  hy += 3
  let col = firstWeekday
  let row = 0
  for (let day = 1; day <= daysInMonth; day++) {
    const pct = data.heat[day - 1] ?? 0
    const fill = pct === 0 ? pal.panelAlt : pct < 0.5 ? pal.heat1 : pct < 1 ? pal.heat2 : pal.accent
    const x = marginX + col * (cell + cellGap)
    const yy = hy + row * (cell + cellGap)
    doc.setFillColor(...fill)
    doc.roundedRect(x, yy, cell, cell, 1, 1, 'F')
    col++
    if (col > 6) {
      col = 0
      row++
    }
  }
  const heatmapRows = row + (col > 0 ? 1 : 0)
  const heatmapBottom = hy + heatmapRows * (cell + cellGap)

  sectionLabel(doc, `BONUS RAJIPO  ·  ${data.bonusTotal} pts`, bonusColX, rowGlanceY)
  let by = rowGlanceY + 8
  if (data.bonusRows.length === 0) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(...pal.muted)
    doc.text('No bonus tasks completed this month.', bonusColX, by)
    by += 6
  } else {
    data.bonusRows.forEach((r, i) => {
      if (i % 2 === 0) {
        doc.setFillColor(...pal.panelAlt)
        doc.rect(bonusColX - 2, by - 4, bonusColW + 4, 6.4, 'F')
      }
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(...pal.text)
      const wrapped = doc.splitTextToSize(r.name, bonusColW - 2)
      doc.text(wrapped[0], bonusColX, by)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.5)
      doc.setTextColor(...pal.accent)
      doc.text(`${r.done}× · ${r.points} pts`, bonusColX + bonusColW, by, { align: 'right' })
      by += 6.4
    })
  }

  y = Math.max(heatmapBottom, by) + 10

  // ---- Full width: By Activity ----
  sectionLabel(doc, 'BY ACTIVITY', marginX, y)
  y += 6

  const barX = pageW - marginX - 42
  data.activityRows.forEach((a, i) => {
    if (i % 2 === 0) {
      doc.setFillColor(...pal.panelAlt)
      doc.rect(marginX - 3, y - 4, contentW + 6, 6, 'F')
    }
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.5)
    doc.setTextColor(...pal.text)
    doc.text(a.name, marginX, y)

    const pct = Math.min(1, a.done / daysInMonth)
    doc.setFillColor(...pal.panel)
    doc.roundedRect(barX, y - 2.7, 32, 2.4, 1.2, 1.2, 'F')
    doc.setFillColor(...pal.accent)
    doc.roundedRect(barX, y - 2.7, 32 * pct, 2.4, 1.2, 1.2, 'F')

    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...pal.accent)
    doc.text(`${a.done}/${daysInMonth}`, pageW - marginX, y, { align: 'right' })

    y += 6
  })

  y += 8
  doc.setFillColor(...pal.accent)
  doc.roundedRect(pageW / 2 - 7, y, 14, 0.7, 0.35, 0.35, 'F')
  y += 6
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...pal.muted)
  doc.text('Generated by Aahanik', pageW / 2, y, { align: 'center' })

  doc.save(`Aahanik-Report-${data.month}.pdf`)
}
