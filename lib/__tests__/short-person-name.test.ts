import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { shortPersonName } from '../short-person-name';

describe('shortPersonName', () => {
  it('puts the initial before the surname, whichever order the full name is written in', () => {
    for (const [full, short] of [
      ['Алия Омарова', 'А. Омарова'],
      ['Омарова Алия', 'А. Омарова'],
      ['Садыков Алексей Маратович', 'А. Садыков'],
      ['Алексей Маратович Садыков', 'А. Садыков'],
      ['Ахметов Айдос Ерланұлы', 'А. Ахметов'],
      ['  Вишневская   Анна ', 'А. Вишневская'],
      ['лев Королёв', 'Л. Королёв'],
    ]) assert.equal(shortPersonName(full), short, full);
  });

  it('keeps the first word when the surname cannot be told from the name', () => {
    assert.equal(shortPersonName('Ким Мария Ивановна'), 'Ким М.');
    assert.equal(shortPersonName('Яков Ким'), 'Яков К.');
    assert.equal(shortPersonName('Руководитель'), 'Руководитель');
    for (const nobody of ['', '  ', null, undefined]) assert.equal(shortPersonName(nobody), '');
  });
});
