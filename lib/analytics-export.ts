import * as FileSystem from 'expo-file-system/legacy';

import { createAnalyticsExport } from '@/lib/analytics-export-core';
import { config } from '@/lib/config';
import { downloadHeaders } from '@/lib/session';
import { visitKey } from '@/lib/workspace';
import { useAuthStore } from '@/stores/auth-store';

/** Скачивает выгрузку статистики в файл приложения. */
export const exportAnalytics = createAnalyticsExport({
  apiBaseUrl: config.apiBaseUrl,
  visit: () => {
    const { user, workspace } = useAuthStore.getState();
    return visitKey(user, workspace);
  },
  headers: downloadHeaders,
  download: (url, headers, fileName) => FileSystem.downloadAsync(url, `${FileSystem.cacheDirectory}${fileName}`, { headers }),
  takeText: async (uri) => {
    const text = await FileSystem.readAsStringAsync(uri);
    await FileSystem.deleteAsync(uri, { idempotent: true });
    return text;
  },
});
