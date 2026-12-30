'use client';

import { unwrap, type BackofficeCourseDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { FormAlert } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import { FieldMessage, Label, RadioOption, Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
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
          return (
            <RadioOption
              key={option}
              name="decision"
              value={option}
              checked={decision === option}
              disabled={blocked}
              onChange={() => {
                setDecision(option);
                setCommentError(null);
              }}
              label={t(`options.${option}.label`)}
              hint={blocked ? t('notReady') : hint(option)}
              className="rounded-control border border-border px-3.5 py-3 transition-colors hover:border-border-strong has-[:checked]:border-text"
            />
          );
        })}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={commentId}>{t('comment')}</Label>
        <Textarea
          id={commentId}
          rows={4}
          maxLength={COMMENT_MAX}
          placeholder={t('commentExample')}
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
        {commentError ? (
          <FieldMessage id={`${commentId}-error`} tone="error">
            {commentError}
          </FieldMessage>
        ) : null}
        <FieldMessage id={`${commentId}-hint`}>{t('commentHint')}</FieldMessage>
      </div>

      <Button
        type="submit"
        variant={decision === 'REJECTED' ? 'danger' : 'highlight'}
        disabled={!decision}
        loading={send.isPending}
        fullWidth
      >
        {t('submit')}
      </Button>
    </form>
  );
}
