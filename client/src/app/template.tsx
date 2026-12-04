'use client'

import { type ReactNode, useEffect } from 'react'
import { syncLanguage } from '@/i18n/config'

// The user's language is applied HERE, not in the root layout: the page
// content must commit before the switch fires, or the second half of React's
// hydration renders English over prerendered Bangla (React #425/#422). The
// root `loading.tsx` boundary used to split that commit in two, which made
// every layout-level timing racy — keep segments boundary-free.
//
// The switch is deferred one tick past mount: firing it directly inside the
// effect can land while React is still recovering hydration in dev (a
// prerendered-Bangla text mismatch aborts and re-renders segments), which
// left freshly loaded pages briefly without event handlers. setTimeout(0)
// lands strictly after the hydration flush; the one-frame Bangla flash is
// the designed cost of a static export (see i18n/config.ts — first paint is
// always the baked language).
export default function Template({ children }: { children: ReactNode }) {
  useEffect(() => {
    const timer = setTimeout(() => void syncLanguage(), 0)
    return () => clearTimeout(timer)
  }, [])

  return <>{children}</>
}
