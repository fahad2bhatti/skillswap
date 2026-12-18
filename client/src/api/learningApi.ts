import { baseApi } from './baseApi'
import type { LearningJourneyItem, LearningPath, SkillLevel } from './types'

type PathArgs = { skillId: number; level: SkillLevel }

export const learningApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    learningPath: build.query<LearningPath, PathArgs>({
      query: ({ skillId, level }) => `/learning-path/${skillId}?level=${level}`,
      // A fresh path takes a web search; keep it around while the user browses.
      keepUnusedDataFor: 600,
      providesTags: (_r, _e, { skillId }) => [{ type: 'Learning', id: skillId }],
    }),
    myLearning: build.query<LearningJourneyItem[], void>({ query: () => '/learning', providesTags: ['Learning'] }),
    startLearning: build.mutation<LearningPath, PathArgs & { restart?: boolean }>({
      query: ({ skillId, level, restart }) => ({ url: `/learning-path/${skillId}/start`, method: 'POST', body: { level, restart } }),
      onQueryStarted: (args, api) => putPath(args, api),
      invalidatesTags: ['Learning', 'User'],
    }),
    markStep: build.mutation<LearningPath, PathArgs & { index: number; done: boolean }>({
      query: ({ skillId, index, done }) => ({ url: `/learning-path/${skillId}/steps/${index}`, method: 'PUT', body: { done } }),
      onQueryStarted: (args, api) => putPath(args, api),
      invalidatesTags: ['Learning', 'User'],
    }),
    markResource: build.mutation<LearningPath, PathArgs & { url: string; watched: boolean }>({
      query: ({ skillId, url, watched }) => ({ url: `/learning-path/${skillId}/resources`, method: 'PUT', body: { url, watched } }),
      onQueryStarted: (args, api) => putPath(args, api),
    }),
    stopLearning: build.mutation<void, PathArgs>({
      query: ({ skillId }) => ({ url: `/learning-path/${skillId}/progress`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, { skillId }) => ['Learning', 'User', { type: 'Learning', id: skillId }],
    }),
  }),
})

/** Every progress change returns the whole path: put it straight into the page's cache. */
async function putPath(
  { skillId, level }: PathArgs,
  { dispatch, queryFulfilled }: { dispatch: (a: unknown) => unknown; queryFulfilled: Promise<{ data: LearningPath }> },
) {
  try {
    const { data } = await queryFulfilled
    dispatch(learningApi.util.upsertQueryData('learningPath', { skillId, level }, data))
  } catch {
    // The page shows the error.
  }
}

export const {
  useLearningPathQuery,
  useMyLearningQuery,
  useStartLearningMutation,
  useMarkStepMutation,
  useMarkResourceMutation,
  useStopLearningMutation,
} = learningApi
