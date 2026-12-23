'use client';

import { unwrap, type BackofficeTutorDto, type QualificationDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, FileText, GraduationCap, X } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { QualificationStatusBadge } from '@/components/common/status-badges';
import { queryKeys } from '@/lib/query-keys';

type Verdict = 'VERIFIED' | 'REJECTED';

function fileSize(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
}

/**
 * One qualification with its private documents, and the team's verdict:
 * verified (students see a "checked" mark) or not verified.
 */
export function QualificationCard({
  tutorId,
  qualification,
}: {
  tutorId: string;
  qualification: QualificationDto;
}) {
  const t = useTranslations('admin.tutor.qualification');
  const tt = useTranslations('tutor');
  const tq = useTranslations('qualifications.types');
  const tc = useTranslations('common');
  const format = useFormatter();
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const [confirmReject, setConfirmReject] = useState(false);

  const verdict = useMutation({
    mutationFn: async (status: Verdict) =>
      unwrap(
        await api.PUT('/api/v1/backoffice/qualifications/{qualificationId}/verification', {
          params: { path: { qualificationId: Number(qualification.id) } },
          body: { status },
        }),
      ),
    onSuccess: (next, status) => {
      queryClient.setQueryData<BackofficeTutorDto>(queryKeys.tutor(tutorId), (tutor) =>
        tutor
          ? {
              ...tutor,
              qualifications: tutor.qualifications.map((item) =>
                item.id === next.id ? next : item,
              ),
            }
          : tutor,
      );
      // The "to verify" counts on the tutor list and the dashboard change too.
      void queryClient.invalidateQueries({ queryKey: queryKeys.tutors });
      setConfirmReject(false);
      toast.success(status === 'VERIFIED' ? t('verified') : t('rejected'));
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });

  const q = qualification;
  const years = q.isCurrentlyStudying
    ? tt('currentlyStudying')
    : q.endYear && q.endYear !== q.startYear
      ? tt('years', { start: q.startYear, end: q.endYear })
      : String(q.startYear);
  const headingId = `qualification-${q.id}`;

  return (
    <article
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-control border border-border p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <GraduationCap aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="flex min-w-0 flex-col">
            <h3 id={headingId} className="font-semibold break-words">
              {q.title}
              {q.fieldOfStudy ? ` · ${q.fieldOfStudy}` : ''}
            </h3>
            <p className="text-sm text-text-muted">
              {tq(q.qualificationType)} · {q.institution} · {years}
            </p>
          </div>
        </div>
        <QualificationStatusBadge status={q.verificationStatus} />
      </div>
      {q.description ? <p className="text-sm whitespace-pre-line">{q.description}</p> : null}

      <div className="flex flex-col gap-1.5">
        <h4 className="text-sm font-medium text-text-muted">{t('documents')}</h4>
        {q.documents.length === 0 ? (
          <p className="text-sm text-text-muted">{t('noDocuments')}</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {q.documents.map((doc) => (
              <li key={doc.id}>
                <a
                  href={doc.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline"
                >
                  <FileText aria-hidden="true" className="size-4 shrink-0" />
                  <span className="break-all">{doc.fileName}</span>
                  <span className="text-sm font-normal text-text-muted" data-numeric>
                    {fileSize(doc.sizeBytes)}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        {q.verificationStatus === 'VERIFIED' && q.verifiedAt ? (
          <span className="mr-auto inline-flex items-center gap-1.5 text-sm text-success">
            <BadgeCheck aria-hidden="true" className="size-4" />
            {t('verifiedOn', {
              date: format.dateTime(new Date(q.verifiedAt), { dateStyle: 'medium' }),
            })}
          </span>
        ) : (
          <span className="mr-auto" />
        )}
        {q.verificationStatus !== 'REJECTED' ? (
          <Button
            variant="ghost"

            disabled={verdict.isPending}
            onClick={() => {
              setConfirmReject(true);
            }}
          >
            <X aria-hidden="true" className="size-4" />
            {t('reject')}
          </Button>
        ) : null}
        {q.verificationStatus !== 'VERIFIED' ? (
          <Button
            loading={verdict.isPending && verdict.variables === 'VERIFIED'}
            disabled={verdict.isPending}
            onClick={() => {
              verdict.mutate('VERIFIED');
            }}
          >
            <BadgeCheck aria-hidden="true" className="size-4" />
            {t('verify')}
          </Button>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmReject}
        onOpenChange={setConfirmReject}
        title={t('rejectTitle')}
        description={t('rejectText')}
        confirmLabel={t('reject')}
        cancelLabel={tc('cancel')}
        tone="danger"
        loading={verdict.isPending}
        onConfirm={() => {
          verdict.mutate('REJECTED');
        }}
      />
    </article>
  );
}
