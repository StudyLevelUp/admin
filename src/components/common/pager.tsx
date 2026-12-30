import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { useTranslations } from 'next-intl';

/** "1 to 20 of 48" and previous / next links (`?page=`), keeping the other filters. */
export function Pager({
  pathname,
  query,
  meta,
}: {
  pathname: string;
  query: Record<string, string>;
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}) {
  const t = useTranslations('admin.list');
  const { page, pageSize, total, totalPages } = meta;
  if (total === 0) return null;
  if (totalPages <= 1) {
    return <p className="text-sm text-text-muted">{t('total', { count: total })}</p>;
  }
  const step = (to: number, label: string) =>
    to >= 1 && to <= totalPages ? (
      <Button asChild variant="outline">
        <Link href={{ pathname, query: { ...query, page: String(to) } }}>{label}</Link>
      </Button>
    ) : (
      <Button variant="outline" disabled>
        {label}
      </Button>
    );
  return (
    <nav aria-label={t('pages')} className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-sm text-text-muted" data-numeric>
        {t('range', {
          from: (page - 1) * pageSize + 1,
          to: Math.min(page * pageSize, total),
          total,
        })}
      </span>
      <span className="flex gap-2">
        {step(page - 1, t('previous'))}
        {step(page + 1, t('next'))}
      </span>
    </nav>
  );
}
