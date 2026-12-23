'use client';

import type { BackofficeTutorSummaryDto } from '@/api/core';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { ChevronRight } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useTutorList } from '@/components/admin-queries';
import { FilterTabs } from '@/components/common/filter-tabs';
import { Pager } from '@/components/common/pager';
import { EmptyLine, ListSkeleton, LoadError } from '@/components/common/query-states';
import { TutorStatusBadge } from '@/components/common/status-badges';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { TUTOR_FILTERS, type TutorFilter } from '@/lib/filters';
import { routes } from '@/lib/routes';
import { InviteDialog } from './invite-dialog';

function Qualifications({ tutor }: { tutor: BackofficeTutorSummaryDto }) {
  const t = useTranslations('admin.tutors');
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span data-numeric>{tutor.qualificationCount}</span>
      {tutor.pendingQualificationCount > 0 ? (
        <Badge tone="warning">{t('toVerify', { count: tutor.pendingQualificationCount })}</Badge>
      ) : null}
    </span>
  );
}

/** Every tutor, filtered by approval status. Waiting tutors come oldest first. */
export function TutorList({ filter, page }: { filter: TutorFilter; page: number }) {
  const t = useTranslations('admin');
  const format = useFormatter();
  const tutors = useTutorList(filter, page);
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: 'medium' });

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
        tabs={TUTOR_FILTERS.map((value) => ({ value, label: t(`tutors.tabs.${value}`) }))}
      />
      {tutors.isPending ? (
        <ListSkeleton />
      ) : tutors.isError ? (
        <LoadError title={t('list.loadError')} onRetry={() => void tutors.refetch()} />
      ) : tutors.data.items.length === 0 ? (
        <EmptyLine>{t(`tutors.empty.${filter}`)}</EmptyLine>
      ) : (
        <>
          {/* Wide screens: a table the team can scan. */}
          <div className="hidden overflow-hidden rounded-card border border-border bg-surface shadow-soft md:block">
            <table className="w-full text-left" aria-busy={tutors.isFetching}>
              <thead className="border-b border-border bg-surface-muted/60 text-sm text-text-muted">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    {t('tutors.columns.tutor')}
                  </th>
                  <th scope="col" className="px-3 py-3 font-medium">
                    {t('tutors.columns.joined')}
                  </th>
                  <th scope="col" className="px-3 py-3 font-medium">
                    {t('tutors.columns.courses')}
                  </th>
                  <th scope="col" className="px-3 py-3 font-medium">
                    {t('tutors.columns.qualifications')}
                  </th>
                  <th scope="col" className="px-3 py-3 font-medium">
                    {t('tutors.columns.status')}
                  </th>
                  <th scope="col" className="w-10">
                    <span className="sr-only">{t('tutors.open', { name: '' })}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {tutors.data.items.map((tutor) => (
                  <tr
                    key={tutor.id}
                    className="relative transition-colors hover:bg-surface-muted/50"
                  >
                    <td className="px-5 py-3.5">
                      {/* The name link covers the row, so the whole row opens the tutor. */}
                      <Link
                        href={routes.tutor(tutor.id)}
                        className="font-medium after:absolute after:inset-0 after:content-['']"
                      >
                        {tutor.fullName}
                      </Link>
                      <p className="text-sm break-all text-text-muted">{tutor.email}</p>
                    </td>
                    <td className="px-3 py-3.5 text-text-muted">{date(tutor.createdAt)}</td>
                    <td className="px-3 py-3.5" data-numeric>
                      {tutor.courseCount}
                    </td>
                    <td className="px-3 py-3.5">
                      <Qualifications tutor={tutor} />
                    </td>
                    <td className="px-3 py-3.5">
                      <TutorStatusBadge status={tutor.approvalStatus} />
                    </td>
                    <td className="pr-4">
                      <ChevronRight aria-hidden="true" className="size-4 text-text-muted" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Phones: one card per tutor. */}
          <ul className="flex flex-col gap-3 md:hidden">
            {tutors.data.items.map((tutor) => (
              <li key={tutor.id}>
                <Link
                  href={routes.tutor(tutor.id)}
                  className="flex flex-col gap-2 rounded-card border border-border bg-surface p-4 shadow-soft"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-medium">{tutor.fullName}</span>
                    <TutorStatusBadge status={tutor.approvalStatus} />
                  </span>
                  <span className="text-sm break-all text-text-muted">{tutor.email}</span>
                  <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-text-muted">
                    <span>{t('tutor.joined', { date: date(tutor.createdAt) })}</span>
                    <span>
                      {t('tutors.columns.courses')}: {tutor.courseCount}
                    </span>
                  </span>
                  {tutor.pendingQualificationCount > 0 ? (
                    <Badge tone="warning" className="self-start">
                      {t('tutors.toVerify', { count: tutor.pendingQualificationCount })}
                    </Badge>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
          <Pager
            pathname={routes.tutors}
            query={{ status: filter }}
            page={page}
            totalPages={tutors.data.meta.totalPages}
          />
        </>
      )}
    </PageContainer>
  );
}
