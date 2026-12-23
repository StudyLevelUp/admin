import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/ui/components/logo';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '@/components/language-switcher';

/** Signed-out pages: logo, language switch and a centred card. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('admin.shell');
  return (
    <div className="flex min-h-dvh flex-col bg-surface-muted/40">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/login" className="flex min-h-11 items-center gap-2">
          <Logo name={brand.name} />
          <span className="rounded-chip bg-stage px-1.5 py-px text-xs font-semibold text-on-primary">
            {t('badge')}
          </span>
        </Link>
        <LanguageSwitcher />
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
    </div>
  );
}
