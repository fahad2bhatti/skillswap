import { baseApi } from './baseApi'
import type { LearningPath, SkillLevel } from './types'

export const learningApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    learningPath: build.query<LearningPath, { skillId: number; level: SkillLevel }>({
      query: ({ skillId, level }) => `/learning-path/${skillId}?level=${level}`,
      // A fresh path takes a web search; keep it around while the user browses.
      keepUnusedDataFor: 600,
    }),
  }),
})

export const { useLearningPathQuery } = learningApi
