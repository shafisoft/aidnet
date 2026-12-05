'use client'

import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { useOrganization } from '@/hooks/useOrganization'
import { useSystemAdmin } from '@/hooks/useSystemAdmin'
import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import {
  Building2,
  ChevronDown,
  HeartHandshake,
  HelpingHand,
  Inbox,
  LayoutDashboard,
  Megaphone,
  PlusCircle,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { LanguageSwitcher } from './LanguageSwitcher'
import { MobileDrawer, type DrawerGroup, type DrawerLink } from './MobileDrawer'
import { buildNavModel, isNavLinkActive } from './navModel'
import { Avatar } from '@/components/ui/avatar'
import { navLinkActive, navLinkBase, navTriggerBase } from './nav/navStyles'

// Nav structure comes from the pure role-first model (navModel.ts); this
// component only renders it and owns transient UI state.

function drawerIcon(href: string) {
  switch (href) {
    case '/dashboard':
      return <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
    case '/dashboard/campaigns':
      return <Megaphone className="h-5 w-5" aria-hidden="true" />
    case '/dashboard/campaigns/new':
      return <PlusCircle className="h-5 w-5" aria-hidden="true" />
    case '/campaigns':
      return <Search className="h-5 w-5" aria-hidden="true" />
    case '/sponsorships':
      return <HeartHandshake className="h-5 w-5" aria-hidden="true" />
    case '/join':
      return <HelpingHand className="h-5 w-5" aria-hidden="true" />
    case '/admin':
      return <ShieldCheck className="h-5 w-5" aria-hidden="true" />
    case '/orgs':
    case '/manage/orgs':
      return <Building2 className="h-5 w-5" aria-hidden="true" />
    case '/org/request':
      return <Inbox className="h-5 w-5" aria-hidden="true" />
    default:
      return null
  }
}

type NavMenusModule = typeof import('./nav/NavMenus')

export function Nav() {
  const { user, signOut } = useAuth()
  const { currentOrg } = useOrganization()
  const { isSystemAdmin } = useSystemAdmin()
  const { t } = useTranslation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const model = buildNavModel({ user, currentOrg, isSystemAdmin })

  // Dropdown menus (Radix + popper) are needed only by signed-in visitors.
  // Importing them once a session exists keeps them out of the anonymous
  // first load; until the chunk lands the triggers render as inert lookalikes.
  const userId = user?.id
  const [menus, setMenus] = useState<NavMenusModule | null>(null)
  useEffect(() => {
    if (!userId) return
    let active = true
    void import('./nav/NavMenus').then(module => {
      if (active) setMenus(module)
    })
    return () => {
      active = false
    }
  }, [userId])

  const isActive = (href: string) => isNavLinkActive(model, href, pathname)

  const handleSignOut = () => {
    setMobileOpen(false)
    signOut().then(() => router.push('/auth/login'))
  }

  const drawerGroups: DrawerGroup[] = model.drawerGroups.map(group => ({
    label: group.label,
    links: group.links.map((link): DrawerLink => ({
      ...link,
      active: isActive(link.href),
      icon: drawerIcon(link.href),
    })),
  }))

  return (
    <nav
      className="sticky top-0 z-30 border-b bg-background"
      aria-label={t('nav.primaryAria')}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-6">
            <Link
              href="/"
              aria-current={isActive('/') ? 'page' : undefined}
              className="whitespace-nowrap text-xl font-bold tracking-tight"
            >
              {t('nav.brand')}
            </Link>

            <div className="hidden items-center md:flex">
              {model.items.map(item => {
                if (item.kind === 'organizations-menu') {
                  const menu = model.organizationsMenu!
                  // Until the deferred chunk arrives, keep the same trigger
                  // shape as a plain link to the directory.
                  return menus ? (
                    <menus.OrganizationsMenu key="organizations" menu={menu} />
                  ) : (
                    <Link
                      key="organizations"
                      href="/orgs"
                      className={navTriggerBase}
                    >
                      {t('nav.organizations')}
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )
                }

                const active = isActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`${navLinkBase} ${active ? navLinkActive : ''}`}
                  >
                    {t(item.label)}
                  </Link>
                )
              })}
            </div>
          </div>

          <div className="flex flex-none items-center gap-3">
            <LanguageSwitcher />

            {user ? (
              menus ? (
                <menus.AccountMenu
                  email={user.email}
                  isSystemAdmin={isSystemAdmin}
                  onSignOut={handleSignOut}
                />
              ) : (
                <span className="flex items-center gap-2 rounded-md py-1 pl-1 pr-2 text-sm text-foreground">
                  <Avatar email={user.email} />
                  <span className="hidden max-w-[11rem] truncate md:block">
                    {user.email}
                  </span>
                  <ChevronDown
                    className="h-3.5 w-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                </span>
              )
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="hidden items-center whitespace-nowrap rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground md:inline-flex"
                >
                  {t('nav.signIn')}
                </Link>
                <Link
                  href="/auth/register"
                  className="hidden items-center whitespace-nowrap rounded-md bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 md:inline-flex"
                >
                  {t('nav.signUp')}
                </Link>
              </>
            )}

            <button
              type="button"
              className="inline-flex items-center justify-center rounded p-2 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              aria-label={t('nav.openMenu')}
              onClick={() => setMobileOpen(true)}
            >
              <svg
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <MobileDrawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        groups={drawerGroups}
        user={user ? { email: user.email } : null}
        onSignOut={handleSignOut}
      />
    </nav>
  )
}
