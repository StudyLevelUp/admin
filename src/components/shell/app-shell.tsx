'use client';

import { useAuth } from '@/api/core/react';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { displayName, firstName } from '@/shared/lib/user';
import { brand } from '@/config/brand';
import { Link, usePathname } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/ui/components/dropdown-menu';
import { Logo } from '@/ui/components/logo';
import { Sheet, SheetContent, SheetTitle } from '@/ui/components/sheet';
import { cn } from '@/ui/lib/utils';
import {
  CalendarDays,
  ChevronsUpDown,
  ClipboardCheck,
  Flag,
  House,
  LogOut,
  Menu,
  MessageSquare,
  Quote,
  ReceiptText,
  Star,
  Tag,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { useSignOut } from '@/components/auth/use-sign-out';
import { useWaitingCounts } from '@/components/admin-queries';
import { LanguageMenuItem } from '@/components/language-switcher';
import { routes } from '@/lib/routes';

type NavKey =
  | 'dashboard'
  | 'orders'
  | 'discounts'
  | 'tutors'
  | 'courses'
  | 'reviews'
  | 'reports'
  | 'feedback'
  | 'comingSoon'
  | 'quotes';

const NAV: {
  group: 'money' | 'approve' | 'students' | 'home' | null;
  items: { href: string; key: NavKey; icon: LucideIcon }[];
}[] = [
  { group: null, items: [{ href: routes.dashboard, key: 'dashboard', icon: House }] },
  {
    group: 'money',
    items: [
      { href: routes.orders, key: 'orders', icon: ReceiptText },
      { href: routes.discounts, key: 'discounts', icon: Tag },
    ],
  },
  {
    group: 'approve',
    items: [
      { href: routes.tutors, key: 'tutors', icon: Users },
      { href: routes.courses, key: 'courses', icon: ClipboardCheck },
    ],
  },
  {
    group: 'students',
    items: [
      { href: routes.reviews, key: 'reviews', icon: Star },
      { href: routes.reports, key: 'reports', icon: Flag },
      { href: routes.feedback, key: 'feedback', icon: MessageSquare },
    ],
  },
  {
    group: 'home',
    items: [
      { href: routes.comingSoon, key: 'comingSoon', icon: CalendarDays },
      { href: routes.quotes, key: 'quotes', icon: Quote },
    ],
  },
];

function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

/** Logo with the small "Admin" tag, linking to the dashboard. */
function BrandLink({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations('admin.shell');
  return (
    <Link
      href={routes.dashboard}
      onClick={onNavigate}
      aria-label={brand.apps.admin}
      className="flex min-h-11 items-center gap-2 rounded-control"
    >
      <Logo name={brand.name} className="h-6 lg:h-5" />
      <span className="rounded-chip border border-border-strong px-2 py-px text-[0.8125rem] font-medium text-text lg:px-1.5 lg:text-xs">
        {t('badge')}
      </span>
    </Link>
  );
}

function NavLink({
  item,
  count,
  onNavigate,
}: {
  item: { href: string; key: NavKey; icon: LucideIcon };
  count: number | undefined;
  onNavigate?: () => void;
}) {
  const t = useTranslations('admin.shell');
  const active = isActive(usePathname(), item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative flex min-h-11 items-center gap-3 overflow-hidden rounded-inner px-3 transition-colors md:text-sm lg:min-h-10',
        active
          ? 'bg-surface-muted font-semibold text-text'
          : 'text-text-muted hover:bg-surface-muted hover:text-text',
      )}
    >
      {active ? (
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-highlight" />
      ) : null}
      <Icon aria-hidden="true" className="size-[1.125rem] shrink-0" />
      <span className="flex-1">{t(`nav.${item.key}`)}</span>
      {count ? (
        <span className="text-xs font-normal tabular-nums">
          <span aria-hidden="true">{count}</span>
          <span className="sr-only">{t('waiting', { count })}</span>
        </span>
      ) : null}
    </Link>
  );
}

/**
 * Side menu content, shared by the desktop column and the phone drawer. One measure in the three apps:
 * icons at 28 px, words at 58 px, numbers and arrows end at 220 px; the account row follows it.
 */
