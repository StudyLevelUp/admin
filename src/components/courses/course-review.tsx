'use client';

import { isApiError, type BackofficeCourseDto } from '@/api/core';
import { subjectName } from '@/shared/lib/format';
import { Link } from '@/i18n/navigation';
import { Skeleton } from '@/ui/components/skeleton';
import { cn } from '@/ui/lib/utils';
import { ArrowLeft, CircleCheck, CircleX, FileText, Info, Star } from 'lucide-react';
import Image from 'next/image';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useCourseReview } from '@/components/admin-queries';
import { NotFoundContent } from '@/components/common/not-found-content';
import { LoadError } from '@/components/common/query-states';
import { Fact, Section } from '@/components/common/section';
import { CourseStatusBadge, TutorStatusBadge } from '@/components/common/status-badges';
import { PageContainer } from '@/components/shell/page-header';
import { routes } from '@/lib/routes';
import { CurriculumView } from './curriculum-view';
import { DecisionPanel } from './decision-panel';
import { VideoPlayer } from './video-player';

function Readiness({ readiness }: { readiness: BackofficeCourseDto['readiness'] }) {
  const t = useTranslations('admin.review');
  const tl = useTranslations('publishing.checklist.labels');
  const failed = readiness.items.filter((item) => !item.passed).length;
  return (
    <>
      <p className={cn('font-medium', failed === 0 ? 'text-success' : 'text-warning')}>
        {failed === 0 ? t('readinessPassed') : t('readinessFailed', { count: failed })}
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {readiness.items.map((item) => (
          <li key={item.key} className="flex items-center gap-2">
            {item.passed ? (
              <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
            ) : (
              <CircleX aria-hidden="true" className="size-5 shrink-0 text-danger" />
            )}
            <span>{tl(item.key)}</span>
            <span className="sr-only">
              {item.passed ? t('readinessPassed') : t('readinessFailed', { count: 1 })}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Details({ data }: { data: BackofficeCourseDto }) {
  const t = useTranslations('admin.review');
  const tm = useTranslations('medium');
  const ts = useTranslations('stream');
  const tp = useTranslations('courseEditor.ppq.modes');
  const tv = useTranslations('upload.video.status');
  const locale = useLocale();
  const format = useFormatter();
  const { course } = data;
  const none = <span className="text-text-muted">{t('none')}</span>;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm text-text-muted">{t('fields.thumbnail')}</span>
          {course.thumbnailUrl ? (
            <div className="relative aspect-video overflow-hidden rounded-control border border-border bg-surface-muted">
              <Image
                src={course.thumbnailUrl}
                alt=""
                fill
                sizes="(min-width: 768px) 360px, 100vw"
                unoptimized
                loading="eager"
                className="object-cover"
              />
            </div>
          ) : (
            none
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm text-text-muted">{t('fields.preview')}</span>
          {course.previewVideo?.status === 'READY' ? (
            <VideoPlayer videoId={course.previewVideo.id} label={t('fields.preview')} />
          ) : course.previewVideo ? (
            <p className="text-text-muted">
              {t('previewNotReady', { status: tv(course.previewVideo.status) })}
            </p>
          ) : (
            none
          )}
        </div>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Fact label={t('fields.subject')}>{subjectName(course.subject, locale)}</Fact>
        <Fact label={t('fields.medium')}>{tm(course.medium)}</Fact>
        <Fact label={t('fields.stream')}>{ts(course.targetStream)}</Fact>
        <Fact label={t('fields.examYear')}>{course.targetExamYear ?? none}</Fact>
        <Fact label={t('fields.ppqMode')}>{tp(course.ppqDisplayMode)}</Fact>
        <Fact label={t('fields.students')}>
          <span data-numeric>{format.number(course.enrolmentCount)}</span>
        </Fact>
        <Fact label={t('fields.rating')}>
          {course.ratingCount > 0 ? (
            <span className="inline-flex items-center gap-1" data-numeric>
              <Star aria-hidden="true" className="size-4 fill-accent text-accent" />
              {format.number(course.averageRating, { maximumFractionDigits: 1 })} (
              {format.number(course.ratingCount)})
            </span>
          ) : (
            <span className="text-text-muted">{t('noRating')}</span>
          )}
        </Fact>
        <Fact label={t('fields.questionDocument')}>
          {course.questionDocument ? (
            <a
              href={course.questionDocument.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-primary underline-offset-4 hover:underline"
            >
              <FileText aria-hidden="true" className="size-4 shrink-0" />
              <span className="break-all">{course.questionDocument.fileName}</span>
            </a>
          ) : (
            none
          )}
        </Fact>
      </dl>

      <dl className="flex flex-col gap-4">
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
    </div>
  );
}

function History({ submissions }: { submissions: BackofficeCourseDto['submissions'] }) {
  const t = useTranslations('admin.review.history');
  const format = useFormatter();
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: 'medium' });
  if (submissions.length === 0) return <p className="text-text-muted">{t('empty')}</p>;
  const newestFirst = [...submissions].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  return (
    <ol className="flex flex-col gap-4">
      {newestFirst.map((submission) => (
        <li key={submission.id} className="flex flex-col gap-1 border-l-2 border-border pl-3">
          <span className="text-sm text-text-muted">
            {t('submitted', { date: date(submission.submittedAt) })}
          </span>
          <span className="font-medium">
            {submission.decision && submission.decidedAt
              ? t('decided', {
                  decision: t(`decision.${submission.decision}`),
                  date: date(submission.decidedAt),
                })
              : t('pending')}
          </span>
          {submission.reviewerComment ? (
            <p className="rounded-control bg-surface-muted px-3 py-2 text-sm whitespace-pre-line">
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
  const tc = useTranslations('common');
  const query = useCourseReview(courseId);

  if (query.isPending) {
    return (
      <PageContainer>
        <div role="status" aria-label={tc('loading')} className="flex flex-col gap-6">
          <Skeleton className="h-28 w-full rounded-card" />
          <Skeleton className="h-96 w-full rounded-card" />
        </div>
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
  const { course, tutor } = data;
  return (
    <PageContainer>
      <Link
        href={routes.courses}
        className="inline-flex min-h-10 items-center gap-1.5 self-start text-sm font-medium text-text-muted hover:text-text"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t('back')}
      </Link>

      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold break-words md:text-3xl">{course.title}</h1>
          <CourseStatusBadge status={course.status} />
        </div>
        {course.status === 'SUBMITTED' && course.publishedAt ? (
          <p className="flex items-start gap-2 rounded-control bg-primary-soft px-3 py-2 text-primary-hover">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {t('update')}
          </p>
        ) : null}
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-text-muted">
          <span>
            {t('by', { name: tutor.displayName })} ·{' '}
            <Link
              href={routes.tutor(tutor.id)}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              {t('tutorProfile')}
            </Link>
          </span>
          {tutor.approvalStatus !== 'APPROVED' ? (
            <TutorStatusBadge status={tutor.approvalStatus} />
          ) : null}
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Section id="review-readiness" title={t('sections.readiness')}>
            <Readiness readiness={data.readiness} />
          </Section>
          <Section id="review-details" title={t('sections.details')}>
            <Details data={data} />
          </Section>
          <Section id="review-curriculum" title={t('sections.curriculum')}>
            <CurriculumView curriculum={data.curriculum} />
          </Section>
        </div>
        <div className="flex flex-col gap-6 lg:sticky lg:top-24">
          <Section id="review-decision" title={t('sections.decision')}>
            <DecisionPanel key={course.status} data={data} />
          </Section>
          <Section id="review-history" title={t('sections.history')}>
            <History submissions={data.submissions} />
          </Section>
        </div>
      </div>
    </PageContainer>
  );
}
