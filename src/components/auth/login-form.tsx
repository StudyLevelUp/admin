'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError, unwrap } from '@/api/core';
import { useApi, useAuth } from '@/api/core/react';
import { AuthShell } from '@/shared/components/auth-shell';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { isEmail } from '@/shared/lib/contact';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { firstName } from '@/shared/lib/user';
import { brand } from '@/config/brand';
import { Button } from '@/ui/components/button';
import { Checkbox, Input } from '@/ui/components/form-controls';
import { PasswordInput } from '@/ui/components/password-input';
import { toast } from '@/ui/components/toaster';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useRedirectIfSignedIn } from './use-redirect-if-signed-in';

/**
 * Team sign-in (POST /auth/backoffice/login). Admin accounts are created by
 * the team, so there is no sign-up or password reset here. "Stay signed in"
 * starts off: admin sessions should not outlive a shared computer.
 */
export function LoginForm({ returnTo }: { returnTo: string }) {
  const t = useTranslations('auth');
  const ta = useTranslations('admin.login');
  const tc = useTranslations('common');
  const api = useApi();
  const { signIn } = useAuth();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);
  useRedirectIfSignedIn(returnTo);

  const schema = z.object({
    email: z.string().trim().refine(isEmail, t('validation.email')),
    password: z.string().min(1, t('validation.required')),
    rememberMe: z.boolean(),
  });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const auth = unwrap(await api.POST('/api/v1/auth/backoffice/login', { body: values }));
      signIn(auth);
      const name = firstName(auth.user);
      if (name) toast.success(t('welcome', { name }));
    } catch (error) {
      setFormError(errorMessage(error));
      if (error instanceof ApiError && error.code === 'AUTH_INVALID_CREDENTIALS') {
        form.setValue('password', '');
        form.setFocus('password');
      }
    }
  });

  return (
    <AuthShell
      title={ta('title', { app: brand.apps.admin })}
      subtitle={ta('subtitle')}
      footer={ta('footer')}
    >
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <FormField id="email" label={t('register.email')} error={errors.email?.message}>
          {(field) => (
            <Input
              {...field}
              {...form.register('email')}
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        </FormField>
        <FormField id="password" label={t('login.password')} error={errors.password?.message}>
          {(field) => (
            <PasswordInput
              {...field}
              {...form.register('password')}
              autoComplete="current-password"
              showLabel={tc('showPassword')}
              hideLabel={tc('hidePassword')}
            />
          )}
        </FormField>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 self-start">
          <Checkbox {...form.register('rememberMe')} />
          {ta('rememberMe')}
        </label>
        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          {t('login.submit')}
        </Button>
      </form>
    </AuthShell>
  );
}