function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations('admin.shell');
  const counts = useWaitingCounts();
  // The queues that hold work: their entries show how much is waiting.
  const waiting: Partial<Record<NavKey, number | undefined>> = {
    orders: counts.orders.count,
    tutors: counts.tutors.count,
    courses: counts.courses.count,
    reports: counts.reports.count,
  };
  return (
    <div className="flex min-h-full flex-col px-4 pt-6 pb-5">
      <div className="px-3 pb-4">
        <BrandLink onNavigate={onNavigate} />
      </div>
      <nav aria-label={t('mainNav')} className="flex flex-1 flex-col gap-3 pb-4">
        {NAV.map(({ group, items }) => (
          <div key={group ?? 'top'}>
            {group ? (
              <p id={`nav-${group}`} className="px-3 pt-1 pb-1.5 text-xs text-text-muted">
                {t(`groups.${group}`)}
              </p>
            ) : null}
            <ul
              aria-labelledby={group ? `nav-${group}` : undefined}
              className="flex flex-col gap-0.5"
            >
              {items.map((item) => (
                <li key={item.href}>
                  <NavLink item={item} count={waiting[item.key]} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="sticky bottom-0 -mb-5 border-t border-border bg-background pt-2 pb-5">
        <AccountMenu variant="sidebar" />
      </div>
    </div>
  );
}

const MENU_ROW =
  'min-h-11 gap-3 px-2.5 text-base text-text-muted focus:bg-surface-muted focus:text-text md:min-h-11 md:text-sm [&_svg]:size-[1.125rem] [&_svg]:shrink-0 [&_svg]:text-current';

/** Who is signed in, the language, and logging out. */
function AccountMenu({ variant }: { variant: 'sidebar' | 'avatar' }) {
  const tn = useTranslations('nav');
  const { user } = useAuth();
  const signOut = useSignOut();
  // Team accounts often have no name: fall back to the email.
  const name = displayName(user) ?? user?.email ?? null;
  return (
    <DropdownMenu>
      {variant === 'sidebar' ? (
        <DropdownMenuTrigger
          aria-label={tn('account')}
          className="flex min-h-11 w-full items-center gap-[7px] rounded-inner pr-3 pl-[7px] text-left transition-colors hover:bg-surface-muted data-[state=open]:bg-surface-muted"
        >
          <TutorAvatar name={name} photoUrl={null} size="menu" />
          <span className="min-w-0 flex-1 truncate text-base font-medium md:text-sm">
            {firstName(user) ?? name}
          </span>
          <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-text-muted" />
        </DropdownMenuTrigger>
      ) : (
        <DropdownMenuTrigger
          aria-label={tn('account')}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-surface-muted"
        >
          <TutorAvatar name={name} photoUrl={null} size="xsm" />
        </DropdownMenuTrigger>
      )}
      <DropdownMenuContent
        side={variant === 'sidebar' ? 'top' : 'bottom'}
        align={variant === 'sidebar' ? 'start' : 'end'}
        className={cn(
          'p-1',
          variant === 'sidebar' ? 'w-(--radix-dropdown-menu-trigger-width)' : 'w-64',
        )}
      >
        <DropdownMenuLabel className="flex flex-col gap-0.5 px-2.5 py-2 font-normal">
          <span className="text-sm font-semibold break-words text-text">{name}</span>
          {user?.email && user.email !== name ? (
            <span className="text-xs break-all text-text-muted">{user.email}</span>
          ) : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <LanguageMenuItem className={MENU_ROW} />
        <DropdownMenuItem className={MENU_ROW} onSelect={() => void signOut()}>
          <LogOut aria-hidden="true" />
          {tn('logOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Admin App layout: a side menu on desktop with the account at its foot; on
 * phones a top bar with the menu button, logo and account, and the side menu
 * in a drawer.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations('admin.shell');
  const tc = useTranslations('common');
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {tc('skipToContent')}
      </a>
      <aside className="sticky top-0 hidden h-dvh w-62 shrink-0 overflow-y-auto lg:block">
        <SidebarNav />
      </aside>
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent closeLabel={tc('close')}>
          <SheetTitle className="sr-only">{t('mainNav')}</SheetTitle>
          <SidebarNav
            onNavigate={() => {
              setDrawerOpen(false);
            }}
          />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-14 items-center gap-2 border-b border-border bg-surface px-2 md:px-6 lg:hidden">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('openMenu')}
            aria-expanded={drawerOpen}
            onClick={() => {
              setDrawerOpen(true);
            }}
          >
            <Menu aria-hidden="true" className="size-6" />
          </Button>
          <BrandLink />
          <div className="ml-auto flex">
            <AccountMenu variant="avatar" />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
