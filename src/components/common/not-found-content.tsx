import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { MessagePage } from '@/ui/components/states';
import { useTranslations } from 'next-intl';

/** Friendly 404 body, the same as the Student App's. */
export function NotFoundContent() {
  const t = useTranslations();
  return (
    <MessagePage
      title={t('notFound.title')}
      description={t('notFound.text')}
      action={
        <Button asChild>
          <Link href="/">{t('admin.shell.goToDashboard')}</Link>
        </Button>
      }
    />
  );
}
