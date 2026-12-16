/**
 * Every icon in the app, by meaning. Phosphor; two-tone for things, regular or bold for actions.
 * From the /ssr entry so server components can use them too. To hand one to a client component
 * from a server component, pass an element (<ShieldCheck data-icon />), not the function.
 */
import type { IconProps } from '@phosphor-icons/react'
import {
  ArrowSquareOutIcon,
  BookBookmarkIcon,
  BookOpenTextIcon,
  ClockCounterClockwiseIcon,
  FlowerLotusIcon,
  HandHeartIcon,
  HandsClappingIcon,
  HandsPrayingIcon,
  LightningIcon,
  ListChecksIcon,
  MedalIcon,
  MegaphoneIcon,
  SealCheckIcon,
  TrophyIcon,
  UserCircleIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react/dist/ssr'

export {
  ArrowDownIcon as ArrowDown,
  ArrowUpIcon as ArrowUp,
  AtIcon as AtSign,
  CaretDownIcon as ChevronDown,
  CaretLeftIcon as ChevronLeft,
  CaretRightIcon as ChevronRight,
  CheckIcon as Check,
  CrownIcon as Crown,
  DownloadSimpleIcon as Download,
  ExportIcon as Share,
  EyeIcon as Eye,
  EyeSlashIcon as EyeOff,
  HeartIcon as Heart,
  LockSimpleIcon as Lock,
  MagnifyingGlassIcon as Search,
  PencilSimpleIcon as Pencil,
  PencilSimpleLineIcon as PenLine,
  PlayIcon as Play,
  PlusIcon as Plus,
  ShieldCheckIcon as ShieldCheck,
  SignOutIcon as LogOut,
  TrashIcon as Trash,
  XIcon as X,
} from '@phosphor-icons/react/dist/ssr'
export { ArrowSquareOutIcon as ExternalLink }

type P = Omit<IconProps, 'weight'> & { weight?: IconProps['weight'] }

// Sections
export const AartiIcon = (p: P) => <HandsClappingIcon weight="duotone" {...p} />
export const MansiIcon = (p: P) => <HandsPrayingIcon weight="duotone" {...p} />
export const VanchanIcon = (p: P) => <BookOpenTextIcon weight="duotone" {...p} />
export const PoojaIcon = (p: P) => <FlowerLotusIcon weight="duotone" {...p} />
export const OtherIcon = (p: P) => <HandHeartIcon weight="duotone" {...p} />
// Tabs
export const AahanikTab = (p: P) => <ListChecksIcon {...p} />
export const LeaderboardTab = (p: P) => <TrophyIcon {...p} />
export const FeedTab = (p: P) => <UsersThreeIcon {...p} />
export const ProfileTab = (p: P) => <UserCircleIcon {...p} />
// Marks
/** Days in a row with something logged. */
export const StreakIcon = (p: P) => <LightningIcon aria-hidden weight="fill" {...p} />
/** A day on which every main task was done. */
export const FullDayIcon = (p: P) => <SealCheckIcon aria-hidden weight="fill" {...p} />
export const BadgeIcon = (p: P) => <MedalIcon weight="duotone" {...p} />
export const NoticeIcon = (p: P) => <MegaphoneIcon weight="duotone" {...p} />
export const ChaturmasIcon = (p: P) => <BookBookmarkIcon weight="duotone" {...p} />
export const AuditIcon = (p: P) => <ClockCounterClockwiseIcon weight="duotone" {...p} />
