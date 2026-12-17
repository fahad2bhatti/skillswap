import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useMeQuery } from '@/api/authApi'
import { useAppSelector } from '@/app/hooks'
import { ErrorState } from '@/components/ErrorState'
import { PageSkeleton } from '@/components/PageSkeleton'

/** Logged-in users only; people with no skills yet are sent to onboarding first. */
export function RequireAuth() {
  const { token, afterLogout } = useAppSelector((s) => s.auth)
  const location = useLocation()
  const { data: me, isLoading, isError, error, refetch } = useMeQuery(undefined, { skip: !token })

  if (!token) return <Navigate to={afterLogout ?? '/login'} replace />
  if (isLoading) return <PageSkeleton />
  if (isError || !me) return <ErrorState error={error} onRetry={refetch} />
  if (me.skills.length === 0 && !location.pathname.startsWith('/onboarding')) {
    return <Navigate to="/onboarding/basic" replace />
  }
  return <Outlet />
}

/** Login, sign up and landing: a signed-in user goes straight to the app (RequireAuth sends new users to onboarding). */
export function RedirectIfAuthed() {
  const token = useAppSelector((s) => s.auth.token)
  return token ? <Navigate to="/home" replace /> : <Outlet />
}
