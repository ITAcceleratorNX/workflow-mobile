import assert from 'node:assert/strict';
import test from 'node:test';

import { createAsyncResource } from '../async-resource';
import { demoNewsItem, demoNewsItems, loadNews } from '../news-feed';

const FAILED = { ok: false as const, error: 'Нет соединения' };

test('a signed-in client gets the news of the server, an empty list included, never the demo news', async () => {
  const [item] = demoNewsItems();
  for (const data of [[], [{ ...item, id: '57', title: 'Отключение воды' }]]) {
    assert.equal(await loadNews(false, { demo: demoNewsItems, load: async () => ({ ok: true, data }) }), data);
  }
});

test('a failed load leaves the feed of a signed-in client empty and with an error to retry', async () => {
  const answers = [FAILED, { ok: true as const, data: [] }];
  const feed = createAsyncResource(
    () => loadNews(false, { demo: demoNewsItems, load: async () => answers.shift()! }),
    demoNewsItems().slice(0, 0)
  );
  await feed.refresh();
  assert.deepEqual(feed.getSnapshot(), { data: [], loading: false, error: FAILED.error });
  await feed.refresh();
  assert.deepEqual(feed.getSnapshot(), { data: [], loading: false, error: null });
});

test('a guest gets the demo news without a request and can open each of them', async () => {
  const load = async () => assert.fail('a guest must not ask the server');
  const feed = await loadNews(true, { demo: demoNewsItems, load });
  assert.ok(feed.length > 0);
  for (const item of feed) {
    assert.deepEqual(await loadNews(true, { demo: () => demoNewsItem(Number(item.id)), load }), item);
  }
  await assert.rejects(loadNews(true, { demo: () => demoNewsItem(9999), load }), /Новость не найдена/);
});
