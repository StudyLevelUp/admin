import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ReportsPage } from '@/components/moderation/reports-page';
import { REPORT_FILTERS } from '@/lib/filters';
import { choiceParam, pageParam } from '@/lib/list-params';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.reports');
  return { title: t('metaTitle') };
}

export default async function Page({ searchParams }: PageProps<'/[locale]/reports'>) {
  const { status, page } = await searchParams;
  return (
    <ReportsPage filter={choiceParam(status, REPORT_FILTERS, 'OPEN')} page={pageParam(page)} />
  );
}
