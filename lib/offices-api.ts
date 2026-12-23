import { apiTransport } from '@/lib/api-transport';
import { createOfficesApi } from '@/lib/offices/api';
import { createRoomsApi } from '@/lib/offices/rooms';

export const officesApi = createOfficesApi(apiTransport);
export const roomsApi = createRoomsApi(apiTransport);
