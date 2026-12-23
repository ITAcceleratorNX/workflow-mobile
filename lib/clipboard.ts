import { Clipboard } from 'react-native';

/**
 * Копирует текст. Буфер обмена — встроенный в React Native: он есть в уже установленных приложениях, а отдельный модуль
 * потребовал бы новой сборки. false — скопировать не удалось.
 */
export function copyText(text: string): boolean {
  try {
    // На телефоне ответа нет, в браузере false — запрет.
    return (Clipboard.setString(text) as unknown) !== false;
  } catch {
    return false;
  }
}
