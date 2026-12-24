import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';

import { createAnalyticsExport, type AnalyticsExportDeps } from '../analytics-export-core';

const signedIn = { Authorization: 'Bearer token', 'X-Organization-Id': '7' };

/** Выгрузка, на которую сервис отвечает статусом `status` и текстом `body`. */
function exporting(status: number, body = '', overrides: Partial<AnalyticsExportDeps> = {}) {
  const downloads: unknown[][] = [];
  const taken: string[] = [];
  const run = createAnalyticsExport({
    apiBaseUrl: 'https://api.test/api',
    visit: () => '1:7:cabinet',
    headers: async () => signedIn,
    download: async (...args) => {
      downloads.push(args);
      return { uri: `file:///cache/${args[2]}`, status };
    },
    takeText: async (uri) => {
      taken.push(uri);
      return body;
    },
    ...overrides,
  });
  return { run, downloads, taken };
}

describe('analytics export', () => {
  beforeEach(() => mock.method(console, 'error', () => {}));
  afterEach(() => mock.restoreAll());

  it('asks for the file of the chosen organization', async () => {
    const { run, downloads, taken } = exporting(200);
    assert.deepEqual(await run('xlsx'), { ok: true, uri: 'file:///cache/analytics.xlsx' });
    assert.deepEqual(downloads, [['https://api.test/api/analytics/export?format=xlsx', signedIn, 'analytics.xlsx']]);
    assert.deepEqual(taken, []);
  });

  it('gives the reason of the service instead of a file with its refusal', async () => {
    const message = 'Шаблон Power BI есть только для организации TMK';
    const { run, taken } = exporting(404, JSON.stringify({ error: message, message }));
    assert.deepEqual(await run('pbix'), { ok: false, error: message });
    assert.deepEqual(taken, ['file:///cache/analytics.pbix']);
  });

  it('says in plain words that the file did not come', async () => {
    const failed = { ok: false, error: 'Не удалось экспортировать файл. Попробуйте ещё раз.' };
    assert.deepEqual(await exporting(502, '<html>Bad Gateway</html>').run('xlsx'), failed);
    const offline = exporting(200, '', { download: async () => { throw new Error('offline'); } });
    assert.deepEqual(await offline.run('xlsx'), failed);
  });

  it('downloads nothing without a sign-in', async () => {
    const { run, downloads } = exporting(200, '', { headers: async () => null });
    assert.equal((await run('xlsx'))?.ok, false);
    assert.deepEqual(downloads, []);
  });

  it('drops the file and the refusal when the organization was changed meanwhile', async () => {
    for (const status of [200, 404]) {
      const visits = ['1:7:cabinet', '1:8:cabinet'];
      const { run } = exporting(status, '{}', { visit: () => visits.shift() ?? null });
      assert.equal(await run('xlsx'), null);
    }
  });
});
