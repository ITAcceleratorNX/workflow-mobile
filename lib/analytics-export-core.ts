import { failureFromResponse } from '@/lib/api-errors';

/** Книга Excel с данными экрана или шаблон отчёта Power BI. */
export type AnalyticsFormat = 'xlsx' | 'pbix';

export type AnalyticsFile = { ok: true; uri: string } | { ok: false; error: string };

export interface AnalyticsExportDeps {
  apiBaseUrl: string;
  /** Чьи данные на экране (`visitKey`). */
  visit: () => string | null;
  /** Вход и выбранная организация; null — никто не вошёл. */
  headers: () => Promise<Record<string, string> | null>;
  /** Скачивает ответ в файл, каким бы ни был статус. */
  download: (url: string, headers: Record<string, string>, fileName: string) => Promise<{ uri: string; status: number }>;
  /** Текст файла; сам файл удаляется. */
  takeText: (uri: string) => Promise<string>;
}

const FAILED: AnalyticsFile = { ok: false, error: 'Не удалось экспортировать файл. Попробуйте ещё раз.' };

/** Выгрузка статистики выбранной организации. null — пока файл скачивался, организацию сменили или вышли: он уже не нужен. */
export function createAnalyticsExport({ apiBaseUrl, visit, headers, download, takeText }: AnalyticsExportDeps) {
  const fetchFile = async (format: AnalyticsFormat): Promise<AnalyticsFile> => {
    const signedIn = await headers();
    if (!signedIn) return { ok: false, error: 'Не найден токен авторизации. Войдите в систему ещё раз.' };
    const file = await download(`${apiBaseUrl}/analytics/export?format=${format}`, signedIn, `analytics.${format}`);
    if (file.status === 200) return { ok: true, uri: file.uri };
    // Вместо выгрузки в файле лежит ответ сервиса с причиной отказа.
    return { ok: false, error: failureFromResponse(file.status, JSON.parse(await takeText(file.uri)), null).error };
  };

  return async (format: AnalyticsFormat): Promise<AnalyticsFile | null> => {
    const asked = visit();
    const file = await fetchFile(format).catch((error: unknown) => {
      console.error('Export analytics error', error);
      return FAILED;
    });
    return visit() === asked ? file : null;
  };
}
