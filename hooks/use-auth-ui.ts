import { useMemo } from 'react';

import { AuthPalettes, type AuthPalette } from '@/constants/auth-palette';
import { useProductUi, type ProductUiTheme } from '@/hooks/use-product-ui';

/** Общая палитра и цвета входа и регистрации для текущей темы. */
export function useAuthUi(): ProductUiTheme & { auth: AuthPalette } {
  const ui = useProductUi();
  return useMemo(() => ({ ...ui, auth: AuthPalettes[ui.scheme] }), [ui]);
}
