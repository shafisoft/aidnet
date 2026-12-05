// Shared nav styling. Lives apart from Nav/NavMenus so the deferred menu
// chunk and the eagerly rendered nav can never drift apart.
export const navLinkBase =
  'relative inline-flex h-16 items-center whitespace-nowrap px-3 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
export const navLinkActive =
  'font-semibold text-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary'
export const navTriggerBase = `${navLinkBase} gap-1 data-[state=open]:text-foreground`

export const itemIconClass = 'h-4 w-4 text-muted-foreground'
