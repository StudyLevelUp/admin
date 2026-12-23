'use client';

import { useAuth } from '@/api/core/react';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { displayName } from '@/shared/lib/user';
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
  CalendarClock,
  Flag,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Quote,
  ClipboardCheck,
  Star,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { useSignOut } from '@/components/auth/use-sign-out';
import { useWaitingCounts } from '@/components/admin-queries';
import { LanguageSwitcher } from '@/components/language-switcher';
import { routes } from '@/lib/routes';
import { Breadcrumbs } from './breadcrumbs';

type NavKey =
  'dashboard' | 'tutors' | 'courses' | 'reviews' | 'reports' | 'feedback' | 'comingSoon' | 'quotes';

const NAV: { href: string; key: NavKey; icon: LucideIcon }[] = [
  { href: routes.dashboard, key: 'dashboard', icon: LayoutDashboard },
  { href: routes.tutors, key: 'tutors', icon: Users },
  { href: routes.courses, key: 'courses', icon: ClipboardCheck },
  { href: routes.reviews, key: 'reviews', icon: Star },
  { href: routes.reports, key: 'reports', icon: Flag },
  { href: routes.feedback, key: 'feedback', icon: MessageSquareText },
  { href: routes.comingSoon, key: 'comingSoon', icon: CalendarClock },
  { href: routes.quotes, key: 'quotes', icon: Quote },
];

function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

/** Sidebar content, shared by the desktop column and the phone drawer. */
function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations('admin.shell');
  const pathname = usePathname();
  const counts = useWaitingCounts();
  // The queues that hold work: their sidebar entries show how much is waiting.
  const waiting: Partial<Record<NavKey, number | undefined>> = {
    tutors: counts.tutors.count,
    courses: counts.courses.count,
    reports: counts.reports.count,
  };
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <Link
        href={routes.dashboard}
        onClick={onNavigate}
        className="flex min-h-11 items-center gap-2 rounded-control px-2"
      >
        <Logo name={brand.name} />
        <span className="rounded-chip bg-stage px-1.5 py-px text-xs font-semibold text-on-primary">
          {t('badge')}
        </span>
      </Link>
      <nav aria-label={t('mainNav')} className="flex-1">
        <ul className="flex flex-col gap-1">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            const count = waiting[item.key];
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-11 items-center gap-3 rounded-control px-3 font-medium transition-colors md:min-h-10 md:text-ui',
                    active
                      ? 'bg-primary-soft text-primary-hover'
                      : 'text-text-muted hover:bg-surface-muted hover:text-text',
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" />
                  <span className="flex-1">{t(`nav.${item.key}`)}</span>
                  {count ? (
                    <span
                      className="min-w-6 rounded-full bg-accent px-1.5 text-center text-xs leading-5 font-bold text-text"
                      data-numeric
                    >
                      <span aria-hidden="true">{count}</span>
                      <span className="sr-only">{t('waiting', { count })}</span>
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="border-t border-border pt-4">
        <LanguageSwitcher className="self-start" />
      </div>
    </div>
  );
}

function AccountMenu() {
  const tn = useTranslations('nav');
  const { user } = useAuth();
  const signOut = useSignOut();
  const name = displayName(user);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={tn('account')}
        className="inline-flex shrink-0 rounded-full ring-offset-2 transition-shadow hover:ring-2 hover:ring-primary-soft"
      >
        {/* Team accounts often have no name: fall back to the email's initial. */}
        <TutorAvatar name={name ?? user?.email ?? null} photoUrl={null} size="sm" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {name ? <DropdownMenuLabel>{tn('signedInAs', { name })}</DropdownMenuLabel> : null}
        {user?.email ? <p className="px-2 pb-1.5 text-sm text-text-muted">{user.email}</p> : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut aria-hidden="true" />
          {tn('logOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Admin App layout: a sidebar on desktop (a drawer on phones), and a top bar
 * with the breadcrumb and the account menu.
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
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-border bg-surface lg:block">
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
        <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur md:px-8">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={t('openMenu')}
            aria-expanded={drawerOpen}
            onClick={() => {
              setDrawerOpen(true);
            }}
          >
            <Menu aria-hidden="true" className="size-6" />
          </Button>
          <Breadcrumbs className="min-w-0 flex-1" />
          <AccountMenu />
        </header>
        <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
