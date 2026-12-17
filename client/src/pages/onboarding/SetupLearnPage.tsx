import { Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { errorMessage } from '@/api/baseApi'
import { useUpdateSkillsMutation } from '@/api/profileApi'
import { SkillPicker } from '@/components/SkillPicker'
import { Button } from '@/components/ui/button'
import { OnboardingFrame } from '@/features/onboarding/OnboardingFrame'
import { useSkillDraft } from '@/features/onboarding/OnboardingLayout'

export function SetupLearnPage() {
  const { teach, learn, setLearn } = useSkillDraft()
  const navigate = useNavigate()
  const [save, { isLoading }] = useUpdateSkillsMutation()

  if (teach.length === 0) return <Navigate to="/onboarding/teach" replace />

  const finish = async () => {
    try {
      await save({ teach, learn }).unwrap()
      toast.success('Profile ready. Here are people to swap with.')
      navigate('/discover', { replace: true })
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <OnboardingFrame
      step={3}
      back="/onboarding/teach"
      title="Skills I want to learn"
      subtitle="Skills you want a partner to teach you."
      footer={
        <>
          {learn.length === 0 && <p className="text-sm text-muted-foreground">Pick at least one skill to finish.</p>}
          <Button size="lg" disabled={learn.length === 0 || isLoading} onClick={finish}>
            {isLoading ? 'Saving…' : 'Finish and find matches'}
          </Button>
        </>
      }
    >
      <div className="pb-4">
        <SkillPicker
          tone="learn"
          value={learn}
          onChange={setLearn}
          blocked={new Set(teach.map((t) => t.skillId))}
          blockedNote="Crossed-out skills are ones you teach."
          levelLabel="Current level"
          defaultLevel="beginner"
        />
      </div>
    </OnboardingFrame>
  )
}
