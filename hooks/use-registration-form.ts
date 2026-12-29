import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { useLoaded } from '@/hooks/use-loaded';
import { useRegistrationSteps } from '@/hooks/use-registration-steps';
import { useSubmission } from '@/hooks/use-submission';
import { ALREADY_PENDING, PHONE_TAKEN, submitProblem, type SubmitProblem } from '@/lib/client-registration/problems';
import { isComplete, OTHER_COMPANY, registrationForm, sameGroup, type RegistrationProfile } from '@/lib/client-registration/profile';
import type { RegistrationOffice, RegistrationState } from '@/lib/client-registration/types';
import { clientRegistrationApi } from '@/lib/client-registration-api';
import { newPasswordProblem } from '@/lib/new-password';
import { useRegistrationStore } from '@/stores/registration-store';

/** Форма профиля: списки выбранного БЦ, проверка и отправка запроса. */
export function useRegistrationForm(token: string, office: RegistrationOffice) {
  const router = useRouter();
  const openSteps = useRegistrationSteps();
  const { saving: sending, submit } = useSubmission();
  const profile = useRegistrationStore((state) => state.profile);
  const setProfile = useRegistrationStore((state) => state.setProfile);
  const receiveStatus = useRegistrationStore((state) => state.receiveStatus);
  const [refusal, setRefusal] = useState<SubmitProblem | null>(null);
  const [accepted, setAccepted] = useState<RegistrationState | null>(null);

  const isClient = profile.role === 'client';
  const loadGroups = useCallback(
    (signal: AbortSignal) =>
      isClient ? clientRegistrationApi.companies(token, office.id, signal) : clientRegistrationApi.categories(office.id, signal),
    [isClient, token, office.id],
  );
  const { data, failure, loading, reload } = useLoaded(loadGroups);
  const groups = data && (isClient ? [...data, OTHER_COMPANY] : data);
  const group = sameGroup(profile.group, groups ?? []);

  // БЦ закрыли или подтверждение устарело, пока заполняли форму: об этом говорит уже список, не дожидаясь отправки.
  const outdated = failure && failure.status !== undefined ? submitProblem(failure) : null;
  const problem = refusal ?? (outdated?.next === 'office' || outdated?.next === 'phone' ? outdated : null);

  const change = (fields: Partial<RegistrationProfile>) => {
    setRefusal(null);
    setProfile(fields);
  };

  const send = async () => {
    if (!group) return;
    const passwords = newPasswordProblem(profile.password, profile.repeatedPassword);
    if (passwords) return setRefusal({ next: 'edit', text: passwords });
    setRefusal(null);
    const result = await submit(() => clientRegistrationApi.submit(token, registrationForm(profile, office.id, group)));
    if (!result) return;
    if (!result.ok && result.code === PHONE_TAKEN) return router.push('/register/phone-taken');
    if (!result.ok && result.code !== ALREADY_PENDING) return setRefusal(submitProblem(result));
    setAccepted(result.ok ? result.data : { status: 'pending', office: null });
  };

  // Пока запрос отправляется, экран не отпускает и наш собственный переход, поэтому он ждёт конца отправки.
  useEffect(() => {
    if (!accepted || sending) return;
    receiveStatus(accepted);
    openSteps('status');
  }, [accepted, openSteps, receiveStatus, sending]);

  return {
    profile,
    change,
    group,
    groups: { options: groups ?? [], loading, failed: failure !== null, reload },
    ready: isComplete(profile, group),
    sending,
    problem,
    send,
  };
}
