'use client';

import { useAuth } from '@/api/core/react';
import { markSignedOutOnPurpose } from '@/shared/lib/signed-out-on-purpose';
import { useRouter } from '@/i18n/navigation';
import { toast } from '@/ui/components/toaster';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { routes } from '@/lib/routes';

/** Sign out of this device, then go to the sign-in page. */
export function useSignOut(): () => Promise<void> {
  const { signOut } = useAuth();
  const router = useRouter();
  const t = useTranslations('auth');
  return useCallback(async () => {
    markSignedOutOnPurpose();
    await signOut();
    toast.success(t('loggedOut'));
    router.replace(routes.login);
  }, [router, signOut, t]);
}
