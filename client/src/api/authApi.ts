import { baseApi } from './baseApi'
import type { AuthResponse, Me } from './types'

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    me: build.query<Me, void>({ query: () => '/auth/me', providesTags: ['Me'] }),
    login: build.mutation<AuthResponse, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    register: build.mutation<AuthResponse, { name: string; email: string; password: string }>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),
    demo: build.mutation<AuthResponse, void>({
      query: () => ({ url: '/auth/demo', method: 'POST' }),
    }),
  }),
})

export const { useMeQuery, useLoginMutation, useRegisterMutation, useDemoMutation } = authApi
