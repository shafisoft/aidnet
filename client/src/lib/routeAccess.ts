/**
 * Central route-access declaration.
 *
 * Single source of truth for who may enter each route. Consumed by
 * RouteAccessGuard (mounted once in the root layout). Pages must NOT
 * hand-roll their own redirect/deny logic on top of this map.
 *
 * NOTE: this is UX gating only. The database functions remain the real
 * authorization boundary — every RPC re-checks roles server-side.
 */
export type AccessLevel =
  'public' | 'authenticated' | 'systemAdmin' | 'notFound'

export interface AccessRule {
  /** Exact pathname match. */
  exact?: string
  /** Pathname prefix match (covers nested segments). */
  prefix?: string
  level: AccessLevel
}

/**
 * Ordered list — first match wins. Unknown routes resolve to 'notFound'
 * (still fail-closed: no access is granted, they render a 404 instead of
 * a misleading login wall for paths that simply don't exist).
 */
export const ROUTE_ACCESS: AccessRule[] = [
  // Public content
  { exact: '/', level: 'public' },
  { exact: '/about', level: 'public' },
  { exact: '/privacy', level: 'public' },
  { exact: '/terms', level: 'public' },
  { exact: '/contact', level: 'public' },

  // Auth flows are public (they manage their own signed-in state)
  { prefix: '/auth/', level: 'public' },

  // Public campaign & org browsing (sponsorships browse is public; the
  // enlist form inside it is gated to approved volunteers)
  { exact: '/campaigns', level: 'public' },
  { prefix: '/campaigns/detail', level: 'public' },
  { exact: '/sponsorships', level: 'public' },
  { prefix: '/sponsorships/detail', level: 'public' },
  // Join = sign in: opt-in forms (donor/volunteer) are account-linked so
  // approvals become assignable. The RouteAccessGuard sends anon visitors
  // to the login page.
  { exact: '/join', level: 'authenticated' },
  { exact: '/orgs', level: 'public' },
  { exact: '/orgs/public', level: 'public' }, // legacy shim → /orgs

  // Invite validation is an anonymous flow (accept requires session inside)
  { exact: '/invite', level: 'public' },

  // System admin area — denied inline (not redirected) to preserve UX
  { prefix: '/admin', level: 'systemAdmin' },

  // Authenticated org area
  { prefix: '/manage', level: 'authenticated' },
  { exact: '/org/request', level: 'authenticated' },
  { exact: '/profile', level: 'authenticated' },
  { prefix: '/dashboard', level: 'authenticated' },
]

export function resolveAccessLevel(pathname: string): AccessLevel {
  // Static export runs with trailingSlash:true, so usePathname() reports
  // '/about/' while rules declare '/about'. Normalize before matching,
  // otherwise every exact public rule silently falls through to the
  // fail-closed 'authenticated' default.
  const normalized =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname
  for (const rule of ROUTE_ACCESS) {
    if (rule.exact !== undefined && normalized === rule.exact) return rule.level
    if (rule.prefix !== undefined && normalized.startsWith(rule.prefix))
      return rule.level
  }
  return 'notFound'
}
