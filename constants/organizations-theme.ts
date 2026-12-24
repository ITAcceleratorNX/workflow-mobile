/** Цвета раздела «Организации» (Figma «tmk»), которых нет в общей палитре `ProductUi`. Тёмные — из макета. */
export interface OrganizationPalette {
  /** Карточка, переключатель организаций, меню. */
  card: string;
  /** Рамка меню и баннера, разделители. */
  line: string;
  /** Поле и дорожка переключателя внутри шторки. */
  field: string;
  /** Ссылка, текстовая кнопка, занятые места. */
  link: string;
  /** Кнопка внутри карточки, её рамка и дорожка шкалы. */
  control: string;
  controlLine: string;
  /** Выбранная строка и предупреждение. */
  notice: string;
  noticeSoft: string;
  /** Фон сообщения о занятых местах, текст — `link`. */
  limitSoft: string;
  /** БЦ добавлен вместе с категориями услуг. */
  added: string;
  addedSoft: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
}

export const OrganizationPalettes: Record<'light' | 'dark', OrganizationPalette> = {
  dark: {
    card: '#232325',
    line: '#3A3A3C',
    field: '#2C2C2E',
    link: '#E95F35',
    control: '#303033',
    controlLine: '#48484A',
    notice: '#FF8A50',
    noticeSoft: '#3A2414',
    limitSoft: 'rgba(233, 95, 53, 0.16)',
    added: '#22C55E',
    addedSoft: '#0E3B2B',
    success: '#71DBA3',
    successSoft: '#203A30',
    danger: '#FF9292',
    dangerSoft: '#412829',
  },
  light: {
    card: '#FFFFFF',
    line: '#D1D1D6',
    field: '#F2F2F7',
    link: '#B8400E',
    control: '#F2F2F7',
    controlLine: '#D1D1D6',
    notice: '#9A3B0C',
    noticeSoft: '#FCE9DF',
    limitSoft: '#FCE9DF',
    added: '#0B6B49',
    addedSoft: '#DDF5E9',
    success: '#0B6B49',
    successSoft: '#DDF5E9',
    danger: '#B42318',
    dangerSoft: '#FDECEA',
  },
};
