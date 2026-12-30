import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { DiscountsPage } from '@/components/discounts/discounts-page';
import { DISCOUNT_TABS } from '@/lib/filters';
import { choiceParam, pageParam, textParam } from '@/lib/list-params';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.discounts');
  return { title: t('title') };
}

export default async function Page({ searchParams }: PageProps<'/[locale]/discounts'>) {
  const { tab, page, q } = await searchParams;
  return (
    <DiscountsPage
      tab={choiceParam(tab, DISCOUNT_TABS, 'codes')}
      page={pageParam(page)}
      search={textParam(q, 40)}
    />
  );
}
