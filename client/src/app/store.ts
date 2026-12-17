import { configureStore } from '@reduxjs/toolkit'
import { baseApi } from '@/api/baseApi'
import auth from '@/features/auth/authSlice'

export const store = configureStore({
  reducer: { auth, [baseApi.reducerPath]: baseApi.reducer },
  middleware: (getDefault) => getDefault().concat(baseApi.middleware),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
