import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';

import { launchEnded } from '../launch';
import { actingAs, needsWorkspaceBar, renamed, sectionRoot, visitKey, workspaceHeaders } from '../workspace';
import { useReopenStore } from '../../stores/reopen-store';

const root = join(__dirname, '../..');
const sourcesOf = (...folders: string[]) =>
  folders.flatMap((folder) =>
    readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name) && !entry.parentPath.includes('__tests__'))
      .map((entry) => relative(root, join(entry.parentPath, entry.name)))
  );

const astana = { organizationId: 7, organizationName: 'Астана Парк', adminPanel: false };
const astanaPanel = { ...astana, adminPanel: true, cabinet: null };

describe('workspace', () => {
  it('names the organization the manager works with, and its panel only while it is open', () => {
    assert.deepEqual(workspaceHeaders(null), {});
    assert.deepEqual(workspaceHeaders(astana), { 'X-Organization-Id': '7' });
    assert.deepEqual(workspaceHeaders(astanaPanel), { 'X-Organization-Id': '7', 'X-Admin-Panel': 'true' });
  });

  it('is named in every request: after sign-in they all go through fetchWithSession', () => {
    /** Запросы до входа и сама отправка. */
    const direct = ['lib/auth.ts', 'lib/public-transport.ts', 'lib/session-core.ts', 'lib/session.ts'];
    const sources = sourcesOf('app', 'components', 'context', 'hooks', 'lib', 'modules', 'stores', 'utils', 'widgets');
    assert.ok(sources.length > 300, String(sources.length));
    const using = (call: RegExp) => sources.filter((path) => call.test(readFileSync(join(root, path), 'utf8'))).sort();
    assert.deepEqual(using(/\bfetch\(|XMLHttpRequest|axios/), direct);
    // Файл скачивает сама система: вход и организацию ей называет downloadHeaders.
    assert.deepEqual(using(/downloadAsync|uploadAsync|createDownloadResumable|createUploadTask|downloadFileAsync/), ['lib/analytics-export.ts']);
    assert.match(readFileSync(join(root, 'lib/analytics-export.ts'), 'utf8'), /headers: downloadHeaders,/);
  });

  it('gives the manager the administrator sections in the panel, and no own office in another organization', () => {
    const manager = { id: 1, full_name: 'Ермек Садыков', role: 'manager', office_id: 3, office: { name: 'Орбита' } };
    assert.equal(actingAs(manager, null), manager);
    assert.deepEqual(actingAs(manager, astana), { ...manager, office_id: null, office: null });
    assert.deepEqual(actingAs(manager, astanaPanel), { ...manager, role: 'admin-worker', office_id: null, office: null });
    // Профиль с сервера по-прежнему говорит «Руководитель», и панель от этого не закрывается.
    assert.equal(manager.role, 'manager');
  });

  it('tells apart whose data is on the screen', () => {
    const visits = [visitKey(null, astana), visitKey({ id: 1 }, null), visitKey({ id: 2 }, null), visitKey({ id: 1 }, astana), visitKey({ id: 1 }, astanaPanel)];
    assert.equal(visits[0], null);
    assert.equal(new Set(visits).size, visits.length);
    // Новое название — та же организация. Гость с id 0 — тоже вошедший.
    assert.equal(visitKey({ id: 1 }, { ...astana, organizationName: 'Астана Плаза' }), visits[3]);
    assert.notEqual(visitKey({ id: 0 }, null), null);
  });

  it('is renamed only when the organization is chosen', () => {
    assert.deepEqual(renamed(astanaPanel, { id: 7, name: 'Астана Плаза' }), { ...astanaPanel, organizationName: 'Астана Плаза' });
    assert.equal(renamed(astana, { id: 8, name: 'Самал' }), astana);
    assert.equal(renamed(null, { id: 7, name: 'Астана Плаза' }), null);
  });

  it('opens the section from its first screen: a record and filters belong to the previous organization', () => {
    const roots = {
      '/requests/15': '/requests',
      '/organizations/7': '/organizations',
      '/organizations/create': '/organizations',
      '/admin-worker/news-editor': '/admin-worker/news',
      '/client/teams/4': '/client/tasks',
      '/manager/statistics': '/manager/statistics',
      '/notifications': '/notifications',
      '/i/7': '/',
      '/': '/',
    };
    for (const [pathname, section] of Object.entries(roots)) assert.equal(sectionRoot(pathname), section);

    const screens = sourcesOf('app')
      .filter((path) => !path.endsWith('_layout.tsx'))
      .map((path) => `/${path.replace(/^app\/|\.tsx$/g, '').split('/').filter((part) => part !== 'index' && !part.startsWith('(')).join('/')}`);
    assert.ok(screens.length > 50, String(screens.length));
    const missing = screens.map((screen) => sectionRoot(screen.replaceAll(/\[\w+\]/g, '15'))).filter((section) => !screens.includes(section));
    assert.deepEqual(missing, []);
  });

  it('is named above the screens that do not show it themselves', () => {
    for (const pathname of ['/', '/requests', '/manager/statistics']) {
      assert.equal(needsWorkspaceBar(pathname, null), false);
      assert.equal(needsWorkspaceBar(pathname, astana), true);
      assert.equal(needsWorkspaceBar(pathname, astanaPanel), true);
    }
    for (const pathname of ['/organizations', '/organizations/7', '/admin-worker/office', '/admin-worker/office/7/rooms']) {
      for (const workspace of [astana, astanaPanel]) assert.equal(needsWorkspaceBar(pathname, workspace), false, pathname);
    }
  });

  it('closes every screen before the section opens again, once', () => {
    useReopenStore.getState().reopen('/requests');
    // Ссылка, с которой приложение запустили, больше не откроется.
    assert.equal(launchEnded(), true);
    assert.equal(useReopenStore.getState().closed, true);
    useReopenStore.getState().open();
    assert.equal(useReopenStore.getState().closed, false);
    assert.deepEqual([useReopenStore.getState().takeHref(), useReopenStore.getState().takeHref()], ['/requests', null]);
  });
});
