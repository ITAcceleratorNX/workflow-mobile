import { apiTransport } from '@/lib/api-transport';
import { createOrganizationsApi } from '@/lib/organizations/api';

export const organizationsApi = createOrganizationsApi(apiTransport);
