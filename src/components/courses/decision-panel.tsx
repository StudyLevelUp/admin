'use client';

import { unwrap, type BackofficeCourseDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { FormAlert } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import { FieldMessage, Label, Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { queryKeys } from '@/lib/query-keys';

const DECISIONS = ['APPROVED', 'CHANGES_REQUESTED', 'REJECTED'] as const;
type Decision = (typeof DECISIONS)[number];
const COMMENT_MAX = 2000;

/**
 * The team's decision on a submitted course. Every option says what happens
 * next; a comment is required unless approving (the API enforces the same).
 * Approving waits for a complete checklist, which the API checks again.
 */
export function DecisionPanel({ data }: { data: BackofficeCourseDto }) {
  const t = useTranslations('admin.review.decision');
  const tc = useTranslations('common');
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const commentId = useId();
  const { course, readiness } = data;
  const wasPublished = course.publishedAt !== null;
  const [decision, setDecision] = useState<Decision | null>(null);
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const send = useMutation({
    mutationFn: async (body: { decision: Decision; comment?: string }) =>
      unwrap(
        await api.POST('/api/v1/backoffice/courses/{courseId}/decision', {
          params: { path: { courseId: Number(course.id) } },
          body,
        }),
      ),
    onSuccess: (_course, body) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.course(course.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.submissions });
      toast.success(t(`done.${body.decision}`));
      setDecision(null);
      setComment('');
    },
    onError: (error) => {
      setFormError(errorMessage(error));
    },
  });

  if (course.status !== 'SUBMITTED') {
    return <p className="text-text-muted">{t('notPending')}</p>;
  }

  const hint = (option: Decision) =>
    option === 'CHANGES_REQUESTED'
      ? t('options.CHANGES_REQUESTED.hint')
      : wasPublished
        ? t(`options.${option}.hintUpdate`)
        : t(`options.${option}.hint`);
  const needsComment = decision !== null && decision !== 'APPROVED';

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!decision) return;
        setFormError(null);
        const text = comment.trim();
        if (needsComment && !text) {
          setCommentError(t('commentRequired'));
          document.getElementById(commentId)?.focus();
          return;
        }
        send.mutate({ decision, ...(text ? { comment: text } : {}) });
      }}
    >
      <FormAlert message={formError} />
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">{t('legend')}</legend>
        {DECISIONS.map((option) => {
          const blocked = option === 'APPROVED' && !readiness.ready;
          const selected = decision === option;
          return (
            <label
              key={option}
              className={cn(
                'flex cursor-pointer gap-3 rounded-control border p-3 transition-colors',
                selected
                  ? option === 'REJECTED'
                    ? 'border-danger bg-danger-soft/50'
                    : 'border-primary bg-primary-soft/50'
                  : 'border-border hover:border-border-strong',
                blocked && 'cursor-not-allowed opacity-60',
              )}
            >
              <input
                type="radio"
                name="decision"
                value={option}
                checked={selected}
                disabled={blocked}
                onChange={() => {
                  setDecision(option);
                  setCommentError(null);
                }}
                className="mt-1 size-4 shrink-0 accent-primary"
              />
              <span className="flex flex-col gap-0.5">
                <span className="font-medium">{t(`options.${option}.label`)}</span>
                <span className="text-sm text-text-muted">
                  {blocked ? t('notReady') : hint(option)}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>

      {decision ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={commentId}>
            {t('comment')}
            {needsComment ? null : (
              <span className="font-normal text-text-muted"> ({tc('optional')})</span>
            )}
          </Label>
          <Textarea
            id={commentId}
            rows={5}
            maxLength={COMMENT_MAX}
            value={comment}
            aria-invalid={commentError ? true : undefined}
            aria-describedby={
              commentError ? `${commentId}-hint ${commentId}-error` : `${commentId}-hint`
            }
            onChange={(event) => {
              setComment(event.target.value);
              if (commentError) setCommentError(null);
            }}
          />
          <p id={`${commentId}-hint`} className="text-sm text-text-muted">
            {t('commentHint')}
          </p>
          {commentError ? (
            <FieldMessage id={`${commentId}-error`} tone="error">
              {commentError}
            </FieldMessage>
          ) : null}
        </div>
      ) : null}

      <Button
        type="submit"
        variant={decision === 'REJECTED' ? 'danger' : 'primary'}
        disabled={!decision}
        loading={send.isPending}
        fullWidth
      >
        {t('submit')}
      </Button>
    </form>
  );
}
