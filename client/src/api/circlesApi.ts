import { baseApi } from './baseApi'
import type { CircleListItem, CircleSuggestion, CircleView } from './types'

export const circlesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    circleSuggestions: build.query<CircleSuggestion[], void>({ query: () => '/circles/suggestions', providesTags: ['Circles'] }),
    circles: build.query<CircleListItem[], void>({ query: () => '/circles', providesTags: ['Circles'] }),
    circle: build.query<CircleView, string>({ query: (id) => `/circles/${id}`, providesTags: (_r, _e, id) => [{ type: 'Circle', id }] }),
    proposeCircle: build.mutation<CircleView, { members: { userId: string; teachesSkillId: number }[]; sessionsEach?: number }>({
      query: (body) => ({ url: '/circles', method: 'POST', body }),
      invalidatesTags: ['Circles', 'Dashboard'],
    }),
    circleAction: build.mutation<CircleView, { id: string; action: 'sign' | 'decline' }>({
      query: ({ id, action }) => ({ url: `/circles/${id}/${action}`, method: 'POST' }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Circle', id }, 'Circles', 'Dashboard'],
    }),
    logCircleSession: build.mutation<CircleView, { id: string; topic?: string }>({
      query: ({ id, ...body }) => ({ url: `/circles/${id}/sessions`, method: 'POST', body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Circle', id }, 'Circles', 'Dashboard'],
    }),
    confirmCircleSession: build.mutation<unknown, { sessionId: string; circleId: string }>({
      query: ({ sessionId }) => ({ url: `/sessions/${sessionId}/confirm`, method: 'POST' }),
      invalidatesTags: (_r, _e, { circleId }) => [{ type: 'Circle', id: circleId }, 'Circles', 'Dashboard', 'Ledger', 'Me'],
    }),
  }),
})

export const {
  useCircleSuggestionsQuery,
  useCirclesQuery,
  useCircleQuery,
  useProposeCircleMutation,
  useCircleActionMutation,
  useLogCircleSessionMutation,
  useConfirmCircleSessionMutation,
} = circlesApi
