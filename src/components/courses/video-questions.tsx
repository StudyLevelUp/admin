'use client';

import { unwrap } from '@/api/core';
import { useApi } from '@/api/core/react';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/ui/components/button';
import { Spinner } from '@/ui/components/spinner';
import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';

const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, '0')}`;

/** What the lesson's video asks the student, and the right answers, for the review. */
export function VideoQuestions({ lessonId }: { lessonId: string }) {
  const t = useTranslations('admin.review.videoQuestions');
  const tc = useTranslations('common');
  const api = useApi();
  const query = useQuery({
    queryKey: queryKeys.videoQuestions(lessonId),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/backoffice/lessons/{lessonId}/video-questions', {
          params: { path: { lessonId: Number(lessonId) } },
        }),
      ),
  });

  return (
    <section aria-labelledby="video-questions" className="mt-5 flex flex-col gap-2">
      <h3 id="video-questions" className="text-base font-semibold">
        {t('title')}
      </h3>
      {query.isPending ? (
        <div role="status" aria-label={tc('loading')}>
          <Spinner className="size-5" />
        </div>
      ) : query.isError ? (
        <div className="flex flex-wrap items-center gap-3">
          <p>{t('loadError')}</p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            {tc('retry')}
          </Button>
        </div>
      ) : (
        <ol className="flex flex-col divide-y divide-border">
          {query.data.questions.map((question) => (
            <li key={question.id} className="flex gap-4 py-3 text-ui">
              <span className="w-12 shrink-0 font-mono text-[0.8125rem] leading-6">
                {clock(question.startSeconds)}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <p className="font-medium break-words whitespace-pre-line">
                  {question.questionText}
                </p>
                <ul className="flex flex-col gap-1">
                  {question.options.map((option) => (
                    <li key={option.id} className="flex items-start gap-2">
                      <span className="flex size-6 shrink-0 items-center justify-center">
                        {option.isCorrect ? (
                          <Check aria-hidden="true" className="size-4" strokeWidth={3} />
                        ) : null}
                      </span>
                      <span className={option.isCorrect ? 'font-medium' : 'text-text-muted'}>
                        {option.optionText}
                        {option.isCorrect ? <span className="sr-only"> ({t('right')})</span> : null}
                      </span>
                    </li>
                  ))}
                </ul>
                {question.explanation ? (
                  <p className="whitespace-pre-line text-text-muted">{question.explanation}</p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
