import { baseApi } from './baseApi'
import type { SkillQuizResult, SkillQuizView } from './types'

export const skillCheckApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    startSkillCheck: build.mutation<SkillQuizView, { skillId: number; level?: 'beginner' | 'intermediate' | 'advanced' }>({
      query: (body) => ({ url: '/skill-checks', method: 'POST', body }),
    }),
    submitSkillCheck: build.mutation<SkillQuizResult, { id: string; answers: number[] }>({
      query: ({ id, answers }) => ({ url: `/skill-checks/${id}/submit`, method: 'POST', body: { answers } }),
      invalidatesTags: ['Me', 'Matches', 'User'],
    }),
  }),
})

export const { useStartSkillCheckMutation, useSubmitSkillCheckMutation } = skillCheckApi
