import { formatDistanceToNow } from 'date-fns'

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
export const sessions = (n: number) => plural(n, 'session')
export const firstName = (name: string) => name.split(/\s+/)[0] ?? name
export const ago = (iso: string) => formatDistanceToNow(new Date(iso), { addSuffix: true })
