import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { errorMessage } from '@/api/baseApi'
import { useLogSessionMutation } from '@/api/swapsApi'
import { Field } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

// Same limits as the server's session schema.
const schema = z.object({
  topic: z.string().trim().max(160, 'Keep the topic under 160 characters'),
  notes: z.string().trim().max(1000, 'Keep notes under 1000 characters'),
  date: z.string(),
})
type Values = z.infer<typeof schema>

type Props = { swapId: string; number: number; skill: string; suggestedTopic: string; partnerFirst: string }

/** The teacher logs a session they taught; the learner then confirms it. */
export function LogSessionForm({ swapId, number, skill, suggestedTopic, partnerFirst }: Props) {
  const [logSession, { isLoading }] = useLogSessionMutation()
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { topic: suggestedTopic, notes: '', date: new Date().toISOString().slice(0, 10) },
  })

  const onSubmit = handleSubmit(async ({ topic, notes, date }) => {
    try {
      await logSession({ swapId, topic, notes, scheduledAt: date || null }).unwrap()
      toast.success(`Session ${number} logged. ${partnerFirst} confirms it next.`)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3 border-b border-border pb-4">
      <h3 className="font-bold">
        Log your session {number} · {skill}
      </h3>
      <Field id="topic" label="Topic" error={errors.topic?.message} {...register('topic')} />
      <Field id="date" label="Date" type="date" error={errors.date?.message} {...register('date')} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notes">Notes (optional)</Label>
        <textarea
          id="notes"
          rows={3}
          placeholder="What you covered, homework, links"
          aria-invalid={Boolean(errors.notes)}
          className="w-full rounded-[10px] border border-input bg-card px-3 py-2.5 text-[15px] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive"
          {...register('notes')}
        />
        {errors.notes && <p className="text-sm text-destructive">{errors.notes.message}</p>}
      </div>
      <Button type="submit" disabled={isLoading}>
        {isLoading ? 'Logging…' : 'Log session'}
      </Button>
    </form>
  )
}
