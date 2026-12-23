import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { CourseReview } from '@/components/courses/course-review';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.queue');
  return { title: t('metaTitle') };
}

export default async function CoursePage({ params }: PageProps<'/[locale]/courses/[courseId]'>) {
  const { courseId } = await params;
  if (!/^[1-9]\d{0,17}$/.test(courseId)) notFound();
  return <CourseReview courseId={courseId} />;
}
