import { zodResolver } from '@hookform/resolvers/zod'
import { Info, LogOut, Pencil } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useMeQuery } from '@/api/authApi'
import { errorMessage } from '@/api/baseApi'
import { useUpdateProfileMutation } from '@/api/profileApi'
import { Field } from '@/components/Field'
import { FormError } from '@/components/FormError'
import { PageHeader } from '@/components/PageHeader'
import { Button, buttonVariants } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useLogout } from '@/features/auth/useAuth'
import { profileSchema, type ProfileValues } from '@/pages/onboarding/SetupBasicPage'

export function SettingsPage() {
  const { data: me } = useMeQuery() // loaded by RequireAuth
  const logout = useLogout()
  const [update, { isLoading }] = useUpdateProfileMutation()
  const [apiError, setApiError] = useState<string | null>(null)
  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: me?.name ?? '', university: me?.university ?? '', city: me?.city ?? '', bio: me?.bio ?? '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setApiError(null)
    try {
      await update(values).unwrap()
      reset(values)
      toast.success('Profile saved.')
    } catch (err) {
      setApiError(errorMessage(err))
    }
  })

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Settings" back="/profile" />

      {me?.isDemo && (
        <section className="flex flex-col gap-3 rounded-xl border border-border bg-warn-bg p-4" aria-labelledby="demo-title">
          <div className="flex items-start gap-2 text-warn">
            <Info className="mt-0.5 size-5 flex-none" aria-hidden />
            <div>
              <h2 id="demo-title" className="font-bold">
                You're using a demo account
              </h2>
              <p className="text-sm">It is deleted after 24 hours and only works with demo partners.</p>
            </div>
          </div>
          <Button onClick={() => logout('/signup')}>Create your own account</Button>
        </section>
      )}

      <form onSubmit={onSubmit} noValidate aria-labelledby="profile-title" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
        <h2 id="profile-title" className="text-base font-bold">
          Profile
        </h2>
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
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button type="submit" disabled={isLoading || !isDirty}>
            {isLoading ? 'Saving…' : 'Save profile'}
          </Button>
          <Link to="/profile/skills" className={buttonVariants({ variant: 'outline' })}>
            <Pencil className="size-4" aria-hidden />
            Edit skills
          </Link>
        </div>
      </form>

      {me?.email && <p className="text-sm text-muted-foreground">Signed in as {me.email}</p>}
      <Button variant="destructive" size="lg" onClick={() => logout()}>
        <LogOut className="size-5" aria-hidden />
        Log out
      </Button>
    </div>
  )
}
