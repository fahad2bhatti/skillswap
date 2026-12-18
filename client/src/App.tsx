import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { PageSkeleton } from '@/components/PageSkeleton'
import { AppShell } from '@/components/AppShell'
import { RedirectIfAuthed, RequireAuth } from '@/features/auth/guards'
import { OnboardingLayout } from '@/features/onboarding/OnboardingLayout'

// Every page loads on demand, so the first download stays small (zod and forms live in page chunks).
const LandingPage = lazy(() => import('@/pages/LandingPage').then((m) => ({ default: m.LandingPage })))
const LoginPage = lazy(() => import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })))
const CertificatePage = lazy(() => import('@/pages/CertificatePage').then((m) => ({ default: m.CertificatePage })))
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const DiscoverPage = lazy(() => import('@/pages/DiscoverPage').then((m) => ({ default: m.DiscoverPage })))
const MatchProfilePage = lazy(() => import('@/pages/MatchProfilePage').then((m) => ({ default: m.MatchProfilePage })))
const MyProfilePage = lazy(() => import('@/pages/MyProfilePage').then((m) => ({ default: m.MyProfilePage })))
const MySkillsPage = lazy(() => import('@/pages/MySkillsPage').then((m) => ({ default: m.MySkillsPage })))
const ReviewPage = lazy(() => import('@/pages/ReviewPage').then((m) => ({ default: m.ReviewPage })))
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const RequestComposerPage = lazy(() => import('@/pages/RequestComposerPage').then((m) => ({ default: m.RequestComposerPage })))
const SetupBasicPage = lazy(() => import('@/pages/onboarding/SetupBasicPage').then((m) => ({ default: m.SetupBasicPage })))
const SetupLearnPage = lazy(() => import('@/pages/onboarding/SetupLearnPage').then((m) => ({ default: m.SetupLearnPage })))
const SetupTeachPage = lazy(() => import('@/pages/onboarding/SetupTeachPage').then((m) => ({ default: m.SetupTeachPage })))
const SignupPage = lazy(() => import('@/pages/SignupPage').then((m) => ({ default: m.SignupPage })))
const SwapPage = lazy(() => import('@/pages/SwapPage').then((m) => ({ default: m.SwapPage })))
const LearnPage = lazy(() => import('@/pages/LearnPage').then((m) => ({ default: m.LearnPage })))
const LearnHubPage = lazy(() => import('@/pages/LearnHubPage').then((m) => ({ default: m.LearnHubPage })))
const CirclePage = lazy(() => import('@/pages/CirclePage').then((m) => ({ default: m.CirclePage })))
const SkillCheckPage = lazy(() => import('@/pages/SkillCheckPage').then((m) => ({ default: m.SkillCheckPage })))
const SwapsPage = lazy(() => import('@/pages/SwapsPage').then((m) => ({ default: m.SwapsPage })))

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
            <Route path="/learn" element={<LearnHubPage />} />
            <Route path="/circles/:id" element={<CirclePage />} />
            <Route path="/skill-check" element={<SkillCheckPage />} />
            <Route path="/learn/:skillId" element={<LearnPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
