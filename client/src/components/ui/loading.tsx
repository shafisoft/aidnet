import { cn } from '@/utils/cn'

interface LoadingProps {
  className?: string
  size?: 'sm' | 'md' | 'lg'
  text?: string
}

export default function Loading({
  className,
  size = 'md',
  text,
}: LoadingProps) {
  const sizeClasses = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-2',
    lg: 'h-12 w-12 border-4',
  }

  return (
    <div className={cn('flex items-center justify-center', className)}>
      <div className="text-center">
        <div
          className={cn(
            'animate-spin rounded-full border-muted-foreground/20 border-t-primary',
            sizeClasses[size]
          )}
        ></div>
        {text && <p className="mt-4 text-sm text-muted-foreground">{text}</p>}
      </div>
    </div>
  )
}

/**
 * Shape placeholder for content that is still loading. Always rendered at the
 * final layout height so the real content never shifts the page (CLS).
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded bg-muted', className)}
    />
  )
}

interface LoadingSkeletonProps {
  className?: string
  count?: number
}

export function LoadingSkeleton({
  className,
  count = 1,
}: LoadingSkeletonProps) {
  return (
    <div className={cn('space-y-3', className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="h-4 w-3/4 rounded bg-muted"></div>
        </div>
      ))}
    </div>
  )
}

export function FullPageLoading({ text }: { text?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Loading text={text} size="lg" />
    </div>
  )
}
