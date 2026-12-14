'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { updateProfileAction } from '@/app/actions/profile'
import { KSHETRAS, type Kshetra } from '@/lib/constants'

interface Props {
  initial: { username: string; displayName: string; bio: string | null; kshetra: string }
}

export function ProfileForm({ initial }: Props) {
  const router = useRouter()
  const [username, setUsername] = useState(initial.username)
  const [displayName, setDisplayName] = useState(initial.displayName)
  const [bio, setBio] = useState(initial.bio ?? '')
  const [kshetra, setKshetra] = useState(initial.kshetra)
  const [saving, startSave] = useTransition()

  const save = () =>
    startSave(async () => {
      const res = await updateProfileAction({ username, displayName, bio, kshetra: kshetra as Kshetra })
      if (res.ok) {
        toast.success('Changes saved')
        router.push(`/u/${res.data.username}`)
      } else toast.error(res.error)
    })

  return (
    <form
      className="flex max-w-md flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
        <div className="flex flex-col gap-2">
          <Label htmlFor="username">Username</Label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">@</span>
            <Input id="username" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} maxLength={20} className="h-11 pl-7" />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={60} className="h-11" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="bio">Bio</Label>
          <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} rows={3} placeholder="A line about you" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="kshetra">Kshetra</Label>
          <Select value={kshetra} onValueChange={setKshetra}>
            <SelectTrigger id="kshetra" className="h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KSHETRAS.map((k) => (
                <SelectItem key={k} value={k}>
                  {k}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" disabled={saving} className="h-11 self-start rounded-full px-6">
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
    </form>
  )
}
