import { useNavigate } from 'react-router-dom'
import { useMeQuery } from '@/api/authApi'
import { SkillPicker } from '@/components/SkillPicker'
import { Button } from '@/components/ui/button'
import { GithubImport } from '@/features/onboarding/GithubImport'
import { OnboardingFrame } from '@/features/onboarding/OnboardingFrame'
import { useSkillDraft } from '@/features/onboarding/OnboardingLayout'

export function SetupTeachPage() {
  const { data: me } = useMeQuery()
  const { teach, learn, setTeach } = useSkillDraft()
  const navigate = useNavigate()
  const blocked = new Set(learn.map((l) => l.skillId))

  return (
    <OnboardingFrame
      step={2}
      back="/onboarding/basic"
      title="Skills I can teach"
      subtitle="Skills you can help another person learn."
      footer={
        <>
          {teach.length === 0 && <p className="text-sm text-muted-foreground">Pick at least one skill to continue.</p>}
          <Button size="lg" disabled={teach.length === 0} onClick={() => navigate('/onboarding/learn')}>
            Continue
          </Button>
        </>
      }
    >
      <GithubImport initialUsername={me?.githubUsername ?? ''} teach={teach} onChange={setTeach} blocked={blocked} />
      <div className="pb-4">
        <SkillPicker
          tone="teach"
          value={teach}
          onChange={setTeach}
          blocked={blocked}
          blockedNote="Crossed-out skills are in your “Want to learn” list."
          levelLabel="Your level"
          defaultLevel="intermediate"
        />
      </div>
    </OnboardingFrame>
  )
}
