'use client';

import { unwrap, type PromoCodeDto } from '@/api/core';
import { useApi } from '@/api/core/react';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Checkbox, FieldMessage, Input, Select } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { usePublishedCourses, useTutorList } from '@/components/admin-queries';
import { dayEnd, dayStart, toDay } from '@/lib/discounts';
import { queryKeys } from '@/lib/query-keys';
import { DayFields, DiscountFields, readValue, type DiscountErrors } from './discount-fields';

type Reach = 'all' | 'courses' | 'tutor';
type Errors = DiscountErrors &
  Partial<Record<'code' | 'courses' | 'tutor' | 'total' | 'each', string>>;

/** A whole number of at least 1, null when empty, undefined when it is neither. */
function readCount(raw: string): number | null | undefined {
  if (!raw.trim()) return null;
  return /^[1-9]\d{0,8}$/.test(raw.trim()) ? Number(raw) : undefined;
}

function PromoForm({ promo, onDone }: { promo: PromoCodeDto | null; onDone: () => void }) {
  const t = useTranslations('admin.discounts');
  const tf = useTranslations('admin.discounts.fields');
  const tc = useTranslations('common');
  const api = useApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const courses = usePublishedCourses();
  const tutors = useTutorList('APPROVED', 1, 100);
  const today = toDay(new Date());
  const firstDay = promo ? toDay(promo.startsAt) : today;
  const lastDay = promo?.endsAt ? toDay(promo.endsAt) : '';

  const [code, setCode] = useState(promo?.code ?? '');
  const [note, setNote] = useState(promo?.description ?? '');
  const [type, setType] = useState(promo?.discountType ?? 'PERCENT');
  const [value, setValue] = useState(promo ? String(promo.value) : '');
  const [reach, setReach] = useState<Reach>(
    promo?.scope === 'SELECTED_COURSES' ? 'courses' : promo?.tutorId ? 'tutor' : 'all',
  );
  const [tutorId, setTutorId] = useState(promo?.tutorId ?? '');
  const [courseIds, setCourseIds] = useState<string[]>(promo?.courseIds ?? []);
  const [startsOn, setStartsOn] = useState(firstDay);
  const [endsOn, setEndsOn] = useState(lastDay);
  const [total, setTotal] = useState(
    promo?.maxRedemptions == null ? '' : String(promo.maxRedemptions),
  );
  const [each, setEach] = useState(String(promo?.maxPerStudent ?? 1));
  const [onSaleToo, setOnSaleToo] = useState(promo?.appliesToSaleItems ?? true);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async (amount: number) => {
      const body = {
        description: note.trim() || null,
        discountType: type,
        value: amount,
        scope: reach === 'courses' ? ('SELECTED_COURSES' as const) : ('ALL_COURSES' as const),
        ...(reach === 'courses' ? { courseIds } : {}),
        appliesToSaleItems: onSaleToo,
        // Days left as they were keep their exact time; a new code from today starts now.
        ...(startsOn === firstDay ? {} : { startsAt: dayStart(startsOn) }),
        ...(endsOn === lastDay ? {} : { endsAt: endsOn ? dayEnd(endsOn) : null }),
        maxRedemptions: readCount(total) ?? null,
        maxPerStudent: readCount(each) ?? 1,
      };
      return promo
        ? unwrap(
            await api.PATCH('/api/v1/backoffice/promo-codes/{promoCodeId}', {
              params: { path: { promoCodeId: Number(promo.id) } },
              body,
            }),
          )
        : unwrap(
            await api.POST('/api/v1/backoffice/promo-codes', {
              body: {
                ...body,
                code: code.trim().toUpperCase(),
                ...(reach === 'tutor' ? { tutorId } : {}),
              },
            }),
          );
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.promoCodes });
      toast.success(t(promo ? 'codeSaved' : 'codeAdded', { code: saved.code }));
      onDone();
    },
    onError: (error) => {
      setFormError(errorMessage(error));
    },
  });

  const change = <T,>(set: (value: T) => void, key: keyof Errors) => {
    return (next: T) => {
      set(next);
      setErrors((old) => ({ ...old, [key]: undefined }));
    };
  };

  const submit = () => {
    setFormError(null);
    const amount = readValue(value, type);
    const eachCount = readCount(each);
    const next: Errors = {};
    if (!promo && !/^[A-Za-z0-9_-]{3,40}$/.test(code.trim())) next.code = tf('codeError');
    if (amount === null) next.value = tf(type === 'PERCENT' ? 'percentError' : 'fixedError');
    if (reach === 'courses' && courseIds.length === 0) next.courses = tf('coursesError');
    if (reach === 'tutor' && !tutorId) next.tutor = tf('tutorError');
    if (!startsOn) next.startsOn = tf('dateError');
    if (endsOn && endsOn < startsOn) next.endsOn = tf('endError');
    if (readCount(total) === undefined) next.total = tf('countError');
    if (eachCount === undefined || (eachCount ?? 1) > 100) next.each = tf('eachError');
    setErrors(next);
    if (Object.keys(next).length > 0 || amount === null) {
      // The first field with a problem, once React has marked it.
      requestAnimationFrame(() => {
        document.querySelector<HTMLElement>('#promo-form [aria-invalid=true]')?.focus();
      });
      return;
    }
    save.mutate(amount);
  };

  // Courses of the code that are no longer published still belong to it.
  const listed = (courses.data ?? []).filter(
    (course) => !promo?.tutorId || course.tutorId === promo.tutorId,
  );
  const unlisted = courses.data
    ? courseIds.filter((id) => !listed.some((course) => course.id === id))
    : [];

  return (
    <form
      id="promo-form"
      noValidate
      className="mt-4 flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <FormAlert message={formError} />
      {promo ? null : (
        <FormField id="promo-code" label={tf('code')} hint={tf('codeHint')} error={errors.code}>
          {(field) => (
            <Input
              {...field}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={40}
              className="font-mono uppercase"
              value={code}
              onChange={(event) => {
                change(setCode, 'code')(event.target.value);
              }}
            />
          )}
        </FormField>
      )}
      <FormField id="promo-note" label={tf('note')} optional={tc('optional')}>
        {(field) => (
          <Input
            {...field}
            autoComplete="off"
            maxLength={200}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
            }}
          />
        )}
      </FormField>
      <DiscountFields
        id="promo"
        type={type}
        value={value}
        error={errors.value}
        onType={change(setType, 'value')}
        onValue={change(setValue, 'value')}
      />
      <FormField id="promo-reach" label={tf('reach')}>
        {(field) => (
          <Select
            {...field}
            value={reach}
            onChange={(event) => {
              setReach(event.target.value as Reach);
              setErrors((old) => ({ ...old, courses: undefined, tutor: undefined }));
            }}
          >
            {/* Which tutor a code belongs to can't change after it is made. */}
            {promo?.tutorId ? null : <option value="all">{tf('reachAll')}</option>}
            {!promo || promo.tutorId ? <option value="tutor">{tf('reachTutor')}</option> : null}
            <option value="courses">{tf('reachCourses')}</option>
          </Select>
        )}
      </FormField>
      {reach === 'tutor' && !promo ? (
        <FormField id="promo-tutor" label={tf('tutor')} error={errors.tutor}>
          {(field) => (
            <Select
              {...field}
              value={tutorId}
              disabled={tutors.isPending}
              onChange={(event) => {
                change(setTutorId, 'tutor')(event.target.value);
              }}
            >
              <option value="">{tf('chooseTutor')}</option>
              {tutors.data?.items.map((tutor) => (
                <option key={tutor.id} value={tutor.id}>
                  {tutor.fullName}
                </option>
              ))}
            </Select>
          )}
        </FormField>
      ) : null}
      {reach === 'courses' ? (
        <fieldset
          aria-describedby={errors.courses ? 'promo-courses-error' : undefined}
          className="flex flex-col gap-1.5"
        >
          <legend className="mb-1.5 text-sm font-medium">
            {tf('courses', { count: courseIds.length })}
          </legend>
          <div className="flex max-h-48 flex-col overflow-y-auto rounded-control border border-border-strong px-3 py-1.5">
            {courses.isPending ? (
              <p className="py-2 text-sm text-text-muted">{tc('loading')}</p>
            ) : courses.isError ? (
              <p className="py-2 text-sm text-danger">{tf('coursesLoadError')}</p>
            ) : (
              [
                ...listed.map((course) => ({
                  id: course.id,
                  title: course.title,
                  note: course.tutorName,
                })),
                ...unlisted.map((id) => ({ id, title: tf('hiddenCourse', { id }), note: '' })),
              ].map((course) => (
                <label key={course.id} className="flex min-h-11 items-center gap-3 py-1 text-ui">
                  <Checkbox
                    checked={courseIds.includes(course.id)}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      change(
                        setCourseIds,
                        'courses',
                      )(
                        checked
                          ? [...courseIds, course.id]
                          : courseIds.filter((id) => id !== course.id),
                      );
                    }}
                  />
                  <span className="flex min-w-0 flex-col">
                    <span className="break-words">{course.title}</span>
                    {course.note ? (
                      <span className="text-[0.8125rem] text-text-muted">{course.note}</span>
                    ) : null}
                  </span>
                </label>
              ))
            )}
          </div>
          {errors.courses ? (
            <FieldMessage id="promo-courses-error" tone="error">
              {errors.courses}
            </FieldMessage>
          ) : null}
        </fieldset>
      ) : null}
      <DayFields
        id="promo"
        startsOn={startsOn}
        endsOn={endsOn}
        errors={errors}
        endHint={tf('noEnd')}
        onStarts={change(setStartsOn, 'startsOn')}
        onEnds={change(setEndsOn, 'endsOn')}
      />
      <div className="grid grid-cols-2 gap-4">
        <FormField id="promo-total" label={tf('total')} hint={tf('noLimit')} error={errors.total}>
          {(field) => (
            <Input
              {...field}
              inputMode="numeric"
              autoComplete="off"
              value={total}
              onChange={(event) => {
                change(setTotal, 'total')(event.target.value);
              }}
            />
          )}
        </FormField>
        <FormField id="promo-each" label={tf('each')} error={errors.each}>
          {(field) => (
            <Input
              {...field}
              inputMode="numeric"
              autoComplete="off"
              value={each}
              onChange={(event) => {
                change(setEach, 'each')(event.target.value);
              }}
            />
          )}
        </FormField>
      </div>
      <label className="flex min-h-11 items-center gap-3 text-ui">
        <Checkbox
          checked={onSaleToo}
          onChange={(event) => {
            setOnSaleToo(event.target.checked);
          }}
        />
        {tf('onSaleToo')}
      </label>
      <DialogFooter className="mt-1">
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button type="submit" loading={save.isPending}>
          {promo ? tc('save') : t('createCode')}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Make a promo code, or change one. `null` keeps it closed. */
export function PromoCodeDialog({
  editing,
  onClose,
}: {
  editing: PromoCodeDto | 'new' | null;
  onClose: () => void;
}) {
  const t = useTranslations('admin.discounts');
  const tc = useTranslations('common');
  return (
    <Dialog
      open={editing !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {editing !== null ? (
        <DialogContent closeLabel={tc('close')} aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>
              {editing === 'new' ? t('newCode') : t('editCode', { code: editing.code })}
            </DialogTitle>
          </DialogHeader>
          <PromoForm promo={editing === 'new' ? null : editing} onDone={onClose} />
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
