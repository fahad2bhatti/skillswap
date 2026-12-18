import { authApi } from './authApi'
import { baseApi } from './baseApi'
import { announceSkillsChanged, SKILL_DEPENDENT } from '@/lib/skillSync'
import type { GithubImport, Me, ProfileInput, PublicUser, Skill, SkillPick } from './types'

// Both PUTs return the fresh Me, so it goes straight into the cache instead of a refetch.
async function storeMe(queryFulfilled: Promise<{ data: Me }>, dispatch: (action: ReturnType<typeof setMe>) => unknown) {
  try {
    dispatch(setMe((await queryFulfilled).data))
  } catch {
    // The caller shows the error.
  }
}
const setMe = (me: Me) => authApi.util.upsertQueryData('me', undefined, me)

export const profileApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    skills: build.query<Skill[], void>({ query: () => '/skills', keepUnusedDataFor: 3600 }),
    user: build.query<PublicUser, string>({ query: (id) => `/users/${id}`, providesTags: (_r, _e, id) => [{ type: 'User', id }] }),
    updateProfile: build.mutation<Me, ProfileInput>({
      query: (body) => ({ url: '/profile', method: 'PUT', body }),
      onQueryStarted: (_arg, { dispatch, queryFulfilled }) => storeMe(queryFulfilled, dispatch),
      invalidatesTags: ['User', 'Matches'],
    }),
    updateSkills: build.mutation<Me, { teach: SkillPick[]; learn: SkillPick[] }>({
      query: (body) => ({ url: '/profile/skills', method: 'PUT', body }),
      onQueryStarted: async (_arg, { dispatch, queryFulfilled }) => {
        await storeMe(queryFulfilled, dispatch)
        announceSkillsChanged()
      },
      // Everything built from my skills: matches, dashboard, circles, my public profile.
      invalidatesTags: SKILL_DEPENDENT.filter((t) => t !== 'Me'),
    }),
    githubImport: build.mutation<GithubImport, string>({
      query: (username) => ({ url: '/profile/github-import', method: 'POST', body: { username } }),
    }),
  }),
})

export const { useUserQuery, useSkillsQuery, useUpdateProfileMutation, useUpdateSkillsMutation, useGithubImportMutation } = profileApi
