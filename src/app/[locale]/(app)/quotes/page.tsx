import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { QuotesPage } from '@/components/content/quotes-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.quotes');
  return { title: t('metaTitle') };
}

export default function Page() {
  return <QuotesPage />;
}
