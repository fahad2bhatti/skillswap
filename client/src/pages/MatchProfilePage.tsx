import { HeartButton } from '@/components/HeartButton'
import { Link, useParams } from 'react-router-dom'
import { useMeQuery } from '@/api/authApi'
import { useUserQuery } from '@/api/profileApi'
import { useMatchesQuery } from '@/api/swapsApi'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { PageSkeleton } from '@/components/PageSkeleton'
import { buttonVariants } from '@/components/ui/button'
import { ProfileExtras } from '@/features/profile/ProfileExtras'
import { ProfileHeader } from '@/features/profile/ProfileHeader'
import { LearningJourney } from '@/features/profile/LearningJourney'
import { SkillLists } from '@/features/profile/SkillLists'
import { firstName } from '@/lib/format'

export function MatchProfilePage() {
  const { id = '' } = useParams()
  const { data: me } = useMeQuery()
  const { data: user, isLoading, isError, error, refetch } = useUserQuery(id)
  const { data: matches } = useMatchesQuery()
  const match = matches?.find((m) => m.user.id === id)

  if (isLoading) return <PageSkeleton />
  if (isError || !user) return <ErrorState error={error} onRetry={refetch} />

  const isMe = me?.id === user.id
  // Skills of theirs that I want to learn, highlighted on their "Teaches" list.
  const wanted = new Set((me?.skills ?? []).filter((s) => s.type === 'learn').map((s) => s.skillId))

  return (
    <div className="flex flex-col gap-4 pb-20 lg:pb-0">
      <PageHeader title="Profile" back="/discover" action={!isMe ? <HeartButton personId={user.id} name={user.name} className="border border-border bg-card" /> : undefined} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-4">
          <ProfileHeader user={user} />
          <section aria-label="Skills" className="rounded-xl border border-border bg-card p-4">
            <SkillLists skills={user.skills} highlight={wanted} />
            {match && (
              <ul className="mt-4 flex flex-col gap-1 border-t border-border pt-3 text-sm text-muted-foreground">
                <li className="font-semibold text-foreground">Why you matched ({match.score}%)</li>
                {match.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <div className="flex flex-col gap-4">
          <LearningJourney items={user.learning ?? []} />
          <ProfileExtras user={user} />
        </div>
      </div>

      {!isMe && (
        <div className="fixed inset-x-0 bottom-[68px] z-30 border-t border-border bg-background/95 p-3 backdrop-blur-sm lg:static lg:border-0 lg:bg-transparent lg:p-0">
          <div className="mx-auto max-w-[960px]">
            {match?.existingSwapId ? (
              <Link to={`/swaps/${match.existingSwapId}`} className={buttonVariants({ variant: 'outline', size: 'lg', className: 'lg:w-auto' })}>
                View your swap with {firstName(user.name)}
              </Link>
            ) : (
              <Link to={`/request/${user.id}`} className={buttonVariants({ size: 'lg', className: 'lg:w-auto' })}>
                Send swap request
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
