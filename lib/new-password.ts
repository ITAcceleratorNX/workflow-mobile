/** Самый короткий пароль, который принимает сервис. */
export const MIN_PASSWORD_LENGTH = 6;

/** Что не так с новым паролем и его повтором; null — можно сохранять. Совпадение с прежним проверяет сервис. */
export function newPasswordProblem(password: string, repeated: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Пароль должен содержать минимум ${MIN_PASSWORD_LENGTH} символов`;
  return password === repeated ? null : 'Пароли не совпадают';
}
