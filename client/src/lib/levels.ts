import type { SkillLevel } from '@/api/types'

export const LEVELS: { value: SkillLevel; label: string }[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
]

/** Server limit per list (PUT /profile/skills). */
export const MAX_SKILLS = 15
