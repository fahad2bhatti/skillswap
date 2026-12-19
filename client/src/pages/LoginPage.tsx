import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { useLoginMutation } from '@/api/authApi'
import { errorMessage } from '@/api/baseApi'
import { AuthLayout } from '@/components/AuthLayout'
import { Field } from '@/components/Field'
import { FormError } from '@/components/FormError'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TryDemoLink } from '@/features/auth/TryDemoLink'
import { useSignIn } from '@/features/auth/useAuth'

const schema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
})
type Values = z.infer<typeof schema>

export function LoginPage() {
  const [login, { isLoading }] = useLoginMutation()
  const signIn = useSignIn()
  const [apiError, setApiError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const { register, handleSubmit, watch, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) })
  const emailOk = schema.shape.email.safeParse(watch('email') ?? '').success

  const onSubmit = handleSubmit(async (values) => {
    setApiError(null)
    try {
      signIn(await login(values).unwrap())
    } catch (err) {
      setApiError(errorMessage(err))
    }
  })

  return (
    <AuthLayout>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">Sign in</h1>
        <p className="text-muted-foreground">Continue to your exchanges.</p>
      </div>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormError message={apiError} />
        <Field id="email" label="Email" type="email" autoComplete="email" error={errors.email?.message} valid={emailOk} {...register('email')} />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Password</Label>
          <div className="flex gap-2">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'password-error' : undefined}
              {...register('password')}
            />
            <Button type="button" variant="outline" onClick={() => setShowPassword((v) => !v)} aria-pressed={showPassword}>
              {showPassword ? 'Hide' : 'Show'}
            </Button>
          </div>
          {errors.password && (
            <p id="password-error" className="text-sm text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>
        <Button type="submit" size="lg" disabled={isLoading}>
          {isLoading ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        New here?{' '}
        <Link to="/signup" className="font-semibold text-teach underline-offset-4 hover:underline focus-visible:underline">
          Create your free profile
        </Link>
      </p>
      <TryDemoLink />
    </AuthLayout>
  )
}
