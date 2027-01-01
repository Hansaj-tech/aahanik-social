import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'
import { requireUser, toActor } from '@/lib/dal/session'
import { getConfig } from '@/lib/dal/config'
import { displayStreak, tierIndex } from '@/lib/policy'
import { BADGE_TIERS } from '@/lib/constants'
import { getYearInAahanik } from '@/lib/dal/year-in-aahanik'
import { withBhai } from '@/lib/format'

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
        backgroundColor: '#f8f5f0',
        padding: 64,
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ fontSize: 36, color: '#c85000', fontWeight: 700, display: 'flex' }}>Aahanik</div>
      {children}
      <div style={{ fontSize: 26, color: '#9a9a9e', display: 'flex' }}>aahanik app</div>
    </div>
  )
}

export async function GET(req: NextRequest) {
  const me = await requireUser().catch(() => null)
  if (!me) return new Response('Unauthorized', { status: 401 })

  const variantParam = req.nextUrl.searchParams.get('variant')
  const variant = variantParam === 'badge' ? 'badge' : variantParam === 'wrapped' ? 'wrapped' : 'week'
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
            <div style={{ fontSize: 30, color: '#6b6b70', display: 'flex' }}>{withBhai(me.displayName)}’s streak</div>
            <div style={{ fontSize: 220, fontWeight: 700, color: '#c85000', display: 'flex' }}>{streak}</div>
            <div style={{ fontSize: 40, color: '#1c1c1e', display: 'flex' }}>day{streak === 1 ? '' : 's'} in a row</div>
            <div style={{ marginTop: 32, fontSize: 32, color: '#6b6b70', display: 'flex' }}>
              {me.rajipo.toLocaleString('en-IN')} Rajipo total
            </div>
          </div>
        </Frame>
      ),
      { width: WIDTH, height: HEIGHT },
    )
  }

  const config = await getConfig()
  const stages = config.achievementStages ?? []

  if (variant === 'wrapped') {
    const yearParam = Number(req.nextUrl.searchParams.get('year'))
    const year = Number.isInteger(yearParam) && yearParam >= 2020 ? yearParam : new Date().getUTCFullYear()
    const data = await getYearInAahanik(toActor(me), me, stages, year)
    const tiles = [
      { n: data.tasksCompleted, l: 'Tasks done' },
      { n: data.bestStreak, l: 'Best streak' },
      { n: data.gunsWritten, l: 'ગુણ written' },
      { n: data.gunsReceived, l: 'ગુણ received' },
      { n: data.perfectDays, l: '100% days' },
      { n: data.rajipoEarned, l: 'Rajipo earned' },
    ]
    return new ImageResponse(
      (
        <Frame>
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 28 }}>
            <div style={{ fontSize: 44, fontWeight: 700, color: '#1c1c1e', display: 'flex' }}>{withBhai(me.displayName)}’s {year}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20 }}>
              {tiles.map((t) => (
                <div key={t.l} style={{ display: 'flex', flexDirection: 'column', width: 440, backgroundColor: '#fdebc8', borderRadius: 24, padding: 24 }}>
                  <div style={{ fontSize: 56, fontWeight: 800, color: '#c85000', display: 'flex' }}>{t.n.toLocaleString('en-IN')}</div>
                  <div style={{ fontSize: 26, color: '#6b6b70', marginTop: 6, display: 'flex' }}>{t.l}</div>
                </div>
              ))}
            </div>
          </div>
        </Frame>
      ),
      { width: WIDTH, height: HEIGHT },
    )
  }

  const requested = Number(req.nextUrl.searchParams.get('tier'))
  const computed = tierIndex(me.rajipo, stages)
  const idx = Math.min(Number.isInteger(requested) && requested >= 0 ? requested : computed, BADGE_TIERS.length - 1)
  const tier = BADGE_TIERS[Math.max(idx, 0)]

  return new ImageResponse(
    (
      <Frame>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
          <div style={{ fontSize: 180, display: 'flex' }}>{tier.emoji}</div>
          <div style={{ fontSize: 56, fontWeight: 700, color: tier.color, display: 'flex' }}>{tier.name} Badge</div>
          <div style={{ marginTop: 16, fontSize: 34, color: '#1c1c1e', display: 'flex' }}>{withBhai(me.displayName)} unlocked it!</div>
          <div style={{ marginTop: 8, fontSize: 28, color: '#6b6b70', display: 'flex' }}>{me.rajipo.toLocaleString('en-IN')} Rajipo</div>
        </div>
      </Frame>
    ),
    { width: WIDTH, height: HEIGHT },
  )
}
