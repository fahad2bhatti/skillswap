import { BadgeCheck, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useMeQuery } from '@/api/authApi'
import { errorMessage } from '@/api/baseApi'
import { useUpdateSkillsMutation } from '@/api/profileApi'
import type { SkillType } from '@/api/types'
import { PageHeader } from '@/components/PageHeader'
import { SkillPicker } from '@/components/SkillPicker'
import { Button } from '@/components/ui/button'
import { GithubImport } from '@/features/onboarding/GithubImport'

/** Edit both skill lists with the onboarding picker; saved together in one PUT. */
export function MySkillsPage() {
  const { data: me } = useMeQuery() // loaded by RequireAuth
  const navigate = useNavigate()
  const [save, { isLoading }] = useUpdateSkillsMutation()
  const from = (type: SkillType) => (me?.skills ?? []).filter((s) => s.type === type).map(({ skillId, level }) => ({ skillId, level }))
  const [teach, setTeach] = useState(() => from('teach'))
  const [learn, setLearn] = useState(() => from('learn'))

  const onSave = async () => {
    try {
      await save({ teach, learn }).unwrap()
      toast.success('Skills saved. Your matches are updated.')
      navigate('/profile')
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <div className="flex flex-col gap-4 pb-20 lg:pb-0">
      <PageHeader title="My skills" subtitle="Changes update your matches straight away." back="/profile" />
      <GithubImport initialUsername={me?.githubUsername ?? ''} teach={teach} onChange={setTeach} blocked={new Set(learn.map((l) => l.skillId))} />
      <Link
        to="/skill-check"
        className="spot spot-lift flex items-center gap-3 rounded-xl border border-border bg-[radial-gradient(120%_140%_at_0%_0%,#EEE9FB_0%,#FFFFFF_65%)] p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <BadgeCheck className="size-8 flex-none text-[#7046D8]" aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-bold">AI Skill Check</span>
          <span className="text-sm text-muted-foreground">Pass a 5-question AI quiz to get a Verified badge on the skills you teach.</span>
        </span>
        <ChevronRight className="size-5 flex-none text-muted-foreground" aria-hidden />
      </Link>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <section aria-labelledby="teach-title" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
          <h2 id="teach-title" className="text-base font-bold text-teach">
            I can teach
          </h2>
          <SkillPicker
            tone="teach"
            value={teach}
            onChange={setTeach}
            blocked={new Set(learn.map((l) => l.skillId))}
            blockedNote="Crossed-out skills are in your “Want to learn” list."
            levelLabel="Your level"
            defaultLevel="intermediate"
          />
        </section>
        <section aria-labelledby="learn-title" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
          <h2 id="learn-title" className="text-base font-bold text-learn">
            I want to learn
          </h2>
          <SkillPicker
            tone="learn"
            value={learn}
            onChange={setLearn}
            blocked={new Set(teach.map((t) => t.skillId))}
            blockedNote="Crossed-out skills are in your “Can teach” list."
            levelLabel="Your level now"
            defaultLevel="beginner"
          />
        </section>
      </div>
      <div className="fixed inset-x-0 bottom-[68px] z-30 border-t border-border bg-background/95 p-3 backdrop-blur-sm lg:static lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mx-auto flex max-w-[960px] flex-col gap-1">
          {teach.length === 0 && <p className="text-sm text-muted-foreground">Keep at least one skill you can teach.</p>}
          <Button size="lg" className="lg:w-auto lg:self-start" onClick={onSave} disabled={isLoading || teach.length === 0}>
            {isLoading ? 'Saving…' : 'Save skills'}
          </Button>
        </div>
      </div>
    </div>
  )
}
