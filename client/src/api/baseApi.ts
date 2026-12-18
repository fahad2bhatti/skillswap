import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react'
import { logout } from '@/features/auth/authSlice'
import type { ApiError } from './types'

const rawBaseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as { auth: { token: string | null } }).auth.token
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return headers
  },
})

// A 401 on an authenticated request means the token is dead: drop it and send the user to log in.
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extra) => {
  const result = await rawBaseQuery(args, api, extra)
  const hadToken = Boolean((api.getState() as { auth: { token: string | null } }).auth.token)
  if (result.error?.status === 401 && hadToken) {
    api.dispatch(logout())
    api.dispatch(baseApi.util.resetApiState())
    if (window.location.pathname !== '/login') window.location.assign('/login')
  }
  return result
}

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['Me', 'Matches', 'Swaps', 'Swap', 'Dashboard', 'Ledger', 'User', 'Circles', 'Circle', 'SkillChecks', 'Learning'],
  // Coming back to the tab or the network refreshes what is on screen.
  refetchOnFocus: true,
  refetchOnReconnect: true,
  endpoints: () => ({}),
})

/** The readable sentence the API sends in `{ error }`, or a network message. */
export function errorMessage(err: unknown): string {
  const e = err as FetchBaseQueryError | undefined
  if (e && typeof e === 'object' && 'data' in e && e.data && typeof (e.data as ApiError).error === 'string') {
    return (e.data as ApiError).error
  }
  if (e && 'status' in e && e.status === 'FETCH_ERROR') return 'Cannot reach the server. Check your connection and try again.'
  return 'The request failed. Please try again.'
}
