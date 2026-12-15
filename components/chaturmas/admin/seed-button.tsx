'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/base/buttons/button'
import { seedChaturmasAction } from '@/app/actions/chaturmas'

export function SeedButton() {
  const router = useRouter()
  const [seeding, setSeeding] = useState(false)

  const handleSeed = async () => {
    setSeeding(true)
    const res = await seedChaturmasAction()
    setSeeding(false)
    if (res.ok) {
      toast.success('Sample data loaded')
      router.refresh()
    } else toast.error(res.error)
  }

  return (
    <Button onPress={handleSeed} isDisabled={seeding} color="secondary" className="self-start">
      {seeding ? 'Loading sample data...' : 'Load Sample Data'}</Button>
  )
}
