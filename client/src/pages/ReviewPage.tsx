import { Check, Star } from 'lucide-react'
import { useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { errorMessage } from '@/api/baseApi'
import { useReviewMutation, useSwapQuery } from '@/api/swapsApi'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { PageSkeleton } from '@/components/PageSkeleton'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { firstName } from '@/lib/format'
import { burst, GOLD } from '@/lib/sparks'
import { cn } from '@/lib/utils'

const WORDS = ['', 'Poor', 'Below average', 'Good', 'Very good', 'Excellent']

export function ReviewPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { data: swap, isLoading, isError, error, refetch } = useSwapQuery(id)
  const [review, { isLoading: saving }] = useReviewMutation()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [touched, setTouched] = useState(false)
  const submitRef = useRef<HTMLButtonElement>(null)

  if (isLoading) return <PageSkeleton />
  if (isError || !swap) return <ErrorState error={error} onRetry={refetch} />
  // Only completed swaps without my review can be reviewed; anything else goes back to the swap.
  if (swap.status !== 'completed' || swap.myReview) return <Navigate to={`/swaps/${id}`} replace />

  const first = firstName(swap.partner?.name ?? 'your partner')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!rating) return
    const r = submitRef.current?.getBoundingClientRect()
    try {
      await review({ swapId: id, rating, comment: comment.trim() }).unwrap()
      if (r) burst(r.left + r.width / 2, r.top + r.height / 2, { count: 40, colors: GOLD })
      toast.success(`Thanks. Your review is on ${first}'s profile.`)
      navigate(`/swaps/${id}`, { replace: true })
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Leave a review" back={`/swaps/${id}`} />
      <section className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-5 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-success-bg text-success">
          <Check className="size-6" aria-hidden />
        </span>
        <h2 className="text-base font-bold">Swap complete</h2>
        <p className="text-muted-foreground">
          {first} taught you {swap.theyTeach.name}. How was it?
        </p>
      </section>

      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2" aria-describedby={touched && !rating ? 'rating-error' : undefined}>
          <legend className="mb-2 font-semibold">Rating for {first}</legend>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="cursor-pointer rounded-[10px] p-1.5 has-focus-visible:ring-2 has-focus-visible:ring-ring">
                <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
                <span className="sr-only">{`${n} star${n > 1 ? 's' : ''}, ${WORDS[n]}`}</span>
                <Star
                  aria-hidden
                  className={cn('size-9 transition-colors duration-150', n <= rating ? 'fill-warn text-warn' : 'text-input')}
                />
              </label>
            ))}
            {rating > 0 && <span className="ml-2 text-sm font-semibold">{WORDS[rating]}</span>}
          </div>
          {touched && !rating && (
            <p id="rating-error" className="text-sm text-destructive">
              Pick a rating from 1 to 5 stars.
            </p>
          )}
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="comment">Review (optional)</Label>
          <textarea
            id="comment"
            rows={4}
            maxLength={500}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={`What did ${first} explain well?`}
            className="w-full rounded-[10px] border border-input bg-card px-3 py-2.5 text-[15px] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
          />
          <span className="self-end text-xs text-muted-foreground tabular-nums">{comment.length}/500</span>
        </div>

        <Button ref={submitRef} type="submit" size="lg" disabled={saving}>
          {saving ? 'Sending…' : 'Submit review'}
        </Button>
      </form>
    </div>
  )
}
