import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { CertificatePage } from '@/pages/CertificatePage'
import { RedirectIfAuthed, RequireAuth } from '@/features/auth/guards'
import { OnboardingLayout } from '@/features/onboarding/OnboardingLayout'
import { DashboardPage } from '@/pages/DashboardPage'
import { DiscoverPage } from '@/pages/DiscoverPage'
import { LandingPage } from '@/pages/LandingPage'
import { LoginPage } from '@/pages/LoginPage'
import { MatchProfilePage } from '@/pages/MatchProfilePage'
import { MyProfilePage } from '@/pages/MyProfilePage'
import { MySkillsPage } from '@/pages/MySkillsPage'
import { ReviewPage } from '@/pages/ReviewPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { RequestComposerPage } from '@/pages/RequestComposerPage'
import { SetupBasicPage } from '@/pages/onboarding/SetupBasicPage'
import { SetupLearnPage } from '@/pages/onboarding/SetupLearnPage'
import { SetupTeachPage } from '@/pages/onboarding/SetupTeachPage'
import { SignupPage } from '@/pages/SignupPage'
import { SwapPage } from '@/pages/SwapPage'
import { SwapsPage } from '@/pages/SwapsPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<RedirectIfAuthed />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
        </Route>
        <Route path="/certificate/:id" element={<CertificatePage />} />

        <Route element={<RequireAuth />}>
          <Route element={<OnboardingLayout />}>
            <Route path="/onboarding/basic" element={<SetupBasicPage />} />
            <Route path="/onboarding/teach" element={<SetupTeachPage />} />
            <Route path="/onboarding/learn" element={<SetupLearnPage />} />
          </Route>
          <Route element={<AppShell />}>
            <Route path="/home" element={<DashboardPage />} />
            <Route path="/discover" element={<DiscoverPage />} />
            <Route path="/people/:id" element={<MatchProfilePage />} />
            <Route path="/request/:userId" element={<RequestComposerPage />} />
            <Route path="/swaps" element={<SwapsPage />} />
            <Route path="/swaps/:id" element={<SwapPage />} />
            <Route path="/swaps/:id/review" element={<ReviewPage />} />
            <Route path="/profile" element={<MyProfilePage />} />
            <Route path="/profile/skills" element={<MySkillsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
