import type { SwapDetail } from '@/api/types'

/**
 * True while a demo partner (bot) still has to act: answer a request, sign, confirm my
 * session or log its next one. The swap page polls every 3 s only while this is true.
 */
export function waitingOnBot(s: SwapDetail): boolean {
  if (!s.partner?.isBot) return false
  if (s.status === 'pending') return s.direction === 'outgoing'
  if (s.status === 'accepted') return !s.theySigned
  if (s.status !== 'active') return false
  const mineUnconfirmed = s.sessions.some((x) => x.iTaught && x.status === 'logged')
  const theirs = s.sessions.filter((x) => !x.iTaught)
  const theirsUnconfirmed = theirs.some((x) => x.status === 'logged')
  return mineUnconfirmed || (!theirsUnconfirmed && theirs.length < s.sessionsEach)
}
