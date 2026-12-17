import { baseApi } from './baseApi'
import type { Match, SwapRequestInput, SwapView } from './types'

export const swapsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    matches: build.query<Match[], void>({ query: () => '/matches', providesTags: ['Matches'] }),
    createSwap: build.mutation<SwapView, SwapRequestInput>({
      query: (body) => ({ url: '/swaps', method: 'POST', body }),
      invalidatesTags: ['Swaps', 'Matches', 'Dashboard'],
    }),
  }),
})

export const { useMatchesQuery, useCreateSwapMutation } = swapsApi
