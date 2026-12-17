import { toast } from 'sonner'
import { authApi, useDemoMutation } from '@/api/authApi'
import { baseApi, errorMessage } from '@/api/baseApi'
import type { AuthResponse } from '@/api/types'
import { useAppDispatch } from '@/app/hooks'
import { logout, setToken } from './authSlice'

// Navigation after sign-in/out is left to the route guards (guards.tsx), so there is one place that decides.

/** Stores the token and seeds the Me cache; RedirectIfAuthed then opens the app. */
export function useSignIn() {
  const dispatch = useAppDispatch()
  return ({ token, user }: AuthResponse) => {
    dispatch(baseApi.util.resetApiState())
    dispatch(authApi.util.upsertQueryData('me', undefined, user))
    dispatch(setToken(token))
  }
}

export function useTryDemo() {
  const [demo, { isLoading }] = useDemoMutation()
  const signIn = useSignIn()
  const start = async () => {
    try {
      signIn(await demo().unwrap())
      toast.success('Demo account ready.')
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  return { start, isLoading }
}

/** Clears the session; RequireAuth then sends the user to `to` (default /login). */
export function useLogout() {
  const dispatch = useAppDispatch()
  return (to?: string) => {
    dispatch(logout(to))
    dispatch(baseApi.util.resetApiState())
  }
}
