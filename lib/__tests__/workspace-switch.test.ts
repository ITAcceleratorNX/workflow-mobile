import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { ApiResponse } from '../api-transport';
import type { OrganizationReference } from '../organizations/types';
import { createWorkspaceSwitch } from '../organizations/workspace-switch';
import type { Workspace } from '../workspace';

const TMK = { id: 1, name: 'TMK Limited', status: 'active' } as OrganizationReference;
const ASTANA = { id: 2, name: 'Астана Парк', status: 'active' } as OrganizationReference;
const SAMAL = { id: 3, name: 'Самал', status: 'active' } as OrganizationReference;
const BLOCKED = { id: 4, name: 'Алатау', status: 'blocked' } as OrganizationReference;

type Answer = ApiResponse<OrganizationReference> | Promise<ApiResponse<OrganizationReference>>;

/** Приложение с сервисом: `steps` — что произошло и в каком порядке. */
function app({ workspace = null, own = TMK.id, answer }: { workspace?: Workspace | null; own?: number | null; answer?: Answer } = {}) {
  const steps: unknown[][] = [];
  const visit = (action: string) => async (id: number) => {
    steps.push([action, id]);
    return answer ?? { ok: true as const, data: [TMK, ASTANA, SAMAL, BLOCKED].find((organization) => organization.id === id)! };
  };
  const workspaceSwitch = createWorkspaceSwitch({
    api: { select: visit('select'), openPanel: visit('open panel'), closePanel: visit('close panel') },
    ownOrganizationId: () => own ?? undefined,
    workspace: () => workspace,
    save: (next) => steps.push(['save', next]),
    reopen: (path) => steps.push(['reopen', path]),
  });
  return { steps, workspaceSwitch };
}

const chosen = ({ id, name }: OrganizationReference) => ({ organizationId: id, organizationName: name });
const cabinetOf = (organization: OrganizationReference) => ({ ...chosen(organization), adminPanel: false });
const panelOf = (organization: OrganizationReference, cabinet: ReturnType<typeof chosen> | null = null) => ({ ...chosen(organization), adminPanel: true, cabinet });

describe('workspace switch', () => {
  it('saves the choice after the service agrees and opens the section again', async () => {
    const { steps, workspaceSwitch } = app();
    assert.equal((await workspaceSwitch.select(ASTANA.id, '/requests/15')).ok, true);
    assert.deepEqual(steps, [['select', 2], ['save', cabinetOf(ASTANA)], ['reopen', '/requests']]);
  });

  it('does not name the own organization in requests, unless it is not known yet', async () => {
    const known = app({ workspace: cabinetOf(ASTANA) });
    await known.workspaceSwitch.select(TMK.id, '/organizations');
    assert.deepEqual(known.steps[1], ['save', null]);

    const unknown = app({ workspace: cabinetOf(ASTANA), own: null });
    await unknown.workspaceSwitch.select(TMK.id, '/organizations');
    assert.deepEqual(unknown.steps[1], ['save', cabinetOf(TMK)]);
  });

  it('changes nothing after a refusal or when the organization was blocked meanwhile', async () => {
    const lost = { ok: false as const, error: 'Нет соединения с сервером' };
    for (const act of ['select', 'openPanel'] as const) {
      const refused = app({ answer: lost });
      assert.equal(await refused.workspaceSwitch[act](ASTANA.id, '/organizations'), lost);
      assert.equal(refused.steps.length, 1);

      const blocked = app();
      const result = await blocked.workspaceSwitch[act](BLOCKED.id, '/organizations');
      assert.deepEqual([result.ok, !result.ok && result.code], [false, 'ORGANIZATION_BLOCKED']);
      assert.equal(blocked.steps.length, 1);
    }
  });

  it('opens the panel on the offices and remembers whom the manager worked with', async () => {
    const own = app();
    await own.workspaceSwitch.openPanel(ASTANA.id);
    assert.deepEqual(own.steps, [['open panel', 2], ['save', panelOf(ASTANA)], ['reopen', '/admin-worker/office']]);

    const other = app({ workspace: cabinetOf(SAMAL) });
    await other.workspaceSwitch.openPanel(ASTANA.id);
    assert.deepEqual(other.steps[1], ['save', panelOf(ASTANA, chosen(SAMAL))]);
  });

  it('leads back to the card and to the previous choice, even if the exit was not recorded', async () => {
    for (const answer of [undefined, { ok: false as const, error: 'Произошла ошибка', status: 500 }]) {
      const { steps, workspaceSwitch } = app({ workspace: panelOf(ASTANA, chosen(SAMAL)), answer });
      await workspaceSwitch.leavePanel();
      assert.deepEqual(steps, [['close panel', 2], ['save', cabinetOf(SAMAL)], ['reopen', '/organizations/2']]);
    }
    const fromOwn = app({ workspace: panelOf(ASTANA) });
    await fromOwn.workspaceSwitch.leavePanel();
    assert.deepEqual(fromOwn.steps[1], ['save', null]);

    const outside = app({ workspace: cabinetOf(ASTANA) });
    await outside.workspaceSwitch.leavePanel();
    assert.deepEqual(outside.steps, []);
  });

  it('does not keep the manager in the panel while the service is silent', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { steps, workspaceSwitch } = app({ workspace: panelOf(ASTANA), answer: new Promise(() => {}) });
    const leaving = workspaceSwitch.leavePanel();
    t.mock.timers.tick(1499);
    await Promise.resolve();
    assert.deepEqual(steps, [['close panel', 2]]);
    t.mock.timers.tick(1);
    await leaving;
    assert.deepEqual(steps.at(-1), ['reopen', '/organizations/2']);
  });
});
