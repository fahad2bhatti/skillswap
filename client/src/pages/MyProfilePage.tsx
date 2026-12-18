import { Pencil, Settings } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMeQuery } from '@/api/authApi'
import { useUserQuery } from '@/api/profileApi'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { PageSkeleton } from '@/components/PageSkeleton'
import { buttonVariants } from '@/components/ui/button'
import { ProfileExtras } from '@/features/profile/ProfileExtras'
import { ProfileHeader } from '@/features/profile/ProfileHeader'
import { LearningJourney } from '@/features/profile/LearningJourney'
import { SkillLists } from '@/features/profile/SkillLists'

/** How other people see me, with links to edit skills and settings. */
export function MyProfilePage() {
  const { data: me } = useMeQuery() // loaded by RequireAuth
  const { data: user, isLoading, isError, error, refetch } = useUserQuery(me?.id ?? '', { skip: !me })

  if (isLoading || !me) return <PageSkeleton />
  if (isError || !user) return <ErrorState error={error} onRetry={refetch} />

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Profile"
        subtitle="This is how other people see you."
        action={
          <Link to="/settings" aria-label="Settings" className={buttonVariants({ variant: 'outline', size: 'icon' })}>
            <Settings className="size-5" aria-hidden />
          </Link>
        }
      />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-4">
          <ProfileHeader user={user} />
          <section aria-labelledby="skills-title" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 id="skills-title" className="text-base font-bold">
                Skills
              </h2>
              <Link to="/profile/skills" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                <Pencil className="size-4" aria-hidden />
                Edit skills
              </Link>
            </div>
            <SkillLists skills={user.skills} />
          </section>
        </div>
        <div className="flex flex-col gap-4">
          <LearningJourney items={user.learning ?? []} mine />
          <ProfileExtras user={user} />
        </div>
      </div>
    </div>
  )
}
