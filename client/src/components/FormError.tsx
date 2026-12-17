export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div role="alert" className="rounded-lg bg-danger-bg px-3 py-2.5 text-sm text-[#912018]">
      {message}
    </div>
  )
}
