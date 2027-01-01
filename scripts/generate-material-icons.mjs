// One-off/reusable generator: reads raw outline (and, where needed, filled)
// SVGs from @material-symbols/svg-400 and emits components/icons.tsx.
// Run with: node scripts/generate-material-icons.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const svgDir = path.join(root, 'node_modules/@material-symbols/svg-400/outlined')

function pathDataOf(name) {
  const file = readFileSync(path.join(svgDir, `${name}.svg`), 'utf8')
  const m = file.match(/<path d="([^"]+)"/)
  if (!m) throw new Error(`No path found in ${name}.svg`)
  return m[1]
}

// name -> { outline, fill? } — fill is only needed where a `weight="fill"` call site exists.
const ICONS = {
  // Plain re-exports (single outline shape each)
  ArrowDown: 'arrow_downward',
  ArrowRight: 'arrow_right_alt',
  ArrowUp: 'arrow_upward',
  AtSign: 'alternate_email',
  ChevronDown: 'keyboard_arrow_down',
  ChevronLeft: 'chevron_left',
  ChevronRight: 'chevron_right',
  Check: 'check',
  Download: 'download',
  Share: 'ios_share',
  ExternalLink: 'open_in_new',
  Eye: 'visibility',
  EyeOff: 'visibility_off',
  Lock: 'lock',
  Search: 'search',
  Pencil: 'edit',
  Compose: 'edit_square',
  Play: 'play_arrow',
  PlayCircle: 'play_circle',
  Plus: 'add',
  UsersIcon: 'group',
  LogOut: 'logout',
  Trash: 'delete',
  X: 'close',
  // Sections (things)
  AartiIcon: 'flare',
  MansiIcon: 'self_improvement',
  VanchanIcon: 'menu_book',
  PoojaIcon: 'local_florist',
  OtherIcon: 'volunteer_activism',
  // Marks / misc, fixed weight
  BadgeIcon: 'military_tech',
  NoticeIcon: 'campaign',
  ChaturmasIcon: 'auto_stories',
  AuditIcon: 'history',
  QuoteIcon: 'format_quote',
  CakeIcon: 'cake',
  CameraIcon: 'photo_camera',
  GalleryIcon: 'photo_library',
  SparkleIcon: 'stars-fill',
  MenuIcon: 'menu',
  SettingsIcon: 'settings',
}

// Needs both outline + fill, switched at runtime by a `weight="fill"` prop.
const FILLABLE = {
  Crown: 'crown',
  StreakIcon: 'bolt',
  FullDayIcon: 'verified',
  AahanikTab: 'fact_check',
  LeaderboardTab: 'trophy',
  FeedTab: 'groups',
  ShieldCheck: 'verified_user',
  MicIcon: 'mic',
  BellIcon: 'notifications',
  Heart: 'favorite',
}

// Pairs of genuinely different icons (not an icon + its own "-fill" variant) that still
// want to switch on the same `weight="fill"` prop — e.g. a theme toggle showing a sun in
// light mode and a moon in dark mode as one component.
const PAIRED = {
  // outline = light_mode (sun), fill = dark_mode (moon)
  DarkModeIcon: ['light_mode', 'dark_mode'],
}

const simpleEntries = Object.entries(ICONS).map(([name, file]) => [name, { outline: pathDataOf(file) }])
const fillableEntries = Object.entries(FILLABLE).map(([name, file]) => [
  name,
  { outline: pathDataOf(file), fill: pathDataOf(`${file}-fill`) },
])
const pairedEntries = Object.entries(PAIRED).map(([name, [outlineFile, fillFile]]) => [
  name,
  { outline: pathDataOf(outlineFile), fill: pathDataOf(fillFile) },
])
const all = Object.fromEntries([...simpleEntries, ...fillableEntries, ...pairedEntries])

function esc(s) {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

const lines = []
lines.push(`/**`)
lines.push(` * Every icon in the app, by meaning. Material Symbols (outlined), as static SVG`)
lines.push(` * path data baked in at build time — no font/ligature, no runtime dependency.`)
lines.push(` * Regenerate with \`node scripts/generate-material-icons.mjs\` after editing the`)
lines.push(` * ICONS/FILLABLE/PAIRED maps there. A filled ('weight="fill"') variant only exists for`)
lines.push(` * icons that actually need to switch at runtime (tabs, crown, streak, full day).`)
lines.push(` */`)
lines.push(`import type { SVGProps } from 'react'`)
lines.push(``)
lines.push(`type Weight = 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone'`)
lines.push(`export type IconProps = SVGProps<SVGSVGElement> & { weight?: Weight }`)
lines.push(``)
lines.push(`function makeIcon(outline: string, fill?: string) {`)
lines.push(`  const Icon = ({ weight, ...rest }: IconProps) => (`)
lines.push(`    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" fill="currentColor" width="1em" height="1em" {...rest}>`)
lines.push(`      <path d={weight === 'fill' && fill ? fill : outline} />`)
lines.push(`    </svg>`)
lines.push(`  )`)
lines.push(`  return Icon`)
lines.push(`}`)
lines.push(``)

for (const [name, { outline, fill }] of Object.entries(all)) {
  if (fill) {
    lines.push(`export const ${name} = makeIcon("${esc(outline)}", "${esc(fill)}")`)
  } else {
    lines.push(`export const ${name} = makeIcon("${esc(outline)}")`)
  }
}

// Hand-drawn, not from Material Symbols — this generator only emits makeIcon() calls above,
// so anything outside that pattern has to be re-appended here or a regeneration silently
// deletes it (already happened once).
lines.push(``)
lines.push(`/** Not from Material Symbols like the rest of this file (a 24-unit box, not the 960 one) —`)
lines.push(` * simple enough to hand-draw, and a comment bubble isn't in the generated set yet. */`)
lines.push(`export function CommentIcon({ className }: { className?: string }) {`)
lines.push(`  return (`)
lines.push(`    <svg viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`)
lines.push(`      <path d="M4 5h16v11H9l-5 4V5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />`)
lines.push(`    </svg>`)
lines.push(`  )`)
lines.push(`}`)

writeFileSync(path.join(root, 'components/icons.tsx'), lines.join('\n') + '\n')
console.log(`Wrote components/icons.tsx with ${Object.keys(all).length} icons.`)
