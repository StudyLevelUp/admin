'use client';

import type { CurriculumDto, TutorLessonSummaryDto } from '@/api/core';
import { splitClock } from '@/shared/lib/format';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { Dialog, DialogContent, DialogTitle } from '@/ui/components/dialog';
import { Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { VideoPlayer } from './video-player';

function duration(seconds: number | null): string | null {
  if (seconds === null) return null;
  const { minutes, seconds: secs } = splitClock(seconds);
  return `${minutes}:${secs}`;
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
  const playable = Boolean(lesson.videoId) && lesson.videoStatus === 'READY';
  const extras = [
    lesson.quizCount > 0 ? t('quizzes', { count: lesson.quizCount }) : null,
    lesson.pastPaperQuestionCount > 0
      ? t('questions', { count: lesson.pastPaperQuestionCount })
      : null,
    lesson.attachmentCount > 0 ? t('files', { count: lesson.attachmentCount }) : null,
  ].filter(Boolean);
  const time = duration(lesson.durationSeconds);
  const status = lesson.videoStatus as 'UPLOADING' | 'PROCESSING' | 'READY' | 'FAILED' | null;

  return (
    <li className="flex items-center gap-3 py-2.5">
      {playable ? (
        <Button
          variant="secondary"
          size="icon"
          aria-label={t('play', { title: lesson.title })}
          onClick={() => {
            onPlay(lesson);
          }}
        >
          <Play aria-hidden="true" className="size-4 fill-current" />
        </Button>
      ) : (
        <span className="inline-flex size-11 shrink-0 items-center justify-center md:size-10" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-medium break-words">{lesson.title}</span>
          {lesson.isFreePreview ? <Badge tone="accent">{t('free')}</Badge> : null}
          {lesson.visibility === 'DRAFT' ? <Badge>{t('draft')}</Badge> : null}
        </span>
        <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-text-muted">
          {status === null ? (
            <span>{t('noVideo')}</span>
          ) : status !== 'READY' ? (
            <span className={status === 'FAILED' ? 'text-danger' : undefined}>{tv(status)}</span>
          ) : null}
          {time ? <span data-numeric>{time}</span> : null}
          {extras.map((extra) => (
            <span key={extra}>{extra}</span>
          ))}
        </span>
      </div>
    </li>
  );
}

/** Units, subunits and lessons as the tutor built them; processed videos play in place. */
export function CurriculumView({ curriculum }: { curriculum: CurriculumDto }) {
  const t = useTranslations('admin.review');
  const tc = useTranslations('common');
  const [playing, setPlaying] = useState<TutorLessonSummaryDto | null>(null);
  const lessonCount = curriculum.units.reduce(
    (sum, unit) => sum + unit.subunits.reduce((n, sub) => n + sub.lessons.length, 0),
    0,
  );
  if (lessonCount === 0) return <p className="text-text-muted">{t('curriculum.empty')}</p>;

  return (
    <>
      <p className="text-sm text-text-muted">{t('curriculum.lessons', { count: lessonCount })}</p>
      <ol className="flex flex-col gap-5">
        {curriculum.units.map((unit) => (
          <li key={unit.id} className="flex flex-col gap-3">
            <h3 className="font-semibold">
              <span className="text-text-muted" data-numeric>
                {unit.position}.
              </span>{' '}
              {unit.title}
            </h3>
            <ol className="flex flex-col gap-3 border-l-2 border-border pl-4">
              {unit.subunits.map((subunit) => (
                <li key={subunit.id} className="flex flex-col">
                  <h4 className="text-sm font-medium text-text-muted">{subunit.title}</h4>
                  <ul className="flex flex-col divide-y divide-border">
                    {subunit.lessons.map((lesson) => (
                      <LessonRow key={lesson.id} lesson={lesson} onPlay={setPlaying} />
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
      <Dialog
        open={playing !== null}
        onOpenChange={(open) => {
          if (!open) setPlaying(null);
        }}
      >
        <DialogContent closeLabel={tc('close')} className="max-w-3xl">
          <DialogTitle>{playing?.title}</DialogTitle>
          {playing?.videoId ? (
            <VideoPlayer videoId={playing.videoId} label={t('player.label')} />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
