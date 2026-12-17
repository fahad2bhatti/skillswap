import { toast } from 'sonner'
import { errorMessage } from '@/api/baseApi'
import { useSwapActionMutation } from '@/api/swapsApi'
import { burst } from '@/lib/sparks'

type Action = Parameters<ReturnType<typeof useSwapActionMutation>[0]>[0]['action']

/** Runs accept/decline/cancel/sign/regenerate and shows the result as a toast. Returns true on success. */
export function useSwapAction() {
  const [run, state] = useSwapActionMutation()
  /** `from`: the pressed button. Its spot is read before the request, because it may be gone after. */
  const act = async (id: string, action: Action, success: string, from?: Element | null) => {
    const r = from?.getBoundingClientRect()
    try {
      await run({ id, action }).unwrap()
      toast.success(success)
      if (r && (action === 'accept' || action === 'sign')) burst(r.left + r.width / 2, r.top + r.height / 2)
      return true
    } catch (err) {
      toast.error(errorMessage(err))
      return false
    }
  }
  return { act, busy: state.isLoading, pendingAction: state.isLoading ? state.originalArgs?.action : undefined }
}
