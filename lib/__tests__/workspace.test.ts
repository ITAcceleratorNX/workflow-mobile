import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';

import { workspaceHeaders } from '../workspace';

const root = join(__dirname, '../..');
const sourcesOf = (...folders: string[]) =>
  folders.flatMap((folder) =>
    readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name) && !entry.parentPath.includes('__tests__'))
      .map((entry) => relative(root, join(entry.parentPath, entry.name)))
  );

describe('workspace', () => {
  it('names the organization the manager works with, and its panel only while it is open', () => {
    const astana = { organizationId: 7, organizationName: 'Астана Парк', adminPanel: false };
    assert.deepEqual(workspaceHeaders(null), {});
    assert.deepEqual(workspaceHeaders(astana), { 'X-Organization-Id': '7' });
    assert.deepEqual(workspaceHeaders({ ...astana, adminPanel: true }), { 'X-Organization-Id': '7', 'X-Admin-Panel': 'true' });
  });

  it('is named in every request: after sign-in they all go through fetchWithSession', () => {
    /** Запросы до входа и сама отправка. */
    const direct = ['lib/auth.ts', 'lib/session-core.ts', 'lib/session.ts'];
    const sources = sourcesOf('app', 'components', 'context', 'hooks', 'lib', 'modules', 'stores', 'utils', 'widgets');
    assert.ok(sources.length > 300, String(sources.length));
    const sending = sources.filter((path) => /\bfetch\(|XMLHttpRequest|axios/.test(readFileSync(join(root, path), 'utf8')));
    assert.deepEqual(sending.sort(), direct);
  });
});
