import { baseApi } from '@/api/baseApi'
import type { AppDispatch } from '@/app/store'

/*
 * When my skills change, everything built from them must change too: the dashboard, matches,
 * swap circles, the learning path list, the Skill Check list and my profile. In this tab the
 * mutation refreshes those caches; other open tabs hear about it on this channel.
 */
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('skillswap-skills') : null

export const SKILL_DEPENDENT = ['Me', 'Matches', 'Dashboard', 'User', 'Circles'] as const

export function announceSkillsChanged() {
  channel?.postMessage('skills-changed')
}

export function listenForSkillChanges(dispatch: AppDispatch) {
  if (!channel) return
  channel.onmessage = (e) => {
    if (e.data === 'skills-changed') dispatch(baseApi.util.invalidateTags([...SKILL_DEPENDENT]))
  }
}
