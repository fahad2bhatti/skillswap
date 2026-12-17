import { toast } from 'sonner'
import { errorMessage } from '@/api/baseApi'
import { useSwapActionMutation } from '@/api/swapsApi'

type Action = Parameters<ReturnType<typeof useSwapActionMutation>[0]>[0]['action']

/** Runs accept/decline/cancel/sign/regenerate and shows the result as a toast. Returns true on success. */
export function useSwapAction() {
  const [run, state] = useSwapActionMutation()
  const act = async (id: string, action: Action, success: string) => {
    try {
      await run({ id, action }).unwrap()
      toast.success(success)
      return true
    } catch (err) {
      toast.error(errorMessage(err))
      return false
    }
  }
  return { act, busy: state.isLoading, pendingAction: state.isLoading ? state.originalArgs?.action : undefined }
}
