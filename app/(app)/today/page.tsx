import { redirect } from 'next/navigation'

// The tracker is now the home screen; keep old links working.
export default function TodayRedirect() {
  redirect('/')
}
