import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'
import { requireUser } from '@/lib/dal/session'
import { getMedalStats } from '@/lib/dal/medals'
import { isEarned, MEDALS } from '@/lib/medals'
import { getYearInAahanik } from '@/lib/dal/year-in-aahanik'
import { politeName } from '@/lib/format'
import { displayStreak, localDateFor } from '@/lib/policy'

const WIDTH = 1080
const HEIGHT = 1080

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: '#f2f2f7',
        padding: 64,
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ fontSize: 36, color: '#c55300', fontWeight: 700, display: 'flex' }}>Aahanik</div>
      {children}
      <div style={{ fontSize: 26, color: '#6c6c70', display: 'flex' }}>aahanik app</div>
    </div>
  )
}

export async function GET(req: NextRequest) {
  const me = await requireUser().catch(() => null)
  if (!me) return new Response('Unauthorized', { status: 401 })

  const asked = req.nextUrl.searchParams.get('variant')
  const variant = asked === 'medal' || asked === 'year' ? asked : 'week'
  // The stored streak field is only recomputed when the person ticks a task again — it
  // goes stale the moment a streak actually breaks, same gap displayStreak() guards against
  // everywhere else (leaderboard, profile, gun cards). Apply it here too, or a share card
  // generated after going inactive shows a streak number that's no longer true.
  const streak = displayStreak(me.streak, me.lastSubmittedDate)

  if (variant === 'week') {
    return new ImageResponse(
      (
        <Frame>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <div style={{ fontSize: 30, color: '#6c6c70', display: 'flex' }}>{politeName(me)}’s streak</div>
            <div style={{ fontSize: 220, fontWeight: 700, color: '#c55300', display: 'flex' }}>{streak}</div>
            <div style={{ fontSize: 40, color: '#1c1c1e', display: 'flex' }}>day{streak === 1 ? '' : 's'} in a row</div>
            <div style={{ marginTop: 32, fontSize: 32, color: '#6c6c70', display: 'flex' }}>
              {me.rajipo.toLocaleString('en-IN')} Rajipo total
            </div>
          </div>
        </Frame>
      ),
      { width: WIDTH, height: HEIGHT },
    )
  }

  if (variant === 'year') {
    const year = Number(req.nextUrl.searchParams.get('year'))
    if (!me.birthMonthDay || !(year >= 2020 && year <= Number(localDateFor(me.timezone).slice(0, 4)))) return new Response('Not found', { status: 404 })
    const data = await getYearInAahanik({ ...me, birthMonthDay: me.birthMonthDay }, year)
    const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    // No ગુણ here: the picture's built-in font has no Gujarati.
    const tiles = [
      { n: data.tasksCompleted, l: 'Aahanik done' },
      { n: data.bestStreak, l: 'Longest streak' },
      { n: data.perfectDays, l: data.perfectDays === 1 ? 'Super day' : 'Super days' },
      { n: data.rajipoEarned, l: 'Rajipo earned' },
      { n: data.gunsWritten, l: 'Posts written' },
      { n: data.gunsReceived, l: 'Posts about me' },
    ].filter((t) => t.n > 0)
    return new ImageResponse(
      (
        <Frame>
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
            <div style={{ fontSize: 60, fontWeight: 700, color: '#1c1c1e', display: 'flex' }}>{politeName(me)}’s year in Aahanik</div>
            <div style={{ marginTop: 12, fontSize: 32, color: '#6c6c70', display: 'flex' }}>
              {day(data.from)} to {day(data.to)}
            </div>
            <div style={{ marginTop: 48, display: 'flex', flexWrap: 'wrap', gap: 24 }}>
              {tiles.map((t) => (
                <div key={t.l} style={{ display: 'flex', flexDirection: 'column', width: 464, backgroundColor: '#ffffff', borderRadius: 32, padding: 32 }}>
                  <div style={{ fontSize: 72, fontWeight: 700, color: '#c55300', display: 'flex' }}>{t.n.toLocaleString('en-IN')}</div>
                  <div style={{ marginTop: 4, fontSize: 30, color: '#6c6c70', display: 'flex' }}>{t.l}</div>
                </div>
              ))}
            </div>
          </div>
        </Frame>
      ),
      { width: WIDTH, height: HEIGHT },
    )
  }

  const medal = MEDALS.find((m) => m.id === req.nextUrl.searchParams.get('id'))
  if (!medal || !isEarned(medal, await getMedalStats(me))) return new Response('Not found', { status: 404 })
  const picture = await readFile(join(process.cwd(), 'public/medals', `${medal.id}-share.png`), 'base64')

  return new ImageResponse(
    (
      <Frame>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/png;base64,${picture}`} width={520} height={520} alt="" />
          <div style={{ marginTop: 24, fontSize: 64, fontWeight: 700, color: '#1c1c1e', display: 'flex' }}>{medal.name}</div>
          {/* The picture's built-in font has no Gujarati, and would draw ગુણ as boxes. */}
          {!/[\u0a80-\u0aff]/.test(medal.how) && <div style={{ marginTop: 8, fontSize: 34, color: '#6c6c70', display: 'flex' }}>{medal.how}</div>}
          <div style={{ marginTop: 24, fontSize: 34, color: '#1c1c1e', display: 'flex' }}>{politeName(me)}</div>
        </div>
      </Frame>
    ),
    { width: WIDTH, height: HEIGHT },
  )
}
