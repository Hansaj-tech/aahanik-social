import { ImageResponse } from 'next/og'
import { NextRequest } from 'next/server'
import { getApprovedGunForShare } from '@/lib/dal/guns'
import { joinNames } from '@/lib/utils'

const WIDTH = 1080
const HEIGHT = 1080

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const gun = await getApprovedGunForShare(id)
  if (!gun) return new Response('Not found', { status: 404 })

  return new ImageResponse(
    (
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ fontSize: 36, color: '#c85000', fontWeight: 700 }}>Aahanik</div>
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: '#ffffff',
            borderRadius: 32,
            padding: 56,
            boxShadow: '0 20px 60px rgba(0,0,0,0.08)',
          }}
        >
          <div style={{ fontSize: 44, lineHeight: 1.45, color: '#1c1c1e', display: 'flex' }}>{gun.body}</div>
          <div style={{ marginTop: 40, fontSize: 30, color: '#6b6b70', display: 'flex' }}>
            A ગુણ about <span style={{ color: '#1c1c1e', fontWeight: 600, marginLeft: 10, marginRight: 10 }}>{joinNames(gun.subjects.map((s) => s.displayName))}</span>, noticed by{' '}
            <span style={{ color: '#1c1c1e', fontWeight: 600, marginLeft: 10 }}>{gun.author.displayName}</span>
          </div>
        </div>
        <div style={{ fontSize: 26, color: '#9a9a9e', display: 'flex' }}>aahanik app</div>
      </div>
    ),
    { width: WIDTH, height: HEIGHT },
  )
}
