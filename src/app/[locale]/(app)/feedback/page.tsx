import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { FeedbackPage } from '@/components/moderation/feedback-page';
import { FEEDBACK_FILTERS } from '@/lib/filters';
import { choiceParam, pageParam } from '@/lib/list-params';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.feedback');
  return { title: t('metaTitle') };
}

export default async function Page({ searchParams }: PageProps<'/[locale]/feedback'>) {
  const { from, page } = await searchParams;
  return (
    <FeedbackPage filter={choiceParam(from, FEEDBACK_FILTERS, 'ALL')} page={pageParam(page)} />
  );
}
