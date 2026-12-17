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
