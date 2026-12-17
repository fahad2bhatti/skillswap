import { Star } from 'lucide-react'

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={n <= rating ? 'size-4 fill-warn text-warn' : 'size-4 text-input'} aria-hidden />
      ))}
    </span>
  )
}
