'use client';

import type { BackofficeTutorSummaryDto, PendingSubmissionDto } from '@/api/core';
import { useAuth } from '@/api/core/react';
import { firstName } from '@/shared/lib/user';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { cn } from '@/ui/lib/utils';
import { ArrowRight } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import {
  useCourseReview,
  useOrderList,
  useSubmissions,
  useTutorList,
  useWaitingCounts,
} from '@/components/admin-queries';
import {
  ActionBanner,
  CARD,
  ROWS,
  Section,
  TEXT_LINK,
  EmptyCard,
} from '@/components/common/section';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { routes } from '@/lib/routes';
import { useDates } from '@/lib/use-dates';
import { useMoney } from '@/lib/use-money';

const PREVIEW_ROWS = 3;

interface Cell {
  key: 'orders' | 'courses' | 'tutors' | 'qualifications' | 'reports';
  href: string;
  count: number | undefined;
  partial?: boolean;
  isError: boolean;
}

/** Joined cells, one per kind of work, each opening its list. */
function WaitingCells({ cells }: { cells: Cell[] }) {
  const t = useTranslations('admin.dashboard');
  const format = useFormatter();
  return (
    <ul
      className={cn(
        CARD,
        'grid grid-cols-2 gap-px overflow-hidden bg-border sm:grid-cols-3 lg:grid-cols-5',
      )}
    >
      {cells.map((cell) => (
        <li key={cell.key} className="bg-surface last:col-span-2 lg:last:col-span-1">
          <Link
            href={cell.href}
            className="flex h-full flex-col gap-1 px-4 py-4 transition-colors hover:bg-surface-muted md:px-5"
          >
            <span className="text-[0.8125rem] text-text-muted">{t(`cells.${cell.key}`)}</span>
            {cell.isError ? (
              <span className="text-sm text-danger">{t('cellError')}</span>
            ) : cell.count === undefined ? (
              <Skeleton className="h-8 w-10" />
            ) : (
              <span
                className={cn(
                  'text-2xl leading-tight font-semibold tracking-tight',
                  cell.count === 0 && 'text-text-muted',
                )}
                data-numeric
              >
                {format.number(cell.count)}
                {cell.partial ? '+' : ''}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The course or tutor that has waited longest: the one thing to do first. */
function LongestWaiting({
  course,
  tutor,
}: {
  course: PendingSubmissionDto | undefined;
  tutor: BackofficeTutorSummaryDto | undefined;
}) {
  const t = useTranslations('admin.dashboard');
  const { daysSince } = useDates();
  const courseFirst = course && (!tutor || course.submittedAt <= tutor.createdAt);
  const review = useCourseReview(courseFirst ? course.courseId : null);
  if (!course && !tutor) return null;

  const days = daysSince(courseFirst ? course.submittedAt : (tutor?.createdAt ?? ''));
  const eyebrow = t('longest', { count: days });
  const go = (href: string, label: string) => (
    <Button asChild>
      <Link href={href}>
        {label}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </Button>
  );
  if (courseFirst) {
    const checks = review.data?.readiness.items;
    const passed = checks?.filter((item) => item.passed).length ?? 0;
    return (
      <ActionBanner
        eyebrow={eyebrow}
        title={course.title}
        text={
          <>
            {t(course.wasPublished ? 'updateBy' : 'newBy', { name: course.tutorDisplayName })}{' '}
            {checks
              ? passed === checks.length
                ? t('allChecks', { count: passed })
                : t('someChecks', { passed, count: checks.length })
              : null}
          </>
        }
        action={go(routes.course(course.courseId), t('reviewCourse'))}
      />
    );
  }
  if (!tutor) return null;
  return (
    <ActionBanner
      eyebrow={eyebrow}
      title={tutor.fullName}
      text={t('tutorWaits')}
      action={go(routes.tutor(tutor.id), t('checkTutor'))}
    />
  );
}

interface Row {
  id: string;
  href: string;
  title: string;
  text: string;
  side: string;
}

/** A short list of one queue, with a link to all of it. */
function Preview({
  id,
  title,
  href,
  query,
  rows,
  empty,
}: {
  id: string;
  title: string;
  href: string;
  query: { isPending: boolean; isError: boolean };
  rows: Row[];
  empty: string;
}) {
  const t = useTranslations('admin');
  let body: ReactNode;
  if (query.isPending) body = <Skeleton className="h-40 w-full rounded-card" />;
  else if (query.isError) body = <p className="text-danger">{t('list.loadError')}</p>;
  else if (rows.length === 0) body = <EmptyCard title={empty} />;
  else {
    body = (
      <ul className={ROWS}>
        {rows.map((row) => (
          <li key={row.id}>
            <Link
              href={row.href}
              className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-surface-muted"
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-medium break-words">{row.title}</span>
                <span className="text-sm break-words text-text-muted">{row.text}</span>
              </span>
              <span className="shrink-0 text-sm text-text-muted">{row.side}</span>
            </Link>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <Section
      id={id}
      title={title}
      aside={
        <Link href={href} className={TEXT_LINK}>
          {t('dashboard.seeAll')}
        </Link>
      }
    >
      {body}
    </Section>
  );
}

function partOfDay(hour: number): 'morning' | 'afternoon' | 'evening' {
  return hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
}

/** The team's home: what is waiting, the oldest first. */
export function Dashboard() {
  const t = useTranslations('admin.dashboard');
  const tq = useTranslations('admin.queue');
  const { user } = useAuth();
  const { now, day, waited } = useDates();
  const money = useMoney();
  const counts = useWaitingCounts();
  const orders = useOrderList('PENDING', 1, PREVIEW_ROWS);
  const courses = useSubmissions(1, PREVIEW_ROWS);
  const tutors = useTutorList('PENDING', 1, PREVIEW_ROWS);

  const cells: Cell[] = [
    { key: 'orders', href: routes.orders, ...counts.orders },
    { key: 'courses', href: routes.courses, ...counts.courses },
    { key: 'tutors', href: routes.tutors, ...counts.tutors },
    { key: 'qualifications', href: `${routes.tutors}?status=ALL`, ...counts.qualifications },
    { key: 'reports', href: routes.reports, ...counts.reports },
  ];
  const known = cells.every((cell) => cell.count !== undefined);
  const total = cells.reduce((sum, cell) => sum + (cell.count ?? 0), 0);
  const name = firstName(user);
  // Sri Lanka is at +05:30 all year.
  const hour = new Date(now.getTime() + 330 * 60_000).getUTCHours();
  const greeting = t(`greeting.${partOfDay(hour)}`);

  return (
    <PageContainer>
      <PageHeader
        title={name ? t('greetingName', { greeting, name }) : greeting}
        description={
          known ? (total === 0 ? t('allClear') : t('waiting', { count: total })) : t('intro')
        }
      />
      <LongestWaiting course={courses.data?.items[0]} tutor={tutors.data?.items[0]} />
      <WaitingCells cells={cells} />
      <div className="grid gap-7 lg:grid-cols-2">
        <Preview
          id="dash-orders"
          title={t('ordersTitle')}
          href={routes.orders}
          query={orders}
          empty={t('ordersEmpty')}
          rows={(orders.data?.items ?? []).map((order) => ({
            id: order.id,
            href: routes.order(order.id),
            title: `#${order.id}, ${order.student.fullName}`,
            text: [order.items[0]?.title, money(order.total)].filter(Boolean).join(', '),
            side: t('payBy', { date: day(order.expiresAt) }),
          }))}
        />
        <Preview
          id="dash-courses"
          title={t('coursesTitle')}
          href={routes.courses}
          query={courses}
          empty={t('coursesEmpty')}
          rows={(courses.data?.items ?? []).map((item) => ({
            id: item.submissionId,
            href: routes.course(item.courseId),
            title: item.title,
            text: `${tq(item.wasPublished ? 'update' : 'newCourse')}, ${item.tutorDisplayName}`,
            side: waited(item.submittedAt),
          }))}
        />
      </div>
      <Preview
        id="dash-tutors"
        title={t('tutorsTitle')}
        href={routes.tutors}
        query={tutors}
        empty={t('tutorsEmpty')}
        rows={(tutors.data?.items ?? []).map((tutor) => ({
          id: tutor.id,
          href: routes.tutor(tutor.id),
          title: tutor.fullName,
          text: `${tutor.email}, ${t('toCheck', { count: tutor.pendingQualificationCount })}`,
          side: waited(tutor.createdAt),
        }))}
      />
    </PageContainer>
  );
}
