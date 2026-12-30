'use client';

import { isApiError, type BackofficeCourseDto } from '@/api/core';
import { subjectName } from '@/shared/lib/format';
import { Link } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { CircleX, FileText } from 'lucide-react';
import Image from 'next/image';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useCourseReview } from '@/components/admin-queries';
import { NotFoundContent } from '@/components/common/not-found-content';
import { ListSkeleton, LoadError } from '@/components/common/query-states';
import { EmptyCard, Fact, Section, SideCard, TEXT_LINK } from '@/components/common/section';
import { CourseStatus, TutorStatus } from '@/components/common/status';
import { StatusMark } from '@/components/common/status-mark';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { routes } from '@/lib/routes';
import { useDates } from '@/lib/use-dates';
import { CurriculumView, useCurriculumSummary } from './curriculum-view';
import { DecisionPanel } from './decision-panel';
import { VideoPlayer } from './video-player';

type Course = BackofficeCourseDto['course'];

/** What students see first: the preview video, or why there is none. */
function Preview({ course }: { course: Course }) {
  const t = useTranslations('admin.review');
  const tv = useTranslations('upload.video.status');
  if (course.previewVideo?.status === 'READY') {
    return <VideoPlayer videoId={course.previewVideo.id} label={t('fields.preview')} />;
  }
  return (
    <EmptyCard
      title={
        course.previewVideo
          ? t('previewNotReady', { status: tv(course.previewVideo.status) })
          : t('noPreview')
      }
    />
  );
}

function Readiness({ readiness }: { readiness: BackofficeCourseDto['readiness'] }) {
  const t = useTranslations('admin.review');
  const tl = useTranslations('publishing.checklist.labels');
  return (
    <ul className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
      {readiness.items.map((item) => (
        <li key={item.key} className="flex items-center gap-2.5 text-ui">
          {item.passed ? (
            <StatusMark state="done" />
          ) : (
            <CircleX aria-hidden="true" className="size-5 shrink-0 text-danger" />
          )}
          <span className={item.passed ? undefined : 'font-medium'}>{tl(item.key)}</span>
          <span className="sr-only">{item.passed ? t('passed') : t('notPassed')}</span>
        </li>
      ))}
    </ul>
  );
}

