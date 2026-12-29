import { createClientRegistrationApi } from '@/lib/client-registration/api';
import { publicTransport } from '@/lib/public-transport';

export const clientRegistrationApi = createClientRegistrationApi(publicTransport);
