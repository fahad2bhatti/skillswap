import { CircleAlert } from 'lucide-react'
import { errorMessage } from '@/api/baseApi'
import { Button } from '@/components/ui/button'

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-xl border border-border bg-card p-6 text-center">
      <CircleAlert className="size-8 text-destructive" aria-hidden />
      <h2 className="text-base font-bold">Could not load this page</h2>
      <p className="text-muted-foreground">{errorMessage(error)}</p>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}
