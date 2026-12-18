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
  /** Teach skill that passed an AI Skill Check. */
  verified?: boolean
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
  /** A swap circle: the balance is with the group. */
  circle?: boolean
}

export interface Ledger {
  entries: LedgerEntry[]
  totalGiven: number
  totalReceived: number
  youOwe: number
  owedToYou: number
}

export interface WeekCount {
  weekStart: string
  taught: number
  learned: number
}

export interface Dashboard {
  user: { id: string; name: string; isDemo: boolean }
  /** Confirmed sessions per week, last 8 weeks, oldest first. */
  weekly: WeekCount[]
  stats: UserStats
  ledger: Ledger
  activeSwaps: (SwapView & { progress: SwapProgress; waitingForMe: number })[]
  incomingRequests: number
  sessionsToConfirm: number
}

export interface SkillRef {
  id: number
  name: string
  level: SkillLevel
  verified?: boolean
}

export interface Match {
  user: { id: string; name: string; bio: string | null; university: string | null; city: string | null; isBot: boolean }
  score: number
  mutual: boolean
  /** Skills they can teach me. */
  theyTeach: SkillRef[]
  /** Skills I can teach them. */
  iTeach: SkillRef[]
  suggested: { iTeachSkillId: number; theyTeachSkillId: number } | null
  reasons: string[]
  trustScore: number
  existingSwapId: string | null
}

export interface PublicUser {
  id: string
  name: string
  bio: string | null
  university: string | null
  city: string | null
  githubUsername: string | null
  isBot: boolean
  memberSince: string
  skills: MySkill[]
  stats: UserStats
  reviews: { id: string; rating: number; comment: string | null; reviewer: { id: string; name: string }; createdAt: string }[]
  certificates: { swapId: string; taught: string; learned: string; partner: string; completedAt: string }[]
  learning: LearningJourneyItem[]
}

export interface SwapRequestInput {
  receiverId: string
  iTeachSkillId: number
  theyTeachSkillId: number
  message?: string
  sessionsEach?: number
}

export interface SessionView {
  id: string
  number: number
  topic: string
  notes: string
  scheduledAt: string | null
  status: 'logged' | 'confirmed'
  confirmedAt: string | null
  iTaught: boolean
  canConfirm: boolean
}

export type SwapListItem = SwapView & { progress: { percent: number; iGave: number; theyGave: number } }

export interface SwapDetail extends SwapView {
  progress: SwapProgress
  sessions: SessionView[]
  myReview: { rating: number; comment: string } | null
}

export interface SessionInput {
  topic?: string
  notes?: string
  scheduledAt?: string | null
}

export interface Certificate {
  id: string
  completedAt: string
  sessionsEach: number
  people: { name: string; taught: string; learned: string }[]
}

export interface RoadmapStep {
  title: string
  goal: string
  topics: string[]
}

export interface LearningResource {
  title: string
  url: string
  type: 'video' | 'playlist' | 'docs' | 'course' | 'article'
  why: string
  source: string
  thumbnail?: string
}

export interface LearningPath {
  skill: Skill
  level: SkillLevel
  roadmap: RoadmapStep[]
  resources: LearningResource[]
  /** True when the AI searched the web; false when only official guides are shown. */
  searched: boolean
  cachedAt: string
  /** My progress once I started this path; null before. */
  progress: LearningProgressView | null
}

export interface LearningProgressView {
  level: SkillLevel
  doneSteps: number[]
  watched: string[]
  done: number
  total: number
  percent: number
  /** First step not done yet; -1 when the roadmap is finished. */
  nextStep: number
  startedAt: string
  updatedAt: string
  completedAt: string | null
}

export interface LearningJourneyItem {
  skill: { id: number; name: string }
  level: SkillLevel
  done: number
  total: number
  percent: number
  nextStepTitle: string | null
  startedAt: string
  updatedAt: string
  completedAt: string | null
}

export interface SkillRefLite {
  id: number
  name: string
}

export interface CircleSuggestion {
  key: string
  score: number
  /** Teaching order: members[0] (me) teaches members[1], who teaches members[2], who teaches me. */
  members: { id: string; name: string; university: string; isBot: boolean; teaches: SkillRefLite; learns: SkillRefLite }[]
  onlyWay: boolean
  why: string
}

export type CircleStatus = 'proposed' | 'active' | 'completed' | 'declined'

export interface CircleMemberView {
  id: string
  name: string
  university: string
  isBot: boolean
  isMe: boolean
  signed: boolean
  teaches: SkillRefLite
  teachesTo: { id: string; name: string }
  given: number
  received: number
  balance: number
  plan: { title: string; goal: string }[]
}

export interface CircleSessionView {
  id: string
  number: number
  topic: string
  status: 'logged' | 'confirmed'
  confirmedAt: string | null
  createdAt: string
  teacherId: string
  learnerId: string
  iTaught: boolean
  canConfirm: boolean
}

export interface CircleView {
  id: string
  status: CircleStatus
  sessionsEach: number
  planSource: 'ai' | 'template' | null
  percent: number
  meetUrl: string | null
  completedAt: string | null
  createdAt: string
  myIndex: number
  members: CircleMemberView[]
  sessions: CircleSessionView[]
}

export type CircleListItem = Omit<CircleView, 'sessions'> & { waitingForMe: number }

export interface SkillQuizView {
  id: string
  skill: { id: number; name: string }
  level: string
  source: 'ai' | 'bank'
  /** Why the AI didn't write it, when the quiz came from the question bank. */
  aiNote?: string
  pass: number
  questions: { question: string; options: string[] }[]
}

export interface SkillQuizResult {
  id: string
  source: 'ai' | 'bank'
  submittedAt: string
  skill: { id: number; name: string }
  level: SkillLevel
  /** False when the skill isn't in my teach list yet. */
  teaches: boolean
  score: number
  total: number
  pass: number
  passed: boolean
  review: { question: string; options: string[]; chosen: number; answer: number; explanation: string }[]
}

export interface SkillQuizAttempt {
  id: string
  skill: { id: number; name: string }
  level: SkillLevel
  source: 'ai' | 'bank'
  score: number
  total: number
  passed: boolean
  submittedAt: string
}

export interface SkillQuizHistory {
  summary: { attempts: number; passed: number; skillsVerified: number; averageScore: number }
  attempts: SkillQuizAttempt[]
}
