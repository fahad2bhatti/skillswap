import { baseApi } from './baseApi'
import type { Dashboard } from './types'

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    dashboard: build.query<Dashboard, void>({ query: () => '/dashboard', providesTags: ['Dashboard', 'Ledger'] }),
  }),
})

export const { useDashboardQuery } = dashboardApi
