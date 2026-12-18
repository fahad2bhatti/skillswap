import { announceSkillsChanged, SKILL_DEPENDENT } from '@/lib/skillSync'
import { baseApi } from './baseApi'
import type { SkillQuizHistory, SkillQuizResult, SkillQuizView } from './types'

export const skillCheckApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    skillCheckHistory: build.query<SkillQuizHistory, void>({ query: () => '/skill-checks', providesTags: ['SkillChecks'] }),
    skillCheckAttempt: build.query<SkillQuizResult, string>({ query: (id) => `/skill-checks/${id}` }),
    startSkillCheck: build.mutation<SkillQuizView, { skillId: number; level?: 'beginner' | 'intermediate' | 'advanced' }>({
      query: (body) => ({ url: '/skill-checks', method: 'POST', body }),
    }),
    submitSkillCheck: build.mutation<SkillQuizResult, { id: string; answers: number[] }>({
      query: ({ id, answers }) => ({ url: `/skill-checks/${id}/submit`, method: 'POST', body: { answers } }),
      onQueryStarted: async (_arg, { queryFulfilled }) => {
        try {
          if ((await queryFulfilled).data.passed) announceSkillsChanged()
        } catch {
          // The page shows the error.
        }
      },
      invalidatesTags: [...SKILL_DEPENDENT, 'SkillChecks'],
    }),
  }),
})

export const { useSkillCheckHistoryQuery, useSkillCheckAttemptQuery, useStartSkillCheckMutation, useSubmitSkillCheckMutation } = skillCheckApi
