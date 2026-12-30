/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

const nextConfig = {
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  experimental: {
    taint: true,
    // Keep visited pages for 3 minutes so going back to a tab is instant. Server actions that
    // change data call revalidatePath, which clears this.
    staleTimes: { dynamic: 180 },
    // Default is 1MB; a ગુણ's attached photo (lib/dal/uploads.ts caps it at 4MB) is sent to a
    // server action as multipart/form-data, which adds its own overhead on top of the file.
    // Stay under Vercel's own 4.5MB hard cap on a Function's request body (unconfigurable here —
    // raising it needs the platform's large-request-body opt-in), or this setting is moot.
    serverActions: { bodySizeLimit: '4.3mb' },
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

export default nextConfig
