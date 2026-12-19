import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { useRegisterMutation } from '@/api/authApi'
import { errorMessage } from '@/api/baseApi'
import { AuthLayout } from '@/components/AuthLayout'
import { Field } from '@/components/Field'
import { FormError } from '@/components/FormError'
import { Button } from '@/components/ui/button'
import { TryDemoLink } from '@/features/auth/TryDemoLink'
import { useSignIn } from '@/features/auth/useAuth'

// Mirrors the server's register schema so errors show before the request.
const schema = z
  .object({
    name: z.string().trim().min(2, 'Name is too short').max(80, 'Name is too long'),
    email: z.string().trim().email('Enter a valid email'),
    password: z.string().min(8, 'Use at least 8 characters').max(100, 'Use at most 100 characters'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })
type Values = z.infer<typeof schema>

export function SignupPage() {
  const [registerUser, { isLoading }] = useRegisterMutation()
  const signIn = useSignIn()
  const [apiError, setApiError] = useState<string | null>(null)
  const { register, handleSubmit, watch, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) })
  // Instant ticks: each field checks itself as you type, before any submit.
  const v = watch()
  const fields = schema.shape
  const ok = {
    name: fields.name.safeParse(v.name ?? '').success,
    email: fields.email.safeParse(v.email ?? '').success,
    password: fields.password.safeParse(v.password ?? '').success,
    confirm: Boolean(v.confirm) && v.confirm === v.password && fields.password.safeParse(v.password ?? '').success,
  }

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    setApiError(null)
    try {
      signIn(await registerUser({ name, email, password }).unwrap())
    } catch (err) {
      setApiError(errorMessage(err))
    }
  })

  return (
    <AuthLayout>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">Create account</h1>
        <p className="text-muted-foreground">Free. Takes a minute.</p>
      </div>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormError message={apiError} />
        <Field id="name" label="Display name" autoComplete="name" error={errors.name?.message} valid={ok.name} {...register('name')} />
        <Field id="email" label="Email" type="email" autoComplete="email" error={errors.email?.message} valid={ok.email} {...register('email')} />
        <Field id="password" label="Password" type="password" autoComplete="new-password" error={errors.password?.message} valid={ok.password} {...register('password')} />
        <Field id="confirm" label="Confirm password" type="password" autoComplete="new-password" error={errors.confirm?.message} valid={ok.confirm} {...register('confirm')} />
        <Button type="submit" size="lg" disabled={isLoading}>
          {isLoading ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already a member?{' '}
        <Link to="/login" className="font-semibold text-teach underline-offset-4 hover:underline focus-visible:underline">
          Log in
        </Link>
      </p>
      <TryDemoLink />
    </AuthLayout>
  )
}
