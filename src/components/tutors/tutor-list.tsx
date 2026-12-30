'use client';

import type { BackofficeTutorSummaryDto } from '@/api/core';
import { Link } from '@/i18n/navigation';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { Button } from '@/ui/components/button';
import { useTranslations } from 'next-intl';
import { useTutorList, useWaitingCounts } from '@/components/admin-queries';
import { FilterTabs } from '@/components/common/filter-tabs';
import { Pager } from '@/components/common/pager';
import { EmptyList, ListSkeleton, LoadError } from '@/components/common/query-states';
import { CARD, ROWS, TABLE_BODY, TABLE_HEAD } from '@/components/common/section';
import { TutorStatus } from '@/components/common/status';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { TUTOR_FILTERS, type TutorFilter } from '@/lib/filters';
import { routes } from '@/lib/routes';
import { useDates } from '@/lib/use-dates';
import { InviteDialog } from './invite-dialog';

function Qualifications({ tutor }: { tutor: BackofficeTutorSummaryDto }) {
  const t = useTranslations('admin.tutors');
  return (
    <span className="flex flex-col">
      <span data-numeric>{tutor.qualificationCount}</span>
      {tutor.pendingQualificationCount > 0 ? (
        <span className="text-[0.8125rem] font-medium">
          {t('toVerify', { count: tutor.pendingQualificationCount })}
        </span>
      ) : null}
    </span>
  );
}

/** Every tutor, filtered by approval status. Waiting tutors come oldest first. */
export function TutorList({ filter, page }: { filter: TutorFilter; page: number }) {
  const t = useTranslations('admin');
  const { day, daysSince, waited } = useDates();
  const tutors = useTutorList(filter, page);
  const waiting = useWaitingCounts().tutors.count;
  const joined = (tutor: BackofficeTutorSummaryDto) =>
    daysSince(tutor.createdAt) === 0 ? waited(tutor.createdAt) : day(tutor.createdAt);
  const open = (tutor: BackofficeTutorSummaryDto) => (
    <Button asChild variant="outline">
      <Link href={routes.tutor(tutor.id)} aria-label={t('tutors.open', { name: tutor.fullName })}>
        {tutor.approvalStatus === 'PENDING' || tutor.pendingQualificationCount > 0
          ? t('tutors.check')
          : t('list.open')}
      </Link>
    </Button>
  );

  return (
    <PageContainer>
      <PageHeader
        title={t('tutors.title')}
        description={t('tutors.intro')}
        actions={<InviteDialog />}
      />
      <FilterTabs
        label={t('tutors.filterLabel')}
        pathname={routes.tutors}
        param="status"
        current={filter}
        tabs={TUTOR_FILTERS.map((value) => ({
          value,
          label: t(`tutors.tabs.${value}`),
          count: value === 'PENDING' ? waiting : undefined,
        }))}
      />
      {tutors.isPending ? (
        <ListSkeleton />
      ) : tutors.isError ? (
        <LoadError title={t('list.loadError')} onRetry={() => void tutors.refetch()} />
      ) : tutors.data.items.length === 0 ? (
        <EmptyList title={t(`tutors.empty.${filter}`)} />
      ) : (
        <>
          {/* Wide screens: a table the team can scan. */}
          <div className={`${CARD} hidden overflow-x-auto md:block`}>
            <table className="w-full text-left" aria-busy={tutors.isFetching}>
              <thead className={TABLE_HEAD}>
                <tr>
                  <th scope="col">{t('tutors.columns.tutor')}</th>
                  <th scope="col">{t('tutors.columns.joined')}</th>
                  <th scope="col">{t('tutors.columns.courses')}</th>
                  <th scope="col">{t('tutors.columns.qualifications')}</th>
                  <th scope="col">{t('tutors.columns.status')}</th>
                  <th scope="col">
                    <span className="sr-only">{t('list.actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody className={TABLE_BODY}>
                {tutors.data.items.map((tutor) => (
                  <tr key={tutor.id}>
                    <td>
                      <span className="flex items-center gap-3">
                        <TutorAvatar name={tutor.fullName} photoUrl={null} size="xsm" />
                        <span className="flex min-w-0 flex-col">
                          <span className="font-medium break-words">{tutor.fullName}</span>
                          <span className="text-[0.8125rem] break-all text-text-muted">
                            {tutor.email}
                          </span>
                        </span>
                      </span>
                    </td>
                    <td>{joined(tutor)}</td>
                    <td data-numeric>{tutor.courseCount}</td>
                    <td>
                      <Qualifications tutor={tutor} />
                    </td>
                    <td>
                      <TutorStatus status={tutor.approvalStatus} />
                    </td>
                    <td className="text-right">{open(tutor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Phones: one row per tutor. */}
          <ul className={`${ROWS} md:hidden`}>
            {tutors.data.items.map((tutor) => (
              <li key={tutor.id} className="flex flex-col gap-3 p-4">
                <span className="flex items-center gap-3">
                  <TutorAvatar name={tutor.fullName} photoUrl={null} size="xsm" />
                  <span className="flex min-w-0 flex-col">
                    <span className="font-medium break-words">{tutor.fullName}</span>
                    <span className="text-sm break-all text-text-muted">{tutor.email}</span>
                  </span>
                </span>
                <span className="text-sm text-text-muted">
                  {[
                    t('tutor.joined', { date: day(tutor.createdAt) }),
                    `${t('tutors.columns.courses')}: ${String(tutor.courseCount)}`,
                    tutor.pendingQualificationCount > 0
                      ? t('tutors.toVerify', { count: tutor.pendingQualificationCount })
                      : null,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </span>
                <span className="flex items-center justify-between gap-3">
                  <TutorStatus status={tutor.approvalStatus} />
                  {open(tutor)}
                </span>
              </li>
            ))}
          </ul>
          <Pager pathname={routes.tutors} query={{ status: filter }} meta={tutors.data.meta} />
        </>
      )}
    </PageContainer>
  );
}
