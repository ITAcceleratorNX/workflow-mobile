import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useSubmission } from '@/hooks/use-submission';
import { PHONE_TAKEN, sendCodeProblem } from '@/lib/client-registration/problems';
import { clientRegistrationApi } from '@/lib/client-registration-api';
import { useRegistrationStore } from '@/stores/registration-store';

/** Через сколько после отправленного кода предложить следующий. */
const RESEND_AFTER_MS = 60_000;

/** Отправка кода из SMS: первая и повторная. Занятый номер сразу открывает экран со входом. */
export function useVerificationCode() {
  const router = useRouter();
  const { saving: sending, submit } = useSubmission();
  const [problem, setProblem] = useState('');

  /** true — код отправлен. */
  const send = async (): Promise<boolean> => {
    const { phone, setResendAt } = useRegistrationStore.getState();
    setProblem('');
    const result = await submit(() => clientRegistrationApi.sendCode(phone));
    if (!result) return false;
    if (result.ok) {
      setResendAt(Date.now() + RESEND_AFTER_MS);
      return true;
    }
    if (result.code === PHONE_TAKEN) router.push('/register/phone-taken');
    else setProblem(sendCodeProblem(result));
    if (result.retryAfterSeconds) setResendAt(Date.now() + result.retryAfterSeconds * 1000);
    return false;
  };

  return { sending, problem, send, clearProblem: () => setProblem('') };
}
