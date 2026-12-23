'use client';

import { useAuth } from '@/api/core/react';
import { firstName } from '@/shared/lib/user';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { Skeleton } from '@/ui/components/skeleton';
import { cn } from '@/ui/lib/utils';
import { ArrowRight, CircleCheck } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useSubmissions, useTutorList, useWaitingCounts } from '@/components/admin-queries';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { routes } from '@/lib/routes';

const PREVIEW_ROWS = 5;

interface Tile {
  key: 'tutors' | 'courses' | 'qualifications' | 'reports';
  href: string;
  count: number | undefined;
  partial?: boolean;
  isError: boolean;
}

/** Label over value, one strip: what is waiting, each cell opening its queue. */
function WaitingStrip({ tiles }: { tiles: Tile[] }) {
  const t = useTranslations('admin.dashboard');
  const format = useFormatter();
  return (
    <ul className="grid grid-cols-2 overflow-hidden rounded-card border border-border bg-surface shadow-soft lg:grid-cols-4">
      {tiles.map((tile, index) => (
        <li
          key={tile.key}
          className={cn(
            'border-border',
            index % 2 === 1 && 'border-l',
            index >= 2 && 'border-t lg:border-t-0',
            index === 2 && 'lg:border-l',
          )}
        >
          <Link
            href={tile.href}
            className="group flex h-full flex-col gap-2 p-5 transition-colors hover:bg-surface-muted/60"
          >
            <span className="text-sm text-text-muted">{t(`tiles.${tile.key}`)}</span>
            {tile.isError ? (
              <span className="text-sm text-danger">{t('tileError')}</span>
            ) : tile.count === undefined ? (
              <Skeleton className="h-9 w-14" />
            ) : (
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    'text-3xl font-bold tracking-tight',
                    tile.count === 0 && 'text-text-muted',
                  )}
                  data-numeric
                >
                  {format.number(tile.count)}
                  {tile.partial ? '+' : ''}
                </span>
                {tile.count > 0 ? (
                  <span aria-hidden="true" className="size-2.5 rounded-full bg-accent" />
                ) : null}
                <ArrowRight
                  aria-hidden="true"
                  className="ml-auto size-4 text-text-muted transition-transform group-hover:translate-x-0.5"
                />
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Panel({ title, href, children }: { title: string; href: string; children: ReactNode }) {
  const t = useTranslations('admin.dashboard');
  const id = `panel-${href.replace(/\W/g, '')}`;
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col rounded-card border border-border bg-surface shadow-soft"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <h2 id={id} className="font-semibold">
          {title}
        </h2>
        <Link
          href={href}
          className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          {t('viewAll')}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <div className="flex-1 p-2">{children}</div>
    </section>
  );
}

function PanelSkeleton() {
  return (
    <div className="flex flex-col gap-2 p-3">
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}

function SubmissionsPanel() {
  const t = useTranslations('admin');
  const format = useFormatter();
  const submissions = useSubmissions(1, PREVIEW_ROWS);
  return (
    <Panel title={t('dashboard.queueTitle')} href={routes.courses}>
      {submissions.isPending ? (
        <PanelSkeleton />
      ) : submissions.isError ? (
        <p className="p-3 text-danger">{t('list.loadError')}</p>
      ) : submissions.data.items.length === 0 ? (
        <p className="p-3 text-text-muted">{t('dashboard.queueEmpty')}</p>
      ) : (
        <ul className="flex flex-col">
          {submissions.data.items.map((item) => (
            <li key={item.submissionId}>
              <Link
                href={routes.course(item.courseId)}
                className="flex flex-col gap-0.5 rounded-control px-3 py-2.5 transition-colors hover:bg-surface-muted"
              >
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{item.title}</span>
                  {item.wasPublished ? <Badge tone="primary">{t('queue.update')}</Badge> : null}
                </span>
                <span className="text-sm text-text-muted">
                  {t('review.by', { name: item.tutorDisplayName })} ·{' '}
                  {t('dashboard.waitingSince', {
                    date: format.dateTime(new Date(item.submittedAt), { dateStyle: 'medium' }),
                  })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function TutorsPanel() {
  const t = useTranslations('admin');
  const format = useFormatter();
  const tutors = useTutorList('PENDING', 1, PREVIEW_ROWS);
  return (
    <Panel title={t('dashboard.tutorsTitle')} href={routes.tutors}>
      {tutors.isPending ? (
        <PanelSkeleton />
      ) : tutors.isError ? (
        <p className="p-3 text-danger">{t('list.loadError')}</p>
      ) : tutors.data.items.length === 0 ? (
        <p className="p-3 text-text-muted">{t('dashboard.tutorsEmpty')}</p>
      ) : (
        <ul className="flex flex-col">
          {tutors.data.items.map((tutor) => (
            <li key={tutor.id}>
              <Link
                href={routes.tutor(tutor.id)}
                className="flex flex-col gap-0.5 rounded-control px-3 py-2.5 transition-colors hover:bg-surface-muted"
              >
                <span className="font-medium">{tutor.fullName}</span>
                <span className="text-sm break-all text-text-muted">
                  {tutor.email} ·{' '}
                  {t('tutor.joined', {
                    date: format.dateTime(new Date(tutor.createdAt), { dateStyle: 'medium' }),
                  })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** The team's home: what is waiting, and the oldest items of the two main queues. */
export function Dashboard() {
  const t = useTranslations('admin.dashboard');
  const { user } = useAuth();
  const counts = useWaitingCounts();
  const name = firstName(user);
  const tiles: Tile[] = [
    { key: 'tutors', href: routes.tutors, ...counts.tutors },
    { key: 'courses', href: routes.courses, ...counts.courses },
    {
      key: 'qualifications',
      href: `${routes.tutors}?status=ALL`,
      ...counts.qualifications,
    },
    { key: 'reports', href: routes.reports, ...counts.reports },
  ];
  const allClear = tiles.every((tile) => tile.count === 0);

  return (
    <PageContainer>
      <PageHeader
        title={name ? t('greeting', { name }) : t('greetingNoName')}
        description={t('intro')}
      />
      <WaitingStrip tiles={tiles} />
      {allClear ? (
        <p className="flex items-center gap-2 font-medium text-success">
          <CircleCheck aria-hidden="true" className="size-5" />
          {t('allClear')}
        </p>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-2">
        <SubmissionsPanel />
        <TutorsPanel />
      </div>
    </PageContainer>
  );
}
