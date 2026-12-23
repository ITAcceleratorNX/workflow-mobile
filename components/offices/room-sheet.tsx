import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { RoomEquipmentEditor } from '@/components/booking/flow/room-equipment-editor';
import { ConfirmAction } from '@/components/organizations/confirm-action';
import { FormActions } from '@/components/organizations/form-actions';
import { OrganizationButton } from '@/components/organizations/organization-button';
import { OrganizationField } from '@/components/organizations/organization-field';
import { OrganizationSheet, useSheetLock } from '@/components/organizations/organization-sheet';
import { useOrganizationForm } from '@/hooks/use-organization-form';
import { useOrganizationUi } from '@/hooks/use-organization-ui';
import type { ApiResponse } from '@/lib/api-transport';
import { roomsApi } from '@/lib/offices-api';
import { roomForm, type OfficeRoom } from '@/lib/offices/rooms';

interface RoomSheetProps {
  officeId: number;
  /** Нет — добавляют новую. */
  room?: OfficeRoom;
  refresh: () => Promise<void>;
  onClose: () => void;
}

/** Переговорная: добавить, изменить или удалить. Закрывается уже над новым списком. */
export function RoomSheet({ officeId, room, refresh, onClose }: RoomSheetProps) {
  const [removing, setRemoving] = useState(false);
  const thenRefresh = async <T,>(result: ApiResponse<T>) => {
    if (result.ok) await refresh();
    return result;
  };

  return (
    <OrganizationSheet title={removing ? 'Удалить переговорную?' : room ? 'Редактировать переговорную' : 'Добавить переговорную'} onClose={onClose}>
      {room && removing ? (
        <ConfirmAction
          text={`Переговорная «${room.name}» будет удалена, забронировать её больше не получится.`}
          label="Удалить"
          savingLabel="Удаление…"
          failed="Не удалось удалить переговорную. Повторите попытку."
          send={async () => thenRefresh(await roomsApi.remove(room.id))}
          onDone={onClose}
          onRefused={refresh}
          onCancel={() => setRemoving(false)}
        />
      ) : (
        <RoomForm officeId={officeId} room={room} thenRefresh={thenRefresh} onRefused={refresh} onRemove={() => setRemoving(true)} onClose={onClose} />
      )}
    </OrganizationSheet>
  );
}

interface RoomFormProps {
  officeId: number;
  room?: OfficeRoom;
  thenRefresh: (result: ApiResponse<OfficeRoom>) => Promise<ApiResponse<OfficeRoom>>;
  onRefused: () => void;
  onRemove: () => void;
  onClose: () => void;
}

function RoomForm({ officeId, room, thenRefresh, onRefused, onRemove, onClose }: RoomFormProps) {
  const ui = useOrganizationUi();
  // Форма помнит значения, с которыми открылась: список под шторкой может обновиться.
  const [form] = useState(() => roomForm(room));
  const [equipment, setEquipment] = useState(room?.equipment ?? []);
  const { field, message, saving, submit } = useOrganizationForm(form, {
    send: async (fields) => {
      const draft = { ...fields, equipment };
      return thenRefresh(await (room ? roomsApi.change(room.id, draft) : roomsApi.create(officeId, draft)));
    },
    onDone: onClose,
    onRefused,
  });
  useSheetLock(saving);

  return (
    <>
      <OrganizationField label="Название" maxLength={255} {...field('name')} />
      <View style={styles.row}>
        <View style={styles.column}>
          <OrganizationField label="Этаж" keyboardType="number-pad" {...field('floor')} />
        </View>
        <View style={styles.column}>
          <OrganizationField label="Вместимость" keyboardType="number-pad" {...field('capacity')} />
        </View>
      </View>
      <View style={styles.equipment} pointerEvents={saving ? 'none' : 'auto'}>
        <Text style={[styles.label, { color: ui.fg() }]}>Оснащение</Text>
        <RoomEquipmentEditor
          value={equipment}
          onChange={setEquipment}
          colors={{ text: ui.fg(), textMuted: ui.fg(0.6), primary: ui.accent, border: ui.org.controlLine }}
        />
      </View>
      {room ? <OrganizationButton look="sheet" tone="text" title="Удалить переговорную" disabled={saving} onPress={onRemove} /> : null}
      <FormActions label="Сохранить" savingLabel="Сохранение…" saving={saving} message={message} onSubmit={submit} onCancel={onClose} />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  column: { flex: 1 },
  equipment: { gap: 7 },
  label: { fontSize: 14, lineHeight: 19, fontWeight: '500' },
});
