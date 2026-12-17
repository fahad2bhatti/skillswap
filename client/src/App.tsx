import { Button } from '@/components/ui/button'

export default function App() {
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold">SkillSwap</h1>
      <p className="text-muted-foreground">Client setup is working.</p>
      <Button>Try Demo</Button>
    </main>
  )
}
