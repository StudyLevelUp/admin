import { RequireAuth } from '@/shared/components/require-auth';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/shell/app-shell';

/** Everything behind the team sign-in: the guard, then the shell. */
export default function SignedInLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <AppShell>{children}</AppShell>
    </RequireAuth>
  );
}
