import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { OrdersPage } from '@/components/orders/orders-page';
import { ORDER_FILTERS } from '@/lib/filters';
import { choiceParam, pageParam } from '@/lib/list-params';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.orders');
  return { title: t('title') };
}

export default async function Page({ searchParams }: PageProps<'/[locale]/orders'>) {
  const { status, page } = await searchParams;
  return (
    <OrdersPage filter={choiceParam(status, ORDER_FILTERS, 'PENDING')} page={pageParam(page)} />
  );
}
