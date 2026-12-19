import { useSyncExternalStore } from 'react'

/*
 * People I saved with the heart on match cards. Kept in this browser per account, which is
 * enough for a shortlist; nothing about it is sent to the other person.
 */
const KEY = (userId: string) => `skillswap:saved:${userId}`
const listeners = new Set<() => void>()
const cache = new Map<string, string[]>()

function read(userId: string): string[] {
  if (!cache.has(userId)) {
    let ids: string[] = []
    try {
      ids = JSON.parse(localStorage.getItem(KEY(userId)) ?? '[]') as string[]
    } catch {
      ids = []
    }
    cache.set(userId, Array.isArray(ids) ? ids : [])
  }
  return cache.get(userId)!
}

export function toggleSaved(userId: string, personId: string) {
  const ids = read(userId)
  const next = ids.includes(personId) ? ids.filter((x) => x !== personId) : [...ids, personId]
  cache.set(userId, next)
  try {
    localStorage.setItem(KEY(userId), JSON.stringify(next))
  } catch {
    // Private mode or full storage: the heart still works for this visit.
  }
  listeners.forEach((l) => l())
  return next.includes(personId)
}

export function useSaved(userId: string | undefined): string[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => (userId ? read(userId) : EMPTY),
  )
}
const EMPTY: string[] = []
