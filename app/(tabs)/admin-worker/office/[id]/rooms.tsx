import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyPanel } from '@/components/offices/office-empty';
import { OfficesState, useRouteOffice } from '@/components/offices/offices-provider';
import { RoomSheet } from '@/components/offices/room-sheet';
import { OrganizationButton } from '@/components/organizations/organization-button';
import { OrganizationGlyph } from '@/components/organizations/organization-glyph';
import { OrganizationScreen, OrganizationState } from '@/components/organizations/organization-screen';
import { useBackToOffices } from '@/hooks/use-back-to-offices';
import { useLoaded } from '@/hooks/use-loaded';
import { useOrganizationUi } from '@/hooks/use-organization-ui';
import { roomsApi } from '@/lib/offices-api';
import { roomPlace, type OfficeRoom } from '@/lib/offices/rooms';

/** Переговорные БЦ. В макете их нет, но другого места для них в приложении тоже нет. */
export default function OfficeRoomsScreen() {
  const { back } = useBackToOffices();
  const office = useRouteOffice();
  if (office) return <Rooms key={office.id} officeId={office.id} officeName={office.name} onBack={back} />;
  return (
    <OrganizationScreen title="Переговорные" onBack={back}>
      <OfficesState />
    </OrganizationScreen>
  );
}

function Rooms({ officeId, officeName, onBack }: { officeId: number; officeName: string; onBack: () => void }) {
  const { data: rooms, failure, reload } = useLoaded(useCallback((signal: AbortSignal) => roomsApi.list(officeId, signal), [officeId]));
  /** Открытая шторка: переговорная или `new` — новая. */
  const [opened, setOpened] = useState<OfficeRoom | 'new' | null>(null);

  return (
    <OrganizationScreen title="Переговорные" subtitle={officeName} onBack={onBack} onRefresh={reload}>
      {failure ? (
        <OrganizationState failed title="Не удалось загрузить переговорные" action={{ label: 'Повторить', onPress: reload }} />
      ) : !rooms ? (
        <OrganizationState loading title="Загружаем переговорные…" />
      ) : (
        <>
          {rooms.length ? (
            rooms.map((room) => <RoomCard key={room.id} room={room} onPress={() => setOpened(room)} />)
          ) : (
            <EmptyPanel title="Переговорных ещё нет" text="Добавьте первую, чтобы её можно было бронировать." />
          )}
          <OrganizationButton
            title="Добавить переговорную"
            icon={(color) => <OrganizationGlyph name="plus" color={color} />}
            onPress={() => setOpened('new')}
            style={{ minHeight: 48, gap: 7 }}
          />
        </>
      )}
      {opened ? (
        <RoomSheet officeId={officeId} room={opened === 'new' ? undefined : opened} refresh={reload} onClose={() => setOpened(null)} />
      ) : null}
    </OrganizationScreen>
  );
}

function RoomCard({ room, onPress }: { room: OfficeRoom; onPress: () => void }) {
  const ui = useOrganizationUi();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, { backgroundColor: ui.org.card, borderColor: ui.fg(0.08) }, pressed && styles.pressed]}
    >
      <View style={styles.info}>
        <Text style={[styles.name, { color: ui.fg() }]}>{room.name}</Text>
        <Text style={[styles.text, { color: ui.fg(0.5) }]}>{roomPlace(room)}</Text>
        {room.equipment?.length ? <Text style={[styles.text, { color: ui.fg(0.5) }]}>{room.equipment.join(', ')}</Text> : null}
      </View>
      <OrganizationGlyph name="forward" color={ui.fg(0.55)} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 17, padding: 16 },
  info: { flex: 1, gap: 5 },
  name: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  text: { fontSize: 14, lineHeight: 19 },
  pressed: { opacity: 0.7 },
});
