import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeftRight, Minus, Plus, UserX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { useMeQuery } from '@/api/authApi'
import { errorMessage } from '@/api/baseApi'
import { useUserQuery } from '@/api/profileApi'
import { useCreateSwapMutation, useMatchesQuery } from '@/api/swapsApi'
import { Avatar } from '@/components/Avatar'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { PageSkeleton } from '@/components/PageSkeleton'
import { SendButton } from '@/components/SendButton'
import { Button, buttonVariants } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { SkillChoice } from '@/features/discover/SkillChoice'
import { firstName } from '@/lib/format'
import { flyTo } from '@/lib/fly'
import { burst } from '@/lib/sparks'

// Same limits as the server's request schema.
const schema = z.object({
  iTeachSkillId: z.coerce.number<string>().int().positive('Pick a skill you will teach'),
  theyTeachSkillId: z.coerce.number<string>().int().positive('Pick a skill you want to learn'),
  sessionsEach: z.number().int().min(2).max(8),
  message: z.string().trim().max(500, 'Keep it under 500 characters'),
})
type Input = z.input<typeof schema>
type Output = z.output<typeof schema>

export function RequestComposerPage() {
  const { userId = '' } = useParams()
  const navigate = useNavigate()
  const { data: me } = useMeQuery()
  const { data: user, isLoading, isError, error, refetch } = useUserQuery(userId)
  const { data: matches, isLoading: matchesLoading } = useMatchesQuery()
  const [createSwap, { isLoading: sending }] = useCreateSwapMutation()
  const submitRef = useRef<HTMLButtonElement>(null)
  const avatarRef = useRef<HTMLSpanElement>(null)
  // True from the moment the request is created until the swap page opens.
  const [sent, setSent] = useState(false)
  const match = matches?.find((m) => m.user.id === userId)

  const myTeach = (me?.skills ?? []).filter((s) => s.type === 'teach')
  const theirTeach = (user?.skills ?? []).filter((s) => s.type === 'teach')
  const theyWant = new Set((user?.skills ?? []).filter((s) => s.type === 'learn').map((s) => s.skillId))
  const iWant = new Set((me?.skills ?? []).filter((s) => s.type === 'learn').map((s) => s.skillId))

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: { iTeachSkillId: '', theyTeachSkillId: '', sessionsEach: 4, message: '' },
  })

  // Prefill once both sides are known: the suggested pair, else the best-fitting skills.
  useEffect(() => {
    if (!user || !me || matchesLoading) return
    const pick = (list: typeof myTeach, prefer: Set<number>) => (list.find((s) => prefer.has(s.skillId)) ?? list[0])?.skillId
    const iTeach = match?.suggested?.iTeachSkillId ?? pick(myTeach, theyWant)
    const theyTeach = match?.suggested?.theyTeachSkillId ?? pick(theirTeach, iWant)
    const name = (id: number | undefined, list: typeof myTeach) => list.find((s) => s.skillId === id)?.name
    reset({
      iTeachSkillId: iTeach ? String(iTeach) : '',
      theyTeachSkillId: theyTeach ? String(theyTeach) : '',
      sessionsEach: 4,
      message:
        iTeach && theyTeach
          ? `Hi ${firstName(user.name)}, I can teach you ${name(iTeach, myTeach)} if you can teach me ${name(theyTeach, theirTeach)}.`
          : '',
    })
    // Runs once per loaded person: re-running would overwrite what the user already changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, me?.id, matchesLoading])

  if (isLoading || matchesLoading) return <PageSkeleton />
  if (isError || !user) return <ErrorState error={error} onRetry={refetch} />
  if (me?.id === user.id) return <Navigate to="/discover" replace />

  const first = firstName(user.name)
  const sessionsEach = watch('sessionsEach')

  const onSubmit = handleSubmit(async (values) => {
    const r = submitRef.current?.getBoundingClientRect()
    try {
      const swap = await createSwap({ receiverId: user.id, ...values }).unwrap()
      setSent(true)
      toast.success(`Request sent to ${first}.`)
      if (r) burst(r.left + r.width / 2, r.top + r.height / 2, { count: 36 })
      // The request flies into Swap Requests, then the swap opens.
      flyTo(submitRef.current, 'swaps', avatarRef.current)
      await new Promise((ok) => setTimeout(ok, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900))
      navigate(`/swaps/${swap.id}`, { replace: true })
    } catch (err) {
      toast.error(errorMessage(err))
    }
  })

  const header = <PageHeader title="New swap request" back={`/people/${user.id}`} />

  // Right after sending, the refreshed match already points at the new swap: keep showing the sent form.
  if (match?.existingSwapId && !sent) {
    return (
      <div className="flex flex-col gap-4">
        {header}
        <EmptyState
          icon={ArrowLeftRight}
          title={`You already have an open swap with ${first}`}
          text="Finish or cancel it before starting another one with the same person."
          action={
            <Link to={`/swaps/${match.existingSwapId}`} className={buttonVariants()}>
              View swap
            </Link>
          }
        />
      </div>
    )
  }
  if (theirTeach.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {header}
        <EmptyState icon={UserX} title={`${first} has nothing to teach yet`} text="You can only swap with people who list at least one skill they teach." />
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mx-auto flex w-full max-w-xl flex-col gap-5">
      {header}

      <section className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4" aria-label="Who is swapping">
        <div className="flex items-center gap-2">
          <Avatar name={me?.name ?? 'You'} className="size-9 text-xs" />
          <span className="font-semibold">You</span>
        </div>
        <ArrowLeftRight className="size-6 text-primary" aria-hidden />
        <div className="flex items-center gap-2">
          <span className="font-semibold">{user.name}</span>
          <span ref={avatarRef} className="inline-flex rounded-full">
            <Avatar name={user.name} className="size-9 text-xs" />
          </span>
        </div>
      </section>

      <SkillChoice
        legend="You teach"
        name="iTeachSkillId"
        options={myTeach}
        preferred={theyWant}
        preferredNote={`${first} wants this`}
        tone="teach"
        register={register('iTeachSkillId')}
      />
      {errors.iTeachSkillId && <p className="-mt-3 text-sm text-destructive">{errors.iTeachSkillId.message}</p>}

      <SkillChoice
        legend={`${first} teaches`}
        name="theyTeachSkillId"
        options={theirTeach}
        preferred={iWant}
        preferredNote="you want this"
        tone="learn"
        register={register('theyTeachSkillId')}
      />
      {errors.theyTeachSkillId && <p className="-mt-3 text-sm text-destructive">{errors.theyTeachSkillId.message}</p>}

      <div className="flex flex-col gap-2">
        <span id="sessions-label" className="text-sm font-semibold">
          Sessions each way
        </span>
        <div className="flex items-center gap-3" role="group" aria-labelledby="sessions-label">
          <Button type="button" variant="outline" size="icon" aria-label="Fewer sessions" disabled={sessionsEach <= 2} onClick={() => setValue('sessionsEach', sessionsEach - 1)}>
            <Minus className="size-5" aria-hidden />
          </Button>
          <output aria-live="polite" className="w-10 text-center text-xl font-bold tabular-nums">
            {sessionsEach}
          </output>
          <Button type="button" variant="outline" size="icon" aria-label="More sessions" disabled={sessionsEach >= 8} onClick={() => setValue('sessionsEach', sessionsEach + 1)}>
            <Plus className="size-5" aria-hidden />
          </Button>
          <span className="text-sm text-muted-foreground">You teach {sessionsEach}, you learn {sessionsEach}.</span>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="message">Message (optional)</Label>
        <textarea
          id="message"
          rows={4}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? 'message-error' : undefined}
          className="w-full rounded-[10px] border border-input bg-card px-3 py-2.5 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive"
          {...register('message')}
        />
        {errors.message && (
          <p id="message-error" className="text-sm text-destructive">
            {errors.message.message}
          </p>
        )}
      </div>

      <p className="rounded-xl border border-border bg-card p-3.5 text-sm text-muted-foreground">
        {user.isBot
          ? `${first} is a demo partner and answers within a few seconds.`
          : `${first} must accept first. Nothing starts until you both sign the plan.`}
      </p>

      <SendButton ref={submitRef} state={sent ? 'sent' : sending ? 'sending' : 'idle'} label={`Send request to ${first}`} sentLabel={`Sent to ${first}`} />
    </form>
  )
}
