'use client';

import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCourseReview, useTutor } from '@/components/admin-queries';
import { routes } from '@/lib/routes';

interface Crumb {
  label: string;
  href?: string;
}

/** URL segment -> sidebar key. */
const SECTIONS = {
  tutors: 'tutors',
  courses: 'courses',
  reviews: 'reviews',
  reports: 'reports',
  feedback: 'feedback',
  'coming-soon': 'comingSoon',
  quotes: 'quotes',
} as const;
type Section = keyof typeof SECTIONS;

function isSection(value: string | undefined): value is Section {
  return value !== undefined && Object.hasOwn(SECTIONS, value);
}

/** "Tutors › Saman Kumara", worked out from the path. */
export function Breadcrumbs({ className }: { className?: string }) {
  const t = useTranslations('admin.shell');
  const tc = useTranslations('shell');
  const pathname = usePathname();
  const [section, id] = pathname.split('/').filter(Boolean);
  const detailId = id && /^\d+$/.test(id) ? id : null;
  // Detail pages already load these; the breadcrumb reads the same cached query.
  const tutor = useTutor(section === 'tutors' ? detailId : null);
  const course = useCourseReview(section === 'courses' ? detailId : null);

  const crumbs: Crumb[] = [];
  if (section === undefined) {
    crumbs.push({ label: t('nav.dashboard') });
  } else if (isSection(section)) {
    const key = SECTIONS[section];
    crumbs.push({ label: t(`nav.${key}`), href: routes[key] });
    if (detailId) {
      const label =
        section === 'tutors'
          ? tutor.data?.profile.fullName
          : section === 'courses'
            ? course.data?.course.title
            : undefined;
      crumbs.push({ label: label ?? '…' });
    }
  }
  if (crumbs.length === 0) return <div className={className} />;
  const last = crumbs.length - 1;

  return (
    <nav aria-label={tc('breadcrumb')} className={cn('overflow-hidden', className)}>
      <ol className="flex min-w-0 items-center gap-1 text-sm md:text-ui">
        {crumbs.map((crumb, index) => (
          <li key={`${String(index)}-${crumb.label}`} className="flex min-w-0 items-center gap-1">
            {index > 0 ? (
              <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-text-muted" />
            ) : null}
            {crumb.href && index !== last ? (
              <Link
                href={crumb.href}
                className="truncate text-text-muted underline-offset-4 hover:text-text hover:underline"
              >
                {crumb.label}
              </Link>
            ) : (
              <span
                aria-current={index === last ? 'page' : undefined}
                className="truncate font-semibold"
              >
                {crumb.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
