'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { unwrap, type TutorInviteResponseDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { isEmail } from '@/shared/lib/contact';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/ui/components/dialog';
import { Input, Label } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Copy, UserPlus } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { queryKeys } from '@/lib/query-keys';

/** The finished invitation: the link to send, ready to copy. */
function InviteResult({
  invite,
  onAnother,
  onDone,
}: {
  invite: TutorInviteResponseDto;
  onAnother: () => void;
  onDone: () => void;
}) {
  const t = useTranslations('admin.tutors.invite');
  const format = useFormatter();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(invite.inviteUrl);
      setCopied(true);
      toast.success(t('copied'));
    } catch {
      toast.error(t('copyFailed'));
    }
  };
  return (
    <div className="flex flex-col gap-4">
      <DialogDescription>
        {t('doneText', {
          email: invite.email,
          date: format.dateTime(new Date(invite.expiresAt), { dateStyle: 'long' }),
        })}
      </DialogDescription>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="invite-link">{t('link')}</Label>
        <div className="flex gap-2">
          <Input
            id="invite-link"
            readOnly
            value={invite.inviteUrl}
            className="font-mono text-sm"
            onFocus={(event) => {
              event.currentTarget.select();
            }}
          />
          <Button type="button" onClick={() => void copy()} className="shrink-0">
            {copied ? (
              <Check aria-hidden="true" className="size-4" />
            ) : (
              <Copy aria-hidden="true" className="size-4" />
            )}
            {t('copy')}
          </Button>
        </div>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onAnother}>
          {t('another')}
        </Button>
        <Button type="button" onClick={onDone}>
          {t('done')}
        </Button>
      </DialogFooter>
    </div>
  );
}

/**
 * Invite a tutor (POST /backoffice/tutor-invites). There is no email
 * service, so the team copies the single-use link and sends it themselves.
 */
export function InviteDialog() {
  const t = useTranslations('admin.tutors.invite');
  const ta = useTranslations('auth');
  const tc = useTranslations('common');
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const [open, setOpen] = useState(false);
  const [invite, setInvite] = useState<TutorInviteResponseDto | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z.object({ email: z.string().trim().refine(isEmail, ta('validation.email')) });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '' } });
  const { errors, isSubmitting } = form.formState;

  const reset = () => {
    setInvite(null);
    setFormError(null);
    form.reset({ email: '' });
  };

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setFormError(null);
    try {
      const result = unwrap(
        await api.POST('/api/v1/backoffice/tutor-invites', { body: { email } }),
      );
      setInvite(result);
      void queryClient.invalidateQueries({ queryKey: queryKeys.tutors });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <>
      <Button
        onClick={() => {
          reset();
          setOpen(true);
        }}
      >
        <UserPlus aria-hidden="true" className="size-4" />
        {t('button')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={tc('close')}>
          <DialogTitle>{invite ? t('doneTitle') : t('title')}</DialogTitle>
          {invite ? (
            <InviteResult
              invite={invite}
              onAnother={reset}
              onDone={() => {
                setOpen(false);
              }}
            />
          ) : (
            <form
              noValidate
              onSubmit={(event) => void onSubmit(event)}
              className="flex flex-col gap-4"
            >
              <DialogDescription>{t('text')}</DialogDescription>
              <FormAlert message={formError} />
              <FormField id="invite-email" label={t('email')} error={errors.email?.message}>
                {(field) => (
                  <Input
                    {...field}
                    {...form.register('email')}
                    type="email"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                )}
              </FormField>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setOpen(false);
                  }}
                >
                  {tc('cancel')}
                </Button>
                <Button type="submit" loading={isSubmitting}>
                  {t('submit')}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
