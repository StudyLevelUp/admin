import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { OrderDetail } from '@/components/orders/order-detail';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/orders/[orderId]'>): Promise<Metadata> {
  const [{ orderId }, t] = await Promise.all([params, getTranslations('admin.orders')]);
  return { title: t('orderTitle', { id: orderId }) };
}

export default async function Page({ params }: PageProps<'/[locale]/orders/[orderId]'>) {
  const { orderId } = await params;
  if (!/^[1-9]\d{0,14}$/.test(orderId)) notFound();
  return <OrderDetail orderId={orderId} />;
}
