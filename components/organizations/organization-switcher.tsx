import { usePathname } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLoaded } from '@/hooks/use-loaded';
import { useOrganizationName } from '@/hooks/use-organization-name';
import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { useSubmission } from '@/hooks/use-submission';
import { organizationsApi } from '@/lib/organizations-api';
import type { OrganizationSummary } from '@/lib/organizations/types';
import { workspaceSwitch } from '@/lib/workspace-switch';
import { useAuthStore } from '@/stores/auth-store';

import { OrganizationButton } from './organization-button';
import { OrganizationGlyph } from './organization-glyph';
import { OrganizationNotice } from './organization-notice';

/** Зазор между кнопкой и меню. */
const MENU_GAP = 9;

/** Выбор рабочей организации: его видит только Руководитель. После выбора раздел открывается заново. */
export function OrganizationSwitcher() {
  const ui = useOrganizationUi();
  const name = useOrganizationName();
  const trigger = useRef<View>(null);
  /** Нижний край кнопки на экране; null — меню закрыто. */
  const [below, setBelow] = useState<number | null>(null);
  const opened = below !== null;

  const open = () => trigger.current?.measureInWindow((_x, y, _width, height) => setBelow(y + height));

  return (
    <>
      <Pressable
        ref={trigger}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`Рабочая организация: ${name ?? 'не загружена'}`}
        accessibilityState={{ expanded: opened }}
        style={({ pressed }) => [styles.trigger, { backgroundColor: ui.org.card }, pressed && styles.pressed]}
      >
        <Text numberOfLines={1} style={[styles.triggerLabel, { color: ui.fg() }]}>
          {name ?? 'Организация'}
        </Text>
        <OrganizationGlyph name={opened ? 'up' : 'down'} color={ui.fg()} />
      </Pressable>
      {below !== null ? <OrganizationMenu top={below + MENU_GAP} current={name} onClose={() => setBelow(null)} /> : null}
    </>
  );
}

interface OrganizationMenuProps {
  top: number;
  /** С какой организацией идёт работа. */
  current: string | undefined;
  onClose: () => void;
}

/** Список загружается при каждом открытии: организацию могли переименовать или заблокировать. */
function OrganizationMenu({ top, current, onClose }: OrganizationMenuProps) {
  const ui = useOrganizationUi();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { data: organizations, failure, reload } = useLoaded(organizationsApi.list);
  const { saving, submit } = useSubmission();
  const [target, setTarget] = useState<OrganizationSummary | null>(null);
  const [refusal, setRefusal] = useState('');

  const close = () => {
    if (!saving) onClose();
  };

  /** Отказ объясняет само меню: прежний выбор остался, а повторить можно тем же касанием. */
  const choose = async (organization: OrganizationSummary) => {
    const result = await submit(() => {
      setTarget(organization);
      setRefusal('');
      return workspaceSwitch.select(organization.id, pathname);
    });
    if (!result || result.ok) return;
    const stays = `Не удалось сменить организацию. Вы продолжаете работать в ${current ?? 'прежней'}.`;
    const blocked = result.code === 'ORGANIZATION_BLOCKED';
    setRefusal(blocked ? `${stays} Организация «${organization.name}» заблокирована.` : `${stays} Попробуйте перейти в «${organization.name}» ещё раз.`);
    if (blocked) void reload();
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="Закрыть список" />
      <View pointerEvents="none" style={[styles.dim, { top }]} />
      <View accessibilityViewIsModal style={[styles.place, { top, bottom: insets.bottom + 16 }]} pointerEvents="box-none">
        <View style={[styles.menu, { backgroundColor: ui.org.card, borderColor: ui.org.line }]}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={[styles.title, { color: ui.fg() }]}>
              Рабочая организация
            </Text>
            <Text style={[styles.hint, { color: ui.fg(0.63) }]}>При смене организации фильтр офиса сбросится.</Text>
          </View>
          {refusal ? <OrganizationNotice tone="failed">{refusal}</OrganizationNotice> : null}
          {organizations ? (
            <ScrollView style={styles.scroll} contentContainerStyle={styles.list}>
              {organizations.map((organization) => (
                <OrganizationRow
                  key={organization.id}
                  organization={organization}
                  disabled={saving}
                  busy={saving && target?.id === organization.id}
                  onChoose={() => choose(organization)}
                  onClose={close}
                />
              ))}
            </ScrollView>
          ) : failure ? (
            <>
              <Text accessibilityRole="alert" style={[styles.rowLabel, { color: ui.fg() }]}>
                Не удалось загрузить организации
              </Text>
              <OrganizationButton title="Повторить" onPress={reload} style={styles.retry} />
            </>
          ) : (
            <ActivityIndicator accessibilityLabel="Загружаем организации" color={ui.fg(0.6)} style={styles.loading} />
          )}
        </View>
      </View>
    </Modal>
  );
}

interface OrganizationRowProps {
  organization: OrganizationSummary;
  disabled: boolean;
  /** Идёт переход в эту организацию. */
  busy: boolean;
  onChoose: () => void;
  onClose: () => void;
}

function OrganizationRow({ organization: { id, name, status }, disabled, busy, onChoose, onClose }: OrganizationRowProps) {
  const ui = useOrganizationUi();
  const chosen = useAuthStore(({ workspace, account }) => (workspace?.organizationId ?? account?.organization?.id) === id);
  const blocked = status === 'blocked';
  return (
    <Pressable
      onPress={chosen ? onClose : onChoose}
      disabled={disabled || blocked}
      accessibilityRole="menuitem"
      accessibilityState={{ selected: chosen, disabled: disabled || blocked, busy }}
      style={({ pressed }) => [styles.row, chosen ? { backgroundColor: ui.org.noticeSoft } : pressed && { backgroundColor: ui.fg(0.06) }]}
    >
      <Text style={[styles.rowLabel, styles.rowName, { color: chosen ? ui.org.notice : ui.fg(blocked ? 0.5 : 1) }]}>{name}</Text>
      {busy ? (
        <ActivityIndicator size="small" color={ui.fg(0.6)} style={styles.busy} />
      ) : blocked ? (
        <Text style={[styles.blocked, { color: ui.fg(0.5) }]}>Заблокирована</Text>
      ) : chosen ? (
        <OrganizationGlyph name="check" color={ui.org.notice} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  trigger: { flexShrink: 1, minHeight: 35, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8 },
  triggerLabel: { flexShrink: 1, fontSize: 14, lineHeight: 19, fontWeight: '500' },
  pressed: { opacity: 0.7 },
  dim: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.46)' },
  place: { position: 'absolute', left: 16, right: 16, alignItems: 'flex-end' },
  menu: { width: 316, maxWidth: '100%', maxHeight: '100%', gap: 12, borderWidth: 1, borderRadius: 12, padding: 10 },
  heading: { gap: 3 },
  title: { fontSize: 14, lineHeight: 17, fontWeight: '600' },
  hint: { fontSize: 13, lineHeight: 16 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  list: { gap: 3 },
  row: { minHeight: 37, flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 12, padding: 10 },
  rowName: { flex: 1 },
  rowLabel: { fontSize: 14, lineHeight: 17, fontWeight: '500' },
  // Не выше подписи: строка под ожиданием не растёт.
  busy: { height: 17 },
  blocked: { fontSize: 11, lineHeight: 13 },
  retry: { minHeight: 40, borderRadius: 10 },
  loading: { paddingVertical: 10 },
});
