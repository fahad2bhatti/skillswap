import { configureStore } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'
import { baseApi } from '@/api/baseApi'
import auth from '@/features/auth/authSlice'
import { listenForSkillChanges } from '@/lib/skillSync'

export const store = configureStore({
  reducer: { auth, [baseApi.reducerPath]: baseApi.reducer },
  middleware: (getDefault) => getDefault().concat(baseApi.middleware),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

// Focus and reconnect refetches, and skill changes made in another tab.
setupListeners(store.dispatch)
listenForSkillChanges(store.dispatch)
