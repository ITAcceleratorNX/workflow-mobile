import { useMemo } from 'react';

import { OrganizationPalettes, type OrganizationPalette } from '@/constants/organizations-theme';
import { useProductUi, type ProductUiTheme } from '@/hooks/use-product-ui';

/** Общая палитра и цвета раздела «Организации» для текущей темы. */
export function useOrganizationUi(): ProductUiTheme & { org: OrganizationPalette } {
  const ui = useProductUi();
  return useMemo(() => ({ ...ui, org: OrganizationPalettes[ui.scheme] }), [ui]);
}
