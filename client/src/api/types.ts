// Shapes returned by the API in server/ (see CLAUDE.md). Grown screen by screen.
export type SkillType = 'teach' | 'learn'
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced'

export interface UserStats {
  started: number
  completed: number
  trustScore: number
  reputation: number
  avgRating: number | null
  reviewCount: number
}

export interface MySkill {
  skillId: number
  name: string
  category: string
  type: SkillType
  level: SkillLevel
}

export interface Me {
  id: string
  name: string
  email: string | null
  bio: string | null
  university: string | null
  city: string | null
  githubUsername: string | null
  isDemo: boolean
  skills: MySkill[]
  stats: UserStats
}

export interface AuthResponse {
  token: string
  user: Me
}

export interface ApiError {
  error: string
}

export interface Skill {
  id: number
  name: string
  category: string
}

export interface SkillPick {
  skillId: number
  level: SkillLevel
}

export interface GithubImport {
  repos: number
  suggestions: { skillId: number; name: string; repos: number; level: SkillLevel }[]
}

export interface ProfileInput {
  name?: string
  bio?: string
  university?: string
  city?: string
  githubUsername?: string | null
}

export type SwapStatus = 'pending' | 'accepted' | 'active' | 'completed' | 'declined' | 'cancelled'

export interface PlanStep {
  title: string
  goal: string
}

/** A swap as the logged-in person sees it ("i" = me, "they" = partner). */
export interface SwapView {
  id: string
  status: SwapStatus
  role: 'requester' | 'receiver'
  direction: 'outgoing' | 'incoming'
  partner: { id: string; name: string; university: string | null; isBot: boolean } | null
  iTeach: Skill
  theyTeach: Skill
  message: string | null
  matchScore: number | null
  sessionsEach: number
  plan: { iTeach: PlanStep[]; theyTeach: PlanStep[]; source: 'ai' | 'template' } | null
  iSigned: boolean
  theySigned: boolean
  meetUrl: string | null
  completedAt: string | null
  createdAt: string
}

export interface SwapProgress {
  percent: number
  iGave: number
  theyGave: number
  sessionsEach: number
}

export interface LedgerEntry {
  partnerId: string
  partnerName: string
  given: number
  received: number
  balance: number
}

export interface Ledger {
  entries: LedgerEntry[]
  totalGiven: number
  totalReceived: number
  youOwe: number
  owedToYou: number
}

export interface Dashboard {
  user: { id: string; name: string; isDemo: boolean }
  stats: UserStats
  ledger: Ledger
  activeSwaps: (SwapView & { progress: SwapProgress; waitingForMe: number })[]
  incomingRequests: number
  sessionsToConfirm: number
}
