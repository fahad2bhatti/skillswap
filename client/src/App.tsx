import { lazy, Suspense, type ComponentType } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { RedirectIfAuthed, RequireAuth } from '@/features/auth/guards'
import { OnboardingLayout } from '@/features/onboarding/OnboardingLayout'
import { PageSkeleton } from '@/components/PageSkeleton'

// Every page is its own chunk; the named export becomes the lazy default.
const page = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })))

const CertificatePage = page(() => import('@/pages/CertificatePage'), 'CertificatePage')
const DashboardPage = page(() => import('@/pages/DashboardPage'), 'DashboardPage')
const DiscoverPage = page(() => import('@/pages/DiscoverPage'), 'DiscoverPage')
const LandingPage = page(() => import('@/pages/LandingPage'), 'LandingPage')
const LoginPage = page(() => import('@/pages/LoginPage'), 'LoginPage')
const MatchProfilePage = page(() => import('@/pages/MatchProfilePage'), 'MatchProfilePage')
const MyProfilePage = page(() => import('@/pages/MyProfilePage'), 'MyProfilePage')
const MySkillsPage = page(() => import('@/pages/MySkillsPage'), 'MySkillsPage')
const ReviewPage = page(() => import('@/pages/ReviewPage'), 'ReviewPage')
const SettingsPage = page(() => import('@/pages/SettingsPage'), 'SettingsPage')
const RequestComposerPage = page(() => import('@/pages/RequestComposerPage'), 'RequestComposerPage')
const SetupBasicPage = page(() => import('@/pages/onboarding/SetupBasicPage'), 'SetupBasicPage')
const SetupLearnPage = page(() => import('@/pages/onboarding/SetupLearnPage'), 'SetupLearnPage')
const SetupTeachPage = page(() => import('@/pages/onboarding/SetupTeachPage'), 'SetupTeachPage')
const SignupPage = page(() => import('@/pages/SignupPage'), 'SignupPage')
const SwapPage = page(() => import('@/pages/SwapPage'), 'SwapPage')
const SwapsPage = page(() => import('@/pages/SwapsPage'), 'SwapsPage')

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageSkeleton />}>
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
      </Suspense>
    </BrowserRouter>
  )
}
