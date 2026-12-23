'use client';

import { isApiError, unwrap, type BackofficeTutorDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { subjectName } from '@/shared/lib/format';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { Skeleton } from '@/ui/components/skeleton';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ChevronRight, ExternalLink, ShieldCheck, ShieldOff } from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useTutor } from '@/components/admin-queries';
import { NotFoundContent } from '@/components/common/not-found-content';
import { LoadError } from '@/components/common/query-states';
import { Fact, Section } from '@/components/common/section';
import { CourseStatusBadge, TutorStatusBadge } from '@/components/common/status-badges';
import { PageContainer } from '@/components/shell/page-header';
import { queryKeys } from '@/lib/query-keys';
import { routes } from '@/lib/routes';
import { QualificationCard } from './qualification-card';

type Action = 'approve' | 'suspend';

/** Approve, reinstate (approve again) or suspend, each behind a confirmation. */
function ApprovalActions({ tutor }: { tutor: BackofficeTutorDto }) {
  const t = useTranslations('admin.tutor');
  const tc = useTranslations('common');
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const [confirm, setConfirm] = useState<Action | null>(null);
  const { profile } = tutor;
  const name = profile.fullName;
  const reinstating = profile.approvalStatus === 'SUSPENDED';

  const change = useMutation({
    mutationFn: async (action: Action) => {
      const params = { params: { path: { tutorId: Number(profile.id) } } };
      return unwrap(
        action === 'approve'
          ? await api.POST('/api/v1/backoffice/tutors/{tutorId}/approve', params)
          : await api.POST('/api/v1/backoffice/tutors/{tutorId}/suspend', params),
      );
    },
    onSuccess: (next, action) => {
      queryClient.setQueryData(queryKeys.tutor(profile.id), next);
      void queryClient.invalidateQueries({ queryKey: queryKeys.tutors });
      void queryClient.invalidateQueries({ queryKey: queryKeys.submissions });
      setConfirm(null);
      toast.success(
        action === 'suspend'
          ? t('done.suspended', { name })
          : reinstating
            ? t('done.reinstated', { name })
            : t('done.approved', { name }),
      );
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });

  const approveLabel = reinstating ? t('actions.reinstate') : t('actions.approve');
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {profile.approvalStatus === 'APPROVED' ? (
          <Button
            variant="outline"
            onClick={() => {
              setConfirm('suspend');
            }}
          >
            <ShieldOff aria-hidden="true" className="size-4" />
            {t('actions.suspend')}
          </Button>
        ) : (
          <Button
            onClick={() => {
              setConfirm('approve');
            }}
          >
            <ShieldCheck aria-hidden="true" className="size-4" />
            {approveLabel}
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title={
          confirm === 'suspend'
            ? t('confirm.suspendTitle', { name })
            : reinstating
              ? t('confirm.reinstateTitle', { name })
              : t('confirm.approveTitle', { name })
        }
        description={
          confirm === 'suspend'
            ? t('confirm.suspendText')
            : reinstating
              ? t('confirm.reinstateText')
              : t('confirm.approveText')
        }
        confirmLabel={confirm === 'suspend' ? t('actions.suspend') : approveLabel}
        cancelLabel={tc('cancel')}
        tone={confirm === 'suspend' ? 'danger' : 'primary'}
        loading={change.isPending}
        onConfirm={() => {
          if (confirm) change.mutate(confirm);
        }}
      />
    </>
  );
}

function DetailSkeleton() {
  const tc = useTranslations('common');
  return (
    <PageContainer>
      <div role="status" aria-label={tc('loading')} className="flex flex-col gap-6">
        <Skeleton className="h-36 w-full rounded-card" />
        <Skeleton className="h-64 w-full rounded-card" />
        <Skeleton className="h-48 w-full rounded-card" />
      </div>
    </PageContainer>
  );
}

/** Everything the team needs to decide on a tutor (§8.6, T-QUA-07). */
export function TutorDetail({ tutorId }: { tutorId: string }) {
  const t = useTranslations('admin.tutor');
  const tp = useTranslations('tutorProfile.platform');
  const format = useFormatter();
  const locale = useLocale();
  const query = useTutor(tutorId);

  if (query.isPending) return <DetailSkeleton />;
  if (query.isError) {
    if (isApiError(query.error) && query.error.status === 404) return <NotFoundContent />;
    return (
      <PageContainer>
        <LoadError title={t('loadError')} onRetry={() => void query.refetch()} />
      </PageContainer>
    );
  }

  const { profile, qualifications, courses } = query.data;
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: 'medium' });
  const notProvided = <span className="text-text-muted">{t('notProvided')}</span>;

  return (
    <PageContainer>
      <Link
        href={routes.tutors}
        className="inline-flex min-h-10 items-center gap-1.5 self-start text-sm font-medium text-text-muted hover:text-text"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t('back')}
      </Link>

      <header className="flex flex-col gap-5 rounded-card border border-border bg-surface p-5 shadow-soft md:flex-row md:items-center md:p-6">
        <TutorAvatar name={profile.fullName} photoUrl={profile.photoUrl} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold break-words">{profile.fullName}</h1>
            <TutorStatusBadge status={profile.approvalStatus} />
          </div>
          <p className="break-all text-text-muted">{profile.email}</p>
          {profile.approvedAt ? (
            <p className="text-sm text-text-muted">
              {t('approvedOn', { date: date(profile.approvedAt) })}
            </p>
          ) : null}
        </div>
        <ApprovalActions tutor={query.data} />
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="flex min-w-0 flex-col gap-6">
          <Section id="tutor-qualifications" title={t('sections.qualifications')}>
            {qualifications.length === 0 ? (
              <p className="text-text-muted">{t('noQualifications')}</p>
            ) : (
              <div className="flex flex-col gap-3">
                {qualifications.map((qualification) => (
                  <QualificationCard
                    key={qualification.id}
                    tutorId={profile.id}
                    qualification={qualification}
                  />
                ))}
              </div>
            )}
          </Section>

          <Section id="tutor-courses" title={t('sections.courses')}>
            {courses.length === 0 ? (
              <p className="text-text-muted">{t('noCourses')}</p>
            ) : (
              <ul className="-mx-2 flex flex-col">
                {courses.map((course) => (
                  <li key={course.id}>
                    <Link
                      href={routes.course(course.id)}
                      className="flex min-h-12 items-center gap-3 rounded-control px-2 py-2 transition-colors hover:bg-surface-muted"
                    >
                      <span className="min-w-0 flex-1 font-medium break-words">{course.title}</span>
                      <CourseStatusBadge status={course.status} />
                      <ChevronRight
                        aria-hidden="true"
                        className="size-4 shrink-0 text-text-muted"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <Section id="tutor-profile" title={t('sections.profile')}>
          <dl className="flex flex-col gap-4">
            <Fact label={t('fields.displayName')}>{profile.displayName}</Fact>
            <Fact label={t('fields.contactEmail')}>
              {profile.contactEmail ? (
                <a
                  href={`mailto:${profile.contactEmail}`}
                  className="break-all text-primary underline-offset-4 hover:underline"
                >
                  {profile.contactEmail}
                </a>
              ) : (
                notProvided
              )}
            </Fact>
            <Fact label={t('fields.subjects')}>
              {profile.subjects.length > 0 ? (
                <span className="flex flex-wrap gap-1.5">
                  {profile.subjects.map((subject) => (
                    <Badge key={subject.id}>{subjectName(subject, locale)}</Badge>
                  ))}
                </span>
              ) : (
                notProvided
              )}
            </Fact>
            <Fact label={t('fields.experience')}>
              {profile.teachingExperienceYears !== null ? (
                <>
                  {t('experienceYears', { count: profile.teachingExperienceYears })}
                  {profile.teachingExperience ? (
                    <span className="mt-1 block text-sm whitespace-pre-line text-text-muted">
                      {profile.teachingExperience}
                    </span>
                  ) : null}
                </>
              ) : profile.teachingExperience ? (
                <span className="whitespace-pre-line">{profile.teachingExperience}</span>
              ) : (
                notProvided
              )}
            </Fact>
            <Fact label={t('fields.bio')}>
              {profile.bio ? (
                <span className="whitespace-pre-line">{profile.bio}</span>
              ) : (
                notProvided
              )}
            </Fact>
            <Fact label={t('fields.links')}>
              {profile.socialLinks.length > 0 ? (
                <ul className="flex flex-col gap-1">
                  {profile.socialLinks.map((link) => (
                    <li key={link.url}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center gap-1.5 text-primary underline-offset-4 hover:underline"
                      >
                        {tp(link.platform)}
                        <ExternalLink aria-hidden="true" className="size-3.5" />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                notProvided
              )}
            </Fact>
          </dl>
        </Section>
      </div>
    </PageContainer>
  );
}
