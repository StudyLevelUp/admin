'use client';

import type { CurriculumDto, TutorLessonSummaryDto } from '@/api/core';
import { splitClock } from '@/shared/lib/format';
import { Button } from '@/ui/components/button';
import { Dialog, DialogContent, DialogTitle } from '@/ui/components/dialog';
import { ChevronDown, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CARD, EmptyCard } from '@/components/common/section';
import { VideoPlayer } from './video-player';
import { VideoQuestions } from './video-questions';

function duration(seconds: number | null): string | null {
  if (seconds === null) return null;
  const { minutes, seconds: secs } = splitClock(seconds);
  return `${minutes}:${secs}`;
}

/** "2 units, 18 lessons, 7 h 20 min" for the section's heading. */
export function useCurriculumSummary(curriculum: CurriculumDto | undefined): string | null {
  const t = useTranslations('admin.review.curriculum');
  if (!curriculum) return null;
  const lessons = curriculum.units.flatMap((unit) => unit.subunits.flatMap((sub) => sub.lessons));
  if (lessons.length === 0) return null;
  const minutes = Math.round(
    lessons.reduce((sum, lesson) => sum + (lesson.durationSeconds ?? 0), 0) / 60,
  );
  return [
    t('units', { count: curriculum.units.length }),
    t('lessons', { count: lessons.length }),
    minutes >= 60
      ? t('hours', { hours: Math.floor(minutes / 60), minutes: minutes % 60 })
      : t('minutes', { minutes }),
  ].join(', ');
}

function LessonRow({
  lesson,
  onPlay,
}: {
  lesson: TutorLessonSummaryDto;
  onPlay: (lesson: TutorLessonSummaryDto) => void;
}) {
  const t = useTranslations('admin.review.curriculum');
  const tv = useTranslations('upload.video.status');
  const status = lesson.videoStatus as 'UPLOADING' | 'PROCESSING' | 'READY' | 'FAILED' | null;
  const playable = Boolean(lesson.videoId) && status === 'READY';
  const extras = [
    lesson.isFreePreview ? t('free') : null,
    lesson.visibility === 'DRAFT' ? t('draft') : null,
    lesson.quizCount > 0 ? t('quizzes', { count: lesson.quizCount }) : null,
    lesson.videoQuestionCount > 0
      ? t('videoQuestions', { count: lesson.videoQuestionCount })
      : null,
    lesson.pastPaperQuestionCount > 0
      ? t('questions', { count: lesson.pastPaperQuestionCount })
      : null,
    lesson.attachmentCount > 0 ? t('files', { count: lesson.attachmentCount }) : null,
  ].filter(Boolean);

  return (
    <li className="flex items-center gap-3 py-2">
      <Button
        variant="secondary"
        size="icon"
        className="md:size-9 md:min-h-9"
        disabled={!playable}
        aria-label={t('play', { title: lesson.title })}
        onClick={() => {
          onPlay(lesson);
        }}
      >
        <Play aria-hidden="true" className="size-3.5 fill-current" />
      </Button>
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 text-ui">
        <span className="break-words">{lesson.title}</span>
        {extras.length > 0 ? (
          <span className="text-[0.8125rem] text-text-muted">{extras.join(', ')}</span>
        ) : null}
        {playable ? null : (
          <span className={`text-[0.8125rem] ${status === 'FAILED' ? 'text-danger' : ''}`}>
            {status && status !== 'READY' ? tv(status) : t('noVideo')}
          </span>
        )}
      </span>
      <span className="font-mono text-[0.8125rem] text-text-muted" data-numeric>
        {duration(lesson.durationSeconds)}
      </span>
    </li>
  );
}

/** Units and lessons as the tutor built them; the first unit is open. Ready videos play here. */
export function CurriculumView({ curriculum }: { curriculum: CurriculumDto }) {
  const t = useTranslations('admin.review');
  const tc = useTranslations('common');
  const [playing, setPlaying] = useState<TutorLessonSummaryDto | null>(null);
  const units = curriculum.units.map((unit) => ({
    ...unit,
    lessonCount: unit.subunits.reduce((sum, sub) => sum + sub.lessons.length, 0),
  }));
  if (units.every((unit) => unit.lessonCount === 0)) {
    return <EmptyCard title={t('curriculum.empty')} />;
  }

  return (
    <>
      {units.map((unit, index) => (
        <details key={unit.id} open={index === 0} className={`${CARD} group px-5`}>
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
            <h3 className="min-w-0 flex-1 text-base font-medium break-words">
              {t('curriculum.unit', { number: unit.position, title: unit.title })}
            </h3>
            <span className="text-sm text-text-muted">
              {t('curriculum.lessons', { count: unit.lessonCount })}
            </span>
            <ChevronDown
              aria-hidden="true"
              className="size-4 shrink-0 transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="flex flex-col gap-3 border-t border-border py-2">
            {unit.subunits.map((subunit) => (
              <div key={subunit.id}>
                <h4 className="pt-2 text-[0.8125rem] font-normal text-text-muted">
                  {subunit.title}
                </h4>
                <ul className="flex flex-col divide-y divide-border">
                  {subunit.lessons.map((lesson) => (
                    <LessonRow key={lesson.id} lesson={lesson} onPlay={setPlaying} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </details>
      ))}
      <Dialog
        open={playing !== null}
        onOpenChange={(open) => {
          if (!open) setPlaying(null);
        }}
      >
        <DialogContent
          closeLabel={tc('close')}
          aria-describedby={undefined}
          className="max-h-[92dvh] overflow-y-auto sm:max-w-3xl"
        >
          <DialogTitle className="mb-4 pr-10">{playing?.title}</DialogTitle>
          {playing?.videoId ? (
            <VideoPlayer videoId={playing.videoId} label={t('player.label')} />
          ) : null}
          {playing && playing.videoQuestionCount > 0 ? (
            <VideoQuestions lessonId={playing.id} />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
