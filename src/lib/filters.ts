/**
 * The filters of each list, shared by the server pages (which read `?status=`)
 * and the client lists. Kept out of the 'use client' query module on purpose.
 */
export const TUTOR_FILTERS = ['PENDING', 'APPROVED', 'SUSPENDED', 'ALL'] as const;
export type TutorFilter = (typeof TUTOR_FILTERS)[number];

export const REPORT_FILTERS = ['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED', 'ALL'] as const;
export type ReportFilter = (typeof REPORT_FILTERS)[number];

export const REVIEW_FILTERS = ['visible', 'hidden', 'all'] as const;
export type ReviewFilter = (typeof REVIEW_FILTERS)[number];

export const FEEDBACK_FILTERS = ['ALL', 'STUDENT', 'TUTOR'] as const;
export type FeedbackFilter = (typeof FEEDBACK_FILTERS)[number];
