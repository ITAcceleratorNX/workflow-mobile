import { apiTransport } from '@/lib/api-transport';
import { createSurveysApi } from '@/lib/surveys/api';

/** Готовый API-клиент, использующий авторизацию и обработку ошибок приложения. */
export const surveysApi = createSurveysApi(apiTransport);

export { createSurveysApi } from '@/lib/surveys/api';
export type { SurveysApi } from '@/lib/surveys/api';
