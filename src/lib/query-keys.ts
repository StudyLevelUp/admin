/**
 * TanStack Query keys for the Admin App. Lists take their filters as a last
 * element, so invalidating the base key refreshes every page and filter.
 */
export const queryKeys = {
  tutors: ['bo-tutors'] as const,
  tutor: (tutorId: string) => ['bo-tutor', tutorId] as const,
  submissions: ['bo-submissions'] as const,
  course: (courseId: string) => ['bo-course', courseId] as const,
  playback: (videoId: string) => ['bo-playback', videoId] as const,
  videoQuestions: (lessonId: string) => ['video-questions', lessonId] as const,
  reviews: ['bo-reviews'] as const,
  reports: ['bo-reports'] as const,
  feedback: ['bo-feedback'] as const,
  comingSoon: ['bo-coming-soon'] as const,
  quotes: ['bo-quotes'] as const,
  subjects: ['subjects'] as const,
  orders: ['bo-orders'] as const,
  order: (orderId: string) => ['bo-order', orderId] as const,
  promoCodes: ['bo-promo-codes'] as const,
  sales: (courseId: string) => ['bo-sales', courseId] as const,
  publicCourses: ['public-courses'] as const,
  pricing: (courseId: string) => ['course-pricing', courseId] as const,
};