function Details({ course }: { course: Course }) {
  const t = useTranslations('admin.review');
  const tm = useTranslations('medium');
  const ts = useTranslations('stream');
  const tp = useTranslations('courseEditor.ppq.modes');
  const locale = useLocale();
  const format = useFormatter();
  const none = <span className="text-text-muted">{t('none')}</span>;

  return (
    <dl className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
        <Fact label={t('fields.subject')}>{subjectName(course.subject, locale)}</Fact>
        <Fact label={t('fields.medium')}>{tm(course.medium)}</Fact>
        <Fact label={t('fields.stream')}>{ts(course.targetStream)}</Fact>
        <Fact label={t('fields.examYear')}>{course.targetExamYear ?? none}</Fact>
        <Fact label={t('fields.ppqMode')}>{tp(course.ppqDisplayMode)}</Fact>
        <Fact label={t('fields.questionDocument')}>
          {course.questionDocument ? (
            <a
              href={course.questionDocument.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${TEXT_LINK} inline-flex items-center gap-1.5`}
            >
              <FileText aria-hidden="true" className="size-4 shrink-0" />
              <span className="break-all">{course.questionDocument.fileName}</span>
            </a>
          ) : (
            none
          )}
        </Fact>
        <Fact label={t('fields.students')}>
          <span data-numeric>{format.number(course.enrolmentCount)}</span>
        </Fact>
        <Fact label={t('fields.rating')}>
          {course.ratingCount > 0 ? (
            <span data-numeric>
              {t('ratingValue', {
                rating: format.number(course.averageRating, { maximumFractionDigits: 1 }),
                count: course.ratingCount,
              })}
            </span>
          ) : (
            <span className="text-text-muted">{t('noRating')}</span>
          )}
        </Fact>
        <Fact label={t('fields.thumbnail')}>
          {course.thumbnailUrl ? (
            <span className="relative mt-1 block aspect-video max-w-40 overflow-hidden rounded-inner border border-border bg-surface-muted">
              <Image
                src={course.thumbnailUrl}
                alt=""
                fill
                sizes="160px"
                unoptimized
                loading="eager"
                className="object-cover"
              />
            </span>
          ) : (
            none
          )}
        </Fact>
      </div>
      <Fact label={t('fields.shortDescription')}>{course.shortDescription ?? none}</Fact>
      <Fact label={t('fields.fullDescription')}>
        {course.fullDescription ? (
          <span className="whitespace-pre-line">{course.fullDescription}</span>
        ) : (
          none
        )}
      </Fact>
      <Fact label={t('fields.outcomes')}>
        {course.learningOutcomes.length > 0 ? (
          <ul className="list-disc space-y-1 pl-5">
            {course.learningOutcomes.map((outcome) => (
              <li key={outcome}>{outcome}</li>
            ))}
          </ul>
        ) : (
          none
        )}
      </Fact>
    </dl>
  );
}

function History({ submissions }: { submissions: BackofficeCourseDto['submissions'] }) {
  const t = useTranslations('admin.review.history');
  const { day } = useDates();
  if (submissions.length === 0) return <p className="text-text-muted">{t('empty')}</p>;
  const newestFirst = [...submissions].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  return (
    <ol className="flex flex-col gap-4">
      {newestFirst.map((submission) => (
        <li
          key={submission.id}
          className={cn(
            'flex flex-col gap-0.5 border-l-[3px] pl-3',
            submission.decision ? 'border-border' : 'border-highlight',
          )}
        >
          <span className="font-medium">
            {submission.decision && submission.decidedAt
              ? t('decided', {
                  decision: t(`decision.${submission.decision}`),
                  date: day(submission.decidedAt),
                })
              : t('pending')}
          </span>
          <span className="text-sm text-text-muted">
            {t('submitted', { date: day(submission.submittedAt) })}
          </span>
          {submission.reviewerComment ? (
            <p className="mt-1 text-sm break-words whitespace-pre-line">
              {submission.reviewerComment}
            </p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

/** A course under review: the decision beside everything it is based on. */
export function CourseReview({ courseId }: { courseId: string }) {
  const t = useTranslations('admin.review');
  const tn = useTranslations('admin.shell.nav');
  const query = useCourseReview(courseId);
  const summary = useCurriculumSummary(query.data?.curriculum);

  if (query.isPending) {
    return (
      <PageContainer>
        <ListSkeleton rows={2} height="h-64" />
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

  const data = query.data;
  const { course, tutor, readiness } = data;
  const passed = readiness.items.filter((item) => item.passed).length;
  const waiting = course.status === 'SUBMITTED';
  return (
    <PageContainer>
      <PageHeader
        parent={{ href: routes.courses, label: tn('courses') }}
        title={course.title}
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              {t.rich(waiting ? (course.publishedAt ? 'updateBy' : 'newBy') : 'by', {
                name: tutor.displayName,
                link: (chunks) => (
                  <Link href={routes.tutor(tutor.id)} className={TEXT_LINK}>
                    {chunks}
                  </Link>
                ),
              })}
            </span>
            {waiting ? null : <CourseStatus status={course.status} />}
            {tutor.approvalStatus !== 'APPROVED' ? (
              <span className="inline-flex items-center gap-2">
                {t('tutorIs')} <TutorStatus status={tutor.approvalStatus} />
              </span>
            ) : null}
          </span>
        }
      />
      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_23.5rem]">
        <div className="flex min-w-0 flex-col gap-8">
          <Preview course={course} />
          <Section
            id="review-readiness"
            title={t('sections.readiness')}
            aside={t('passedOf', { passed, count: readiness.items.length })}
          >
            <Readiness readiness={readiness} />
          </Section>
          <Section id="review-details" title={t('sections.details')}>
            <Details course={course} />
          </Section>
          <Section id="review-curriculum" title={t('sections.curriculum')} aside={summary}>
            <CurriculumView curriculum={data.curriculum} />
          </Section>
        </div>
        <div className="flex flex-col gap-4 lg:sticky lg:top-6">
          <SideCard id="review-decision" title={t('sections.decision')}>
            <DecisionPanel key={course.status} data={data} />
          </SideCard>
          <SideCard id="review-history" title={t('sections.history')}>
            <History submissions={data.submissions} />
          </SideCard>
        </div>
      </div>
    </PageContainer>
  );
}
