import { baseApi } from './baseApi'
import type { Certificate, Match, SessionInput, SwapDetail, SwapListItem, SwapRequestInput, SwapView } from './types'

type Action = 'accept' | 'decline' | 'cancel' | 'sign' | 'regenerate-plan'

export const swapsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    matches: build.query<Match[], void>({ query: () => '/matches', providesTags: ['Matches'] }),
    swaps: build.query<SwapListItem[], void>({ query: () => '/swaps', providesTags: ['Swaps'] }),
    swap: build.query<SwapDetail, string>({ query: (id) => `/swaps/${id}`, providesTags: (_r, _e, id) => [{ type: 'Swap', id }] }),
    createSwap: build.mutation<SwapView, SwapRequestInput>({
      query: (body) => ({ url: '/swaps', method: 'POST', body }),
      invalidatesTags: ['Swaps', 'Matches', 'Dashboard'],
    }),
    swapAction: build.mutation<SwapView, { id: string; action: Action }>({
      query: ({ id, action }) => ({ url: `/swaps/${id}/${action}`, method: 'POST' }),
      // Matches carry existingSwapId, which changes when a swap closes.
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Swap', id }, 'Swaps', 'Dashboard', 'Matches'],
    }),
    logSession: build.mutation<unknown, { swapId: string } & SessionInput>({
      query: ({ swapId, ...body }) => ({ url: `/swaps/${swapId}/sessions`, method: 'POST', body }),
      invalidatesTags: (_r, _e, { swapId }) => [{ type: 'Swap', id: swapId }, 'Swaps', 'Dashboard'],
    }),
    confirmSession: build.mutation<unknown, { sessionId: string; swapId: string }>({
      query: ({ sessionId }) => ({ url: `/sessions/${sessionId}/confirm`, method: 'POST' }),
      invalidatesTags: (_r, _e, { swapId }) => [{ type: 'Swap', id: swapId }, 'Swaps', 'Dashboard', 'Ledger', 'Me', 'User'],
    }),
    review: build.mutation<{ rating: number; comment: string }, { swapId: string; rating: number; comment: string }>({
      query: ({ swapId, ...body }) => ({ url: `/swaps/${swapId}/review`, method: 'POST', body }),
      // Put the review into the cached swap right away, so the swap page never flashes "Leave a review".
      async onQueryStarted({ swapId }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          dispatch(swapsApi.util.updateQueryData('swap', swapId, (s) => void (s.myReview = { rating: data.rating, comment: data.comment })))
        } catch {
          // The page shows the error.
        }
      },
      invalidatesTags: ['User', 'Dashboard', 'Me'],
    }),
    certificate: build.query<Certificate, string>({ query: (id) => `/certificates/${id}` }),
  }),
})

export const {
  useReviewMutation,
  useCertificateQuery,
  useMatchesQuery,
  useSwapsQuery,
  useSwapQuery,
  useCreateSwapMutation,
  useSwapActionMutation,
  useLogSessionMutation,
  useConfirmSessionMutation,
} = swapsApi
