import type {
  BackofficeOrderDto,
  CourseReportDto,
  QualificationDto,
  TutorCourseDto,
  TutorProfileDto,
} from '@/api/core';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { StatusDot, type DotTone } from './section';

const TUTOR: Record<TutorProfileDto['approvalStatus'], DotTone> = {
  PENDING: 'waiting',
  APPROVED: 'success',
  SUSPENDED: 'neutral',
};
const COURSE: Record<TutorCourseDto['status'], DotTone> = {
  DRAFT: 'neutral',
  SUBMITTED: 'waiting',
  CHANGES_REQUESTED: 'waiting',
  PUBLISHED: 'success',
  UNPUBLISHED: 'neutral',
};
const QUALIFICATION: Record<QualificationDto['verificationStatus'], DotTone> = {
  UNVERIFIED: 'neutral',
  PENDING: 'waiting',
  VERIFIED: 'success',
  REJECTED: 'danger',
};
const REPORT: Record<CourseReportDto['status'], DotTone> = {
  OPEN: 'waiting',
  IN_REVIEW: 'ink',
  RESOLVED: 'success',
  DISMISSED: 'neutral',
};
const ORDER: Record<BackofficeOrderDto['status'], DotTone> = {
  PENDING: 'waiting',
  PAID: 'success',
  FAILED: 'danger',
  CANCELLED: 'neutral',
  REFUNDED: 'neutral',
};

export function TutorStatus({ status }: { status: TutorProfileDto['approvalStatus'] }) {
  const t = useTranslations('admin.tutorStatus');
  return <StatusDot tone={TUTOR[status]}>{t(status)}</StatusDot>;
}

export function CourseStatus({ status }: { status: TutorCourseDto['status'] }) {
  const t = useTranslations('courseStatus');
  return <StatusDot tone={COURSE[status]}>{t(status)}</StatusDot>;
}

export function QualificationStatus({
  status,
}: {
  status: QualificationDto['verificationStatus'];
}) {
  const t = useTranslations('admin.tutor.qualification.status');
  return <StatusDot tone={QUALIFICATION[status]}>{t(status)}</StatusDot>;
}

export function ReportStatus({ status }: { status: CourseReportDto['status'] }) {
  const t = useTranslations('reports.status');
  return <StatusDot tone={REPORT[status]}>{t(status)}</StatusDot>;
}

export function OrderStatus({
  status,
  note,
}: {
  status: BackofficeOrderDto['status'];
  note?: ReactNode;
}) {
  const t = useTranslations('admin.orders.status');
  return (
    <StatusDot tone={ORDER[status]} note={note}>
      {t(status)}
    </StatusDot>
  );
}
