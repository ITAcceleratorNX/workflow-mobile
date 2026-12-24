import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  getRequestActions,
  getRequestPrimaryActions,
  type GetActionsParams,
  type RequestUserRole,
} from '@/components/requests/request-action-config';

const AUTHOR = 5;
const HEAD = 9;
const ADMIN = 3;

type Card = {
  status: string;
  category?: string;
  taken?: number | null;
  userId?: number;
  userRole?: RequestUserRole;
  executors?: object[];
};

/** Меню и нижние кнопки карточки с одной подзаявкой; все обработчики экрана подключены. */
function labels({
  status, category = 'Техника', taken = null, userId = HEAD, userRole = 'department-head', executors = [],
}: Card) {
  const subRequest = { id: 1, status, category: { name: category }, executors };
  const request = { id: 10, status, client_id: AUTHOR, taken_by_admin_id: taken, requests: [subRequest] };
  const noop = () => {};
  const params = {
    request, subRequest, userRole, userId,
    onShare: noop, onOpenComments: noop, onStaffStartGroup: noop, onAdminCompleteGroup: noop,
    onAssignExecutor: noop, onChangeExecutors: noop, onClientConfirm: noop, onClientRemark: noop,
  } as unknown as GetActionsParams;
  return {
    menu: getRequestActions(params).map((action) => action.label),
    buttons: getRequestPrimaryActions(params).map((action) => action.label),
  };
}

const READ_ONLY = { menu: ['Поделиться ссылкой', 'Комментарии'], buttons: ['Поделиться заявкой'] };

describe('request actions of the head', () => {
  it('run a request until the admin takes it, then only read it', () => {
    const cases: [Card, string[], string[]][] = [
      [{ status: 'awaiting_assignment' }, ['Завершить без назначения', 'Назначить исполнителей'], ['Завершить']],
      [{ status: 'assigned', executors: [{}] }, ['Завершить без назначения', 'Изменить исполнителей'], ['Завершить']],
      [{ status: 'execution' }, ['Завершить без назначения', 'Изменить исполнителей'], ['Завершить']],
      [
        { status: 'awaiting_assignment', category: 'Административные вопросы' },
        ['Взять в работу', 'Завершить заявку'], ['Взять в работу', 'Завершить'],
      ],
    ];
    for (const [card, menu, buttons] of cases) {
      const name = `${card.category ?? 'Техника'} ${card.status}`;
      assert.deepEqual(labels(card), {
        menu: ['Поделиться ссылкой', 'Комментировать', ...menu],
        buttons: [...buttons, 'Поделиться заявкой'],
      }, name);
      assert.deepEqual(labels({ ...card, taken: ADMIN }), READ_ONLY, `${name}, taken by the admin`);
    }
  });

  it('leave them the author of their own request even when the admin took it', () => {
    const own = { userId: AUTHOR, taken: ADMIN };
    assert.deepEqual(labels({ ...own, status: 'awaiting_confirmation' }), {
      menu: ['Поделиться ссылкой', 'Комментировать', 'Подтвердить', 'Есть замечания'],
      buttons: ['Подтвердить', 'Есть замечания', 'Поделиться заявкой'],
    });
    assert.deepEqual(labels({ ...own, status: 'execution' }).menu, ['Поделиться ссылкой', 'Комментировать']);
    assert.deepEqual(labels({ status: 'awaiting_confirmation', taken: ADMIN }), READ_ONLY, 'someone else\'s request');
  });

  it('do not take the request away from the admin', () => {
    const admin = labels({ status: 'execution', taken: ADMIN, userRole: 'admin-worker', userId: ADMIN });
    assert.ok(admin.menu.includes('Завершить без назначения'));
    assert.ok(admin.buttons.includes('Завершить'));
  });
});
