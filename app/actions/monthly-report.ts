'use server'

import { z } from 'zod'
import { requireUser, toActor } from '@/lib/dal/session'
import { getMonthlyReportData, type MonthlyReportData } from '@/lib/dal/monthly-report'
import { run, type Result } from '@/lib/dal/result'

const monthKey = z.string().regex(/^\d{4}-\d{2}$/)

export async function getMonthlyReportAction(month: string): Promise<Result<MonthlyReportData>> {
  return run(async () => {
    const me = await requireUser()
    return getMonthlyReportData(toActor(me), monthKey.parse(month))
  })
}
