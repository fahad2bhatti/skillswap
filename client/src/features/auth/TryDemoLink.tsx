import { useTryDemo } from './useAuth'

export function TryDemoLink() {
  const { start, isLoading } = useTryDemo()
  return (
    <p className="text-center text-sm text-muted-foreground">
      Just looking?{' '}
      <button
        type="button"
        onClick={start}
        disabled={isLoading}
        className="min-h-11 font-semibold text-teach underline-offset-4 outline-none hover:underline focus-visible:underline disabled:opacity-60"
      >
        {isLoading ? 'Preparing your demo…' : 'Try the demo'}
      </button>
    </p>
  )
}
