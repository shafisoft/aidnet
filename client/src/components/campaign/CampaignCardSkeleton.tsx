import { Skeleton } from '@/components/ui/loading'

/**
 * Layout twin of CampaignCard: same heights and paddings, so the grid never
 * shifts when the real rows arrive.
 */
export function CampaignCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-lg bg-card shadow">
      <Skeleton className="h-40 w-full rounded-none" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="mt-1 h-2 w-full" />
        <Skeleton className="mt-auto h-4 w-24" />
      </div>
    </div>
  )
}

/**
 * Announce "loading" once for screen readers while filling the grid with
 * card-shaped placeholders. `gridClassName` must match the real grid so the
 * layout never jumps when rows arrive.
 */
export function CampaignGridSkeleton({
  count,
  label,
  gridClassName = 'grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4',
}: {
  count: number
  label: string
  gridClassName?: string
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div className={`grid ${gridClassName}`}>
        {Array.from({ length: count }).map((_, index) => (
          <CampaignCardSkeleton key={index} />
        ))}
      </div>
    </div>
  )
}
