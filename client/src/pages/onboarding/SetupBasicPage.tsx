import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useMeQuery } from '@/api/authApi'
import { errorMessage } from '@/api/baseApi'
import { useUpdateProfileMutation } from '@/api/profileApi'
import { Field } from '@/components/Field'
import { FormError } from '@/components/FormError'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { OnboardingFrame } from '@/features/onboarding/OnboardingFrame'

// Same limits as the server's profile schema.
export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(80, 'Name is too long'),
  university: z.string().trim().max(120, 'Keep it under 120 characters'),
  city: z.string().trim().max(80, 'Keep it under 80 characters'),
  bio: z.string().trim().max(400, 'Keep it under 400 characters'),
})
export type ProfileValues = z.infer<typeof profileSchema>

export function SetupBasicPage() {
  const { data: me } = useMeQuery()
  const navigate = useNavigate()
  const [update, { isLoading }] = useUpdateProfileMutation()
  const [apiError, setApiError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors } } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: me?.name ?? '', university: me?.university ?? '', city: me?.city ?? '', bio: me?.bio ?? '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setApiError(null)
    try {
      await update(values).unwrap()
      navigate('/onboarding/teach')
    } catch (err) {
      setApiError(errorMessage(err))
    }
  })

  return (
    <OnboardingFrame
      step={1}
      title="Tell us about yourself"
      subtitle="Matches rank higher with people from your university and city."
      footer={
        <Button type="submit" form="setup-basic" size="lg" disabled={isLoading}>
          {isLoading ? 'Saving…' : 'Continue'}
        </Button>
      }
    >
      <form id="setup-basic" onSubmit={onSubmit} noValidate className="flex flex-col gap-4 pb-4">
        <FormError message={apiError} />
        <Field id="name" label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
        <Field id="university" label="University (optional)" placeholder="e.g. FAST NUCES" error={errors.university?.message} {...register('university')} />
        <Field id="city" label="City (optional)" placeholder="e.g. Lahore" autoComplete="address-level2" error={errors.city?.message} {...register('city')} />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="bio">Short bio (optional)</Label>
          <textarea
            id="bio"
            rows={4}
            placeholder="What do you build? What are you learning?"
            aria-invalid={Boolean(errors.bio)}
            aria-describedby={errors.bio ? 'bio-error' : undefined}
            className="w-full rounded-[10px] border border-input bg-card px-3 py-2.5 text-[15px] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive"
            {...register('bio')}
          />
          {errors.bio && (
            <p id="bio-error" className="text-sm text-destructive">
              {errors.bio.message}
            </p>
          )}
        </div>
      </form>
    </OnboardingFrame>
  )
}
