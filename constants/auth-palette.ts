/** Цвета входа и регистрации (Figma «tmk»), которых нет в общей палитре `ProductUi`. Тёмные — из макета. */
export interface AuthPalette {
  /** Поле шага: телефон, код, поиск. Ещё — карточка, пока БЦ загружаются. */
  field: string;
  /** Поле формы входа и профиля. */
  formField: string;
  formFieldLine: string;
  /** Поле со списком. */
  select: string;
  selectLine: string;
  selectHint: string;
  placeholder: string;
  /** Пояснение под заголовком, значки поиска и списка. */
  muted: string;
  /** Карточка БЦ и строка города. */
  card: string;
  cardText: string;
  /** Вместо фотографии БЦ. */
  photo: string;
  chosenCard: string;
  radio: string;
  menu: string;
  menuLine: string;
  menuChosen: string;
  onMenuChosen: string;
  /** Ссылка и текстовая кнопка. */
  link: string;
  /** Главная кнопка, пока форма не заполнена. */
  dim: string;
  onDim: string;
  /** Главная кнопка, когда подтверждать нечего, и пока запрос отправляется. */
  neutral: string;
  onNeutral: string;
  /** Ответ на месте кнопки: «Запрос ещё на проверке». */
  result: string;
  onResult: string;
  noticeSoft: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
}

export const AuthPalettes: Record<'light' | 'dark', AuthPalette> = {
  dark: {
    field: '#1C1C1E',
    formField: '#1B1B1B',
    formFieldLine: '#252525',
    select: '#000000',
    selectLine: '#303030',
    selectHint: '#808080',
    placeholder: '#A8A8B0',
    muted: '#ACACB2',
    card: '#242426',
    cardText: '#C2C2C7',
    photo: '#373739',
    chosenCard: '#32231E',
    radio: '#818187',
    menu: '#2B2B2E',
    menuLine: '#414144',
    menuChosen: '#3B302B',
    onMenuChosen: '#FF8956',
    link: '#FF804A',
    dim: '#713014',
    onDim: '#B4A19A',
    neutral: '#343436',
    onNeutral: '#98989E',
    result: '#0F2732',
    onResult: '#45BDF0',
    noticeSoft: '#392218',
    success: '#62D7A5',
    successSoft: '#12382B',
    danger: '#FF8984',
    dangerSoft: '#3F2222',
  },
  light: {
    field: '#FFFFFF',
    formField: '#FFFFFF',
    formFieldLine: '#D1D1D6',
    select: '#FFFFFF',
    selectLine: '#D1D1D6',
    selectHint: '#6E6E73',
    placeholder: '#6E6E73',
    muted: '#5F5F66',
    card: '#FFFFFF',
    cardText: '#5F5F66',
    photo: '#E5E5EA',
    chosenCard: '#FCE9DF',
    radio: '#8E8E93',
    menu: '#FFFFFF',
    menuLine: '#D1D1D6',
    menuChosen: '#FCE9DF',
    onMenuChosen: '#B8400E',
    link: '#B8400E',
    dim: '#F3C9B6',
    onDim: '#7A3E22',
    neutral: '#E5E5EA',
    onNeutral: '#6E6E73',
    result: '#DDF1FB',
    onResult: '#0B5F85',
    noticeSoft: '#FCE9DF',
    success: '#0B6B49',
    successSoft: '#DDF5E9',
    danger: '#B42318',
    dangerSoft: '#FDECEA',
  },
};
