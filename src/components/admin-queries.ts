'use client';

import { unwrap } from '@/api/core';
import { useApi } from '@/api/core/react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type {
  FeedbackFilter,
  OrderFilter,
  ReportFilter,
  ReviewFilter,
  TutorFilter,
} from '@/lib/filters';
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

/** One tutor in full. */
export function useTutor(tutorId: string) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.tutor(tutorId),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/backoffice/tutors/{tutorId}', {
          params: { path: { tutorId: Number(tutorId) } },
        }),
      ),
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

/** Orders, newest first. */
export function useOrderList(filter: OrderFilter, page: number, pageSize = PAGE_SIZE) {
  const api = useApi();
  return useQuery({
    queryKey: [...queryKeys.orders, { filter, page, pageSize }],
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/backoffice/orders', {
          params: { query: { page, pageSize, ...(filter === 'ALL' ? {} : { status: filter }) } },
        }),
      ),
    ...listOptions,
  });
}

export function useOrder(orderId: string) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.order(orderId),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/backoffice/orders/{orderId}', {
          params: { path: { orderId: Number(orderId) } },
        }),
      ),
    staleTime: 0,
  });
}

export function usePromoCodes(search: string, page: number) {
  const api = useApi();
  return useQuery({
    queryKey: [...queryKeys.promoCodes, { search, page }],
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/backoffice/promo-codes', {
          params: { query: { page, pageSize: PAGE_SIZE, ...(search ? { search } : {}) } },
        }),
      ),
    ...listOptions,
  });
}

/** Sales of one course, newest first. `null` reads nothing. */
export function useSales(courseId: string | null) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.sales(courseId ?? ''),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/backoffice/courses/{courseId}/discounts', {
          params: { path: { courseId: Number(courseId) } },
        }),
      ),
    enabled: courseId !== null,
    staleTime: 0,
  });
}

/** Every published course, to choose from. The API gives at most 100 a page. */
export function usePublishedCourses() {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.publicCourses,
    queryFn: async () => {
      const read = async (page: number) =>
        unwrap(
          await api.GET('/api/v1/public/courses', {
            params: { query: { page, pageSize: MAX_PAGE_SIZE, sort: 'newest' } },
          }),
        );
      const first = await read(1);
      const rest = await Promise.all(
        Array.from({ length: Math.max(0, first.meta.totalPages - 1) }, (_, i) => read(i + 2)),
      );
      return [first, ...rest]
        .flatMap((page) => page.items)
        .map(({ id, title, tutor }) => ({
          id,
          title,
          tutorId: tutor.id,
          tutorName: tutor.displayName,
        }))
        .sort((a, b) => a.title.localeCompare(b.title));
    },
    staleTime: 60 * 1000,
  });
}

/** What a course costs now. `null` reads nothing. */
export function useCoursePricing(courseId: string | null) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.pricing(courseId ?? ''),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/public/courses/{courseId}/pricing', {
          params: { path: { courseId: Number(courseId) } },
        }),
      ),
    enabled: courseId !== null,
    staleTime: 0,
  });
}

/**
 * Everything waiting for the team, for the dashboard and the numbers
 * in the side menu. Each count is a list's `meta.total` (one row fetched). The API has
 * no qualification queue, so those are added up from the tutor summaries.
 */
export function useWaitingCounts() {
  const tutors = useTutorList('PENDING', 1, 1);
  const submissions = useSubmissions(1, 1);
  const reports = useReportList('OPEN', 1, 1);
  const orders = useOrderList('PENDING', 1, 1);
  const everyone = useTutorList('ALL', 1, MAX_PAGE_SIZE);
  const qualifications = everyone.data
    ? {
        count: everyone.data.items.reduce((sum, tutor) => sum + tutor.pendingQualificationCount, 0),
        partial: everyone.data.meta.total > everyone.data.items.length,
      }
    : undefined;
  return {
    orders: { count: orders.data?.meta.total, isError: orders.isError },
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
