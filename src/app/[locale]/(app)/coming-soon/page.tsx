import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ComingSoonPage } from '@/components/content/coming-soon-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.comingSoon');
  return { title: t('metaTitle') };
}

export default function Page() {
  return <ComingSoonPage />;
}
