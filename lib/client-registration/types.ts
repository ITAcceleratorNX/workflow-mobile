/** БЦ в каталоге и в приглашении: только публичные сведения. */
export interface RegistrationOffice {
  id: number;
  name: string;
  city: string;
  address: string;
  photo: string | null;
}

/** `none` — запроса на этот номер нет. */
export type RegistrationStatus = 'none' | 'pending' | 'approved' | 'rejected';

/** Что с регистрацией номера и в какой БЦ его запрос. */
export interface RegistrationState {
  status: RegistrationStatus;
  office: RegistrationOffice | null;
}

/** Ответ на верный код из SMS: токен открывает остальные шаги регистрации, входом он не служит. */
export interface PhoneConfirmation extends RegistrationState {
  registration_token: string;
}

export type RegistrationRole = 'client' | 'executor';

/** Компания клиента или категория услуг исполнителя. У каждого БЦ свои. */
export interface RegistrationGroup {
  id: number;
  name: string;
}

/** Тело запроса на регистрацию. Номер телефона сервис берёт из токена. */
export interface RegistrationForm {
  full_name: string;
  office_id: number;
  role: RegistrationRole;
  password: string;
  company_id?: number;
  company_other_name?: string;
  service_category_id?: number;
}
