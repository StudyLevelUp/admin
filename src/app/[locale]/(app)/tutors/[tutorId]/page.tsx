import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { TutorDetail } from '@/components/tutors/tutor-detail';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.tutors');
  return { title: t('metaTitle') };
}

export default async function TutorPage({ params }: PageProps<'/[locale]/tutors/[tutorId]'>) {
  const { tutorId } = await params;
  if (!/^[1-9]\d{0,17}$/.test(tutorId)) notFound();
  return <TutorDetail tutorId={tutorId} />;
}
