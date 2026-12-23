import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { TUTOR_FILTERS } from '@/lib/filters';
import { TutorList } from '@/components/tutors/tutor-list';
import { choiceParam, pageParam } from '@/lib/list-params';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.tutors');
  return { title: t('metaTitle') };
}

export default async function TutorsPage({ searchParams }: PageProps<'/[locale]/tutors'>) {
  const { status, page } = await searchParams;
  return (
    <TutorList filter={choiceParam(status, TUTOR_FILTERS, 'PENDING')} page={pageParam(page)} />
  );
}
