import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** Previous / next links for a paged list (`?page=`), keeping the other filters. */
export function Pager({
  pathname,
  query,
  page,
  totalPages,
}: {
  pathname: string;
  query: Record<string, string>;
  page: number;
  totalPages: number;
}) {
  const t = useTranslations('admin.list');
  if (totalPages <= 1) return null;
  const href = (to: number) => ({ pathname, query: { ...query, page: String(to) } });
  return (
    <nav aria-label={t('pages')} className="flex items-center justify-between gap-2">
      {page > 1 ? (
        <Button asChild variant="outline">
          <Link href={href(page - 1)}>
            <ChevronLeft aria-hidden="true" className="size-4" />
            {t('previous')}
          </Link>
        </Button>
      ) : (
        <span />
      )}
      <span className="text-sm text-text-muted" data-numeric>
        {t('pageOf', { page, total: totalPages })}
      </span>
      {page < totalPages ? (
        <Button asChild variant="outline">
          <Link href={href(page + 1)}>
            {t('next')}
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        </Button>
      ) : (
        <span />
      )}
    </nav>
  );
}
