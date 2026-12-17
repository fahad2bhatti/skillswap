import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { RedirectIfAuthed, RequireAuth } from '@/features/auth/guards'
import { LandingPage } from '@/pages/LandingPage'
import { LoginPage } from '@/pages/LoginPage'
import { Placeholder } from '@/pages/Placeholder'
import { SignupPage } from '@/pages/SignupPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<RedirectIfAuthed />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
        </Route>
        <Route path="/certificate/:id" element={<Placeholder title="Certificate" />} />

        <Route element={<RequireAuth />}>
          <Route path="/onboarding/basic" element={<Placeholder title="Setup: basics" />} />
          <Route path="/onboarding/teach" element={<Placeholder title="Setup: can teach" />} />
          <Route path="/onboarding/learn" element={<Placeholder title="Setup: want to learn" />} />
          <Route element={<AppShell />}>
            <Route path="/home" element={<Placeholder title="Home" />} />
            <Route path="/discover" element={<Placeholder title="Discover" />} />
            <Route path="/people/:id" element={<Placeholder title="Match profile" />} />
            <Route path="/request/:userId" element={<Placeholder title="Request a swap" />} />
            <Route path="/swaps" element={<Placeholder title="Swaps" />} />
            <Route path="/swaps/:id" element={<Placeholder title="Swap" />} />
            <Route path="/swaps/:id/review" element={<Placeholder title="Review" />} />
            <Route path="/profile" element={<Placeholder title="Profile" />} />
            <Route path="/profile/skills" element={<Placeholder title="My skills" />} />
            <Route path="/settings" element={<Placeholder title="Settings" />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
