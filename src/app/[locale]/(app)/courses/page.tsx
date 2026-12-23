import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ReviewQueue } from '@/components/courses/review-queue';
import { pageParam } from '@/lib/list-params';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.queue');
  return { title: t('metaTitle') };
}

export default async function CoursesPage({ searchParams }: PageProps<'/[locale]/courses'>) {
  const { page } = await searchParams;
  return <ReviewQueue page={pageParam(page)} />;
}
