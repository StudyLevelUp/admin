'use client';

import { unwrap, type BackofficeTutorDto, type QualificationDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FileText } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { TEXT_LINK } from '@/components/common/section';
import { QualificationStatus } from '@/components/common/status';
import { queryKeys } from '@/lib/query-keys';
import { useDates } from '@/lib/use-dates';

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
  const { day } = useDates();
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
    <article aria-labelledby={headingId} className="flex flex-col gap-3 px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 id={headingId} className="font-medium break-words">
            {[q.title, q.fieldOfStudy].filter(Boolean).join(', ')}
          </h3>
          <p className="text-sm text-text-muted">
            {[tq(q.qualificationType), q.institution, years].join(', ')}
          </p>
        </div>
        <QualificationStatus status={q.verificationStatus} />
      </div>
      {q.description ? <p className="text-sm whitespace-pre-line">{q.description}</p> : null}
      {q.verificationStatus === 'VERIFIED' && q.verifiedAt ? (
        <p className="text-sm text-text-muted">{t('verifiedOn', { date: day(q.verifiedAt) })}</p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {q.documents.length === 0 ? (
          <p className="text-sm text-text-muted">{t('noDocuments')}</p>
        ) : (
          <ul aria-label={t('documents')} className="flex min-w-0 flex-wrap gap-x-4">
            {q.documents.map((doc) => (
              <li key={doc.id} className="flex min-h-10 items-center gap-2 text-sm">
                <FileText aria-hidden="true" className="size-4 shrink-0 text-text-muted" />
                <a
                  href={doc.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${TEXT_LINK} break-all`}
                >
                  {doc.fileName}
                </a>
                <span className="text-text-muted" data-numeric>
                  {fileSize(doc.sizeBytes)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="ml-auto flex gap-2">
          {q.verificationStatus !== 'REJECTED' ? (
            <Button
              variant="outline"
              disabled={verdict.isPending}
              onClick={() => {
                setConfirmReject(true);
              }}
            >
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
              {t('verify')}
            </Button>
          ) : null}
        </div>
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
