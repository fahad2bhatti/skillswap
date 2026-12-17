// shortcut: stands in for screens not built yet, removed screen by screen.
export function Placeholder({ title }: { title: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-muted-foreground">This screen is coming next.</p>
    </div>
  )
}
