'use client'

import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import { Building2, ChevronDown, Inbox, LogOut, User } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import type { NavOrganizationsMenu } from '../navModel'
import { itemIconClass, navTriggerBase } from './navStyles'

// Radix (dropdown + popper + focus guards) is ~87 KB raw and only ever
// reachable by signed-in visitors, who arrive after getSession resolves.
// Keeping both menus in this module lets Nav load it on demand, so the
// anonymous first load never downloads it.

function menuItemIcon(href: string) {
  switch (href) {
    case '/orgs':
    case '/manage/orgs':
      return <Building2 className={itemIconClass} aria-hidden="true" />
    case '/org/request':
      return <Inbox className={itemIconClass} aria-hidden="true" />
    case '/profile':
      return <User className={itemIconClass} aria-hidden="true" />
    default:
      return null
  }
}

export function OrganizationsMenu({ menu }: { menu: NavOrganizationsMenu }) {
  const { t } = useTranslation()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={navTriggerBase}>
        {t('nav.organizations')}
        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {menu.contextOrgName && (
          <>
            <div className="flex items-center gap-2 px-2.5 py-2 text-xs text-muted-foreground">
              <span
                className="h-2 w-2 flex-none rounded-full bg-success"
                aria-hidden="true"
              />
              <span className="min-w-0 truncate">
                {t('nav.currentOrg')}:{' '}
                <strong className="font-semibold text-foreground">
                  {menu.contextOrgName}
                </strong>
              </span>
            </div>
            <DropdownMenuSeparator />
          </>
        )}
        {menu.items.map(link => (
          <DropdownMenuItem key={link.href} asChild>
            <Link href={link.href}>
              {menuItemIcon(link.href)}
              {t(link.label)}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function AccountMenu({
  email,
  isSystemAdmin,
  onSignOut,
}: {
  email: string
  isSystemAdmin: boolean
  onSignOut: () => void
}) {
  const { t } = useTranslation()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${t('nav.account')} menu`}
        className="flex items-center gap-2 rounded-md py-1 pl-1 pr-2 text-sm text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Avatar email={email} />
        <span className="hidden max-w-[11rem] truncate md:block">{email}</span>
        <ChevronDown
          className="h-3.5 w-3.5 text-muted-foreground"
          aria-hidden="true"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="min-w-[15rem]">
        <div className="flex items-center gap-2.5 px-2.5 py-2">
          <Avatar email={email} size="lg" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">
              {email}
            </span>
            <span className="block text-xs text-muted-foreground">
              {isSystemAdmin ? t('nav.roleSystemAdmin') : t('nav.roleMember')}
            </span>
          </span>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile">
            {menuItemIcon('/profile')}
            {t('nav.profile')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem destructive onSelect={onSignOut}>
          <LogOut className={itemIconClass} aria-hidden="true" />
          {t('nav.signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
