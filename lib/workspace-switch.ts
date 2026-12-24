import { organizationsApi } from '@/lib/organizations-api';
import { createWorkspaceSwitch } from '@/lib/organizations/workspace-switch';
import { useAuthStore } from '@/stores/auth-store';
import { useReopenStore } from '@/stores/reopen-store';

export const workspaceSwitch = createWorkspaceSwitch({
  api: organizationsApi,
  ownOrganizationId: () => useAuthStore.getState().account?.organization?.id,
  workspace: () => useAuthStore.getState().workspace,
  save: (workspace) => useAuthStore.getState().setWorkspace(workspace),
  reopen: (path) => useReopenStore.getState().reopen(path),
});
