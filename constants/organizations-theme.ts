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
  /** Выбранная строка и предупреждение. */
  notice: string;
  noticeSoft: string;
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
    notice: '#FF8A50',
    noticeSoft: '#3A2414',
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
    notice: '#9A3B0C',
    noticeSoft: '#FCE9DF',
    success: '#0B6B49',
    successSoft: '#DDF5E9',
    danger: '#B42318',
    dangerSoft: '#FDECEA',
  },
};
