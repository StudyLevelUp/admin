'use client';

import { unwrap } from '@/api/core';
import { useApi } from '@/api/core/react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { FeedbackFilter, ReportFilter, ReviewFilter, TutorFilter } from '@/lib/filters';
import { queryKeys } from '@/lib/query-keys';

export const PAGE_SIZE = 20;
/** The API's largest page: enough to add up qualifications across a pilot's tutors. */
const MAX_PAGE_SIZE = 100;

/** Lists always show what the team just changed, so they are never served stale. */
const listOptions = { placeholderData: keepPreviousData, staleTime: 0 } as const;

export function useTutorList(filter: TutorFilter, page: number, pageSize = PAGE_SIZE) {
  const api = useApi();
  return useQuery({
    queryKey: [...queryKeys.tutors, { filter, page, pageSize }],
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/backoffice/tutors', {
          params: {
            query: { page, pageSize, ...(filter === 'ALL' ? {} : { approvalStatus: filter }) },
          },
        }),
      ),
    ...listOptions,
  });
}

/** One tutor in full. `null` reads nothing (the breadcrumb on other pages). */
export function useTutor(tutorId: string | null) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.tutor(tutorId ?? ''),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/backoffice/tutors/{tutorId}', {
          params: { path: { tutorId: Number(tutorId) } },
        }),
      ),
    enabled: tutorId !== null,
    staleTime: 0,
  });
}

export function useSubmissions(page: number, pageSize = PAGE_SIZE) {
  const api = useApi();
  return useQuery({
    queryKey: [...queryKeys.submissions, { page, pageSize }],
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/backoffice/course-submissions', {
          params: { query: { page, pageSize } },
        }),
      ),
    ...listOptions,
  });
}

/** One course with everything a review needs. `null` reads nothing. */
export function useCourseReview(courseId: string | null) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.course(courseId ?? ''),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/backoffice/courses/{courseId}', {
          params: { path: { courseId: Number(courseId) } },
        }),
      ),
    enabled: courseId !== null,
    staleTime: 0,
  });
}

export function useReviewList(filter: ReviewFilter, page: number) {
  const api = useApi();
  return useQuery({
    queryKey: [...queryKeys.reviews, { filter, page }],
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/backoffice/reviews', {
          params: {
            query: {
              page,
              pageSize: PAGE_SIZE,
              ...(filter === 'all' ? {} : { hidden: filter === 'hidden' }),
            },
          },
        }),
      ),
    ...listOptions,
  });
}

export function useReportList(filter: ReportFilter, page: number, pageSize = PAGE_SIZE) {
  const api = useApi();
  return useQuery({
    queryKey: [...queryKeys.reports, { filter, page, pageSize }],
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/backoffice/reports', {
          params: {
            query: { page, pageSize, ...(filter === 'ALL' ? {} : { status: filter }) },
          },
        }),
      ),
    ...listOptions,
  });
}

export function useFeedbackList(filter: FeedbackFilter, page: number) {
  const api = useApi();
  return useQuery({
    queryKey: [...queryKeys.feedback, { filter, page }],
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/backoffice/feedback', {
          params: {
            query: { page, pageSize: PAGE_SIZE, ...(filter === 'ALL' ? {} : { role: filter }) },
          },
        }),
      ),
    ...listOptions,
  });
}

/** "Coming soon" items in display order, hidden ones included. */
export function useComingSoon() {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.comingSoon,
    queryFn: async () => unwrap(await api.GET('/api/v1/backoffice/coming-soon')),
    staleTime: 0,
  });
}

/** Motivational quotes in display order, hidden ones included. */
export function useQuotes() {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.quotes,
    queryFn: async () => unwrap(await api.GET('/api/v1/backoffice/quotes')),
    staleTime: 0,
  });
}

/** The subjects students can browse; they rarely change. */
export function useSubjects() {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.subjects,
    queryFn: async () => unwrap(await api.GET('/api/v1/public/subjects')),
    staleTime: 60 * 60 * 1000,
  });
}

/**
 * Everything waiting for the team, for the dashboard tiles and the sidebar
 * badges. Each count is a list's `meta.total` (one row fetched). The API has
 * no qualification queue, so those are added up from the tutor summaries.
 */
export function useWaitingCounts() {
  const tutors = useTutorList('PENDING', 1, 1);
  const submissions = useSubmissions(1, 1);
  const reports = useReportList('OPEN', 1, 1);
  const everyone = useTutorList('ALL', 1, MAX_PAGE_SIZE);
  const qualifications = everyone.data
    ? {
        count: everyone.data.items.reduce((sum, tutor) => sum + tutor.pendingQualificationCount, 0),
        partial: everyone.data.meta.total > everyone.data.items.length,
      }
    : undefined;
  return {
    tutors: { count: tutors.data?.meta.total, isError: tutors.isError },
    courses: { count: submissions.data?.meta.total, isError: submissions.isError },
    reports: { count: reports.data?.meta.total, isError: reports.isError },
    qualifications: {
      count: qualifications?.count,
      partial: qualifications?.partial ?? false,
      isError: everyone.isError,
    },
  };
}
