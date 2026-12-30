/** Admin App paths (locale-free; the i18n Link adds the prefix). */
export const routes = {
  dashboard: '/',
  login: '/login',
  orders: '/orders',
  order: (orderId: string) => `/orders/${orderId}`,
  discounts: '/discounts',
  tutors: '/tutors',
  tutor: (tutorId: string) => `/tutors/${tutorId}`,
  courses: '/courses',
  course: (courseId: string) => `/courses/${courseId}`,
  reviews: '/reviews',
  reports: '/reports',
  feedback: '/feedback',
  comingSoon: '/coming-soon',
  quotes: '/quotes',
} as const;
