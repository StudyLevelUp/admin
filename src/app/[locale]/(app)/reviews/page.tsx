import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ReviewsPage } from '@/components/moderation/reviews-page';
import { REVIEW_FILTERS } from '@/lib/filters';
import { choiceParam, pageParam } from '@/lib/list-params';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.reviews');
  return { title: t('metaTitle') };
}

export default async function Page({ searchParams }: PageProps<'/[locale]/reviews'>) {
  const { show, page } = await searchParams;
  return (
    <ReviewsPage filter={choiceParam(show, REVIEW_FILTERS, 'visible')} page={pageParam(page)} />
  );
}
