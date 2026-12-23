import type {
  CourseReportDto,
  QualificationDto,
  TutorCourseDto,
  TutorProfileDto,
} from '@/api/core';
import { Badge } from '@/ui/components/badge';
import { useTranslations } from 'next-intl';

type Tone = 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'danger';

const TUTOR_TONE: Record<TutorProfileDto['approvalStatus'], Tone> = {
  PENDING: 'warning',
  APPROVED: 'success',
  SUSPENDED: 'danger',
};

const COURSE_TONE: Record<TutorCourseDto['status'], Tone> = {
  DRAFT: 'neutral',
  SUBMITTED: 'primary',
  CHANGES_REQUESTED: 'warning',
  PUBLISHED: 'success',
  UNPUBLISHED: 'neutral',
};

const QUALIFICATION_TONE: Record<QualificationDto['verificationStatus'], Tone> = {
  UNVERIFIED: 'neutral',
  PENDING: 'warning',
  VERIFIED: 'success',
  REJECTED: 'danger',
};

const REPORT_TONE: Record<CourseReportDto['status'], Tone> = {
  OPEN: 'warning',
  IN_REVIEW: 'primary',
  RESOLVED: 'success',
  DISMISSED: 'neutral',
};

export function TutorStatusBadge({ status }: { status: TutorProfileDto['approvalStatus'] }) {
  const t = useTranslations('admin.tutorStatus');
  return <Badge tone={TUTOR_TONE[status]}>{t(status)}</Badge>;
}

export function CourseStatusBadge({ status }: { status: TutorCourseDto['status'] }) {
  const t = useTranslations('courseStatus');
  return <Badge tone={COURSE_TONE[status]}>{t(status)}</Badge>;
}

export function QualificationStatusBadge({
  status,
}: {
  status: QualificationDto['verificationStatus'];
}) {
  const t = useTranslations('admin.tutor.qualification.status');
  return <Badge tone={QUALIFICATION_TONE[status]}>{t(status)}</Badge>;
}

export function ReportStatusBadge({ status }: { status: CourseReportDto['status'] }) {
  const t = useTranslations('reports.status');
  return <Badge tone={REPORT_TONE[status]}>{t(status)}</Badge>;
}
