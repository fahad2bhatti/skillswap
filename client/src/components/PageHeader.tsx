import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

type Props = { title: string; subtitle?: ReactNode; back?: string; action?: ReactNode }

/** Page title with an optional back button (falls back to `back` when there is no history). */
export function PageHeader({ title, subtitle, back, action }: Props) {
  const navigate = useNavigate()
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(back ?? '/home'))
  return (
    <header className="flex items-start gap-2">
      {back && (
        <button
          type="button"
          onClick={goBack}
          aria-label="Back"
          className="-ml-2 flex size-11 flex-none items-center justify-center rounded-[10px] outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronLeft className="size-6" aria-hidden />
        </button>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-1.5">
        <h1 className="text-2xl leading-tight font-bold">{title}</h1>
        {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </header>
  )
}
