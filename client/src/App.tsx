import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { Placeholder } from '@/pages/Placeholder'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Placeholder title="Landing" />} />
        <Route path="/login" element={<Placeholder title="Log in" />} />
        <Route path="/signup" element={<Placeholder title="Sign up" />} />
        <Route path="/certificate/:id" element={<Placeholder title="Certificate" />} />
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
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
