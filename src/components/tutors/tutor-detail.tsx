'use client';

import { isApiError, unwrap, type BackofficeTutorDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { subjectName } from '@/shared/lib/format';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useTutor } from '@/components/admin-queries';
import { NotFoundContent } from '@/components/common/not-found-content';
import { ListSkeleton, LoadError } from '@/components/common/query-states';
import {
  ActionBanner,
  EmptyCard,
  Fact,
  ROWS,
  Section,
  SideCard,
  TEXT_LINK,
} from '@/components/common/section';
import { CourseStatus, TutorStatus } from '@/components/common/status';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { queryKeys } from '@/lib/query-keys';
import { routes } from '@/lib/routes';
import { useDates } from '@/lib/use-dates';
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
      {profile.approvalStatus === 'APPROVED' ? (
        <Button
          variant="outline"
          onClick={() => {
            setConfirm('suspend');
          }}
        >
          {t('actions.suspend')}
        </Button>
      ) : (
        <Button
          onClick={() => {
            setConfirm('approve');
          }}
        >
          {approveLabel}
        </Button>
      )}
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

/** Everything the team needs to decide on a tutor (§8.6, T-QUA-07). */
export function TutorDetail({ tutorId }: { tutorId: string }) {
  const t = useTranslations('admin.tutor');
  const tn = useTranslations('admin.shell.nav');
  const tp = useTranslations('tutorProfile.platform');
  const locale = useLocale();
  const { day } = useDates();
  const query = useTutor(tutorId);

  if (query.isPending) {
    return (
      <PageContainer>
        <ListSkeleton rows={3} height="h-32" />
      </PageContainer>
    );
  }
  if (query.isError) {
    if (isApiError(query.error) && query.error.status === 404) return <NotFoundContent />;
    return (
      <PageContainer>
        <LoadError title={t('loadError')} onRetry={() => void query.refetch()} />
      </PageContainer>
    );
  }

  const { profile, qualifications, courses } = query.data;
  const pending = profile.approvalStatus === 'PENDING';
  const toCheck = qualifications.filter((item) => item.verificationStatus === 'PENDING').length;
  const notProvided = <span className="text-text-muted">{t('notProvided')}</span>;

  return (
    <PageContainer>
      <PageHeader
        parent={{ href: routes.tutors, label: tn('tutors') }}
        media={<TutorAvatar name={profile.fullName} photoUrl={profile.photoUrl} size="lg" />}
        title={profile.fullName}
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="break-all">{profile.email}</span>
            {pending ? null : <TutorStatus status={profile.approvalStatus} />}
            {profile.approvedAt ? (
              <span>{t('approvedOn', { date: day(profile.approvedAt) })}</span>
            ) : null}
          </span>
        }
        actions={pending ? null : <ApprovalActions tutor={query.data} />}
      />
      {pending ? (
        <ActionBanner
          title={t('waitingTitle')}
          text={t('waitingText', { name: profile.fullName })}
          action={<ApprovalActions tutor={query.data} />}
        />
      ) : null}

      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="flex min-w-0 flex-col gap-7">
          <Section
            id="tutor-qualifications"
            title={t('sections.qualifications')}
            aside={toCheck > 0 ? t('toCheck', { count: toCheck }) : null}
          >
            {qualifications.length === 0 ? (
              <EmptyCard title={t('noQualifications')} />
            ) : (
              <div className={ROWS}>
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
              <EmptyCard title={t('noCourses')} text={t('noCoursesText')} />
            ) : (
              <ul className={ROWS}>
                {courses.map((course) => (
                  <li key={course.id}>
                    <Link
                      href={routes.course(course.id)}
                      className="flex min-h-14 items-center gap-4 px-5 py-3 transition-colors hover:bg-surface-muted"
                    >
                      <span className="min-w-0 flex-1 font-medium break-words">{course.title}</span>
                      <CourseStatus status={course.status} />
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

        <SideCard id="tutor-profile" title={t('sections.profile')}>
          <dl className="flex flex-col gap-4">
            <Fact label={t('fields.displayName')}>{profile.displayName}</Fact>
            <Fact label={t('fields.contactEmail')}>
              {profile.contactEmail ? (
                <a href={`mailto:${profile.contactEmail}`} className={`${TEXT_LINK} break-all`}>
                  {profile.contactEmail}
                </a>
              ) : (
                notProvided
              )}
            </Fact>
            <Fact label={t('fields.subjects')}>
              {profile.subjects.length > 0
                ? profile.subjects.map((subject) => subjectName(subject, locale)).join(', ')
                : notProvided}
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
                <span className="flex flex-wrap gap-x-4">
                  {profile.socialLinks.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${TEXT_LINK} inline-flex min-h-8 items-center`}
                    >
                      {tp(link.platform)}
                    </a>
                  ))}
                </span>
              ) : (
                notProvided
              )}
            </Fact>
          </dl>
        </SideCard>
      </div>
    </PageContainer>
  );
}
