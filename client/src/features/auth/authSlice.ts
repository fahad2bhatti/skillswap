import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

const KEY = 'ss_token'

const authSlice = createSlice({
  name: 'auth',
  initialState: { token: localStorage.getItem(KEY), afterLogout: null as string | null },
  reducers: {
    setToken(state, action: PayloadAction<string>) {
      state.token = action.payload
      state.afterLogout = null
      localStorage.setItem(KEY, action.payload)
    },
    /** Optional payload: where RequireAuth sends the user instead of /login. */
    logout(state, action: PayloadAction<string | undefined>) {
      state.token = null
      state.afterLogout = action.payload ?? null
      localStorage.removeItem(KEY)
    },
  },
})

export const { setToken, logout } = authSlice.actions
export default authSlice.reducer
