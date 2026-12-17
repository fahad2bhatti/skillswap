import { Suspense, useState } from 'react'
import { PageSkeleton } from '@/components/PageSkeleton'
import { Outlet, useOutletContext } from 'react-router-dom'
import { useMeQuery } from '@/api/authApi'
import type { SkillPick, SkillType } from '@/api/types'

type Draft = {
  teach: SkillPick[]
  learn: SkillPick[]
  setTeach: (v: SkillPick[]) => void
  setLearn: (v: SkillPick[]) => void
}

/** Holds both skill lists across steps 2 and 3 so they are saved together in one PUT. */
export function OnboardingLayout() {
  const { data: me } = useMeQuery() // already loaded by RequireAuth
  const from = (type: SkillType) =>
    (me?.skills ?? []).filter((s) => s.type === type).map(({ skillId, level }) => ({ skillId, level }))
  const [teach, setTeach] = useState(() => from('teach'))
  const [learn, setLearn] = useState(() => from('learn'))
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Outlet context={{ teach, learn, setTeach, setLearn } satisfies Draft} />
    </Suspense>
  )
}

export const useSkillDraft = () => useOutletContext<Draft>()
