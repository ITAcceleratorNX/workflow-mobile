import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { AuthGlyph } from '@/components/auth/auth-glyph';
import { useAuthUi } from '@/hooks/use-auth-ui';
import { officeAddress } from '@/lib/client-registration/search';
import type { RegistrationOffice } from '@/lib/client-registration/types';
import { getImageUri } from '@/lib/image-uri';

interface OfficeCardProps {
  office: RegistrationOffice;
  style?: StyleProp<ViewStyle>;
}

/** БЦ, который уже выбран: в приглашении, в форме, в статусе запроса. */
export function OfficeCard({ office, style }: OfficeCardProps) {
  const ui = useAuthUi();
  return (
    <View style={[styles.card, { backgroundColor: ui.auth.card, borderColor: ui.auth.card }, style]}>
      <OfficeSummary office={office} address={officeAddress(office)} />
    </View>
  );
}

interface OfficeOptionProps {
  office: RegistrationOffice;
  chosen: boolean;
  onChoose: () => void;
}

/** БЦ в списке города. Город назван над списком, поэтому здесь только адрес. */
export function OfficeOption({ office, chosen, onChoose }: OfficeOptionProps) {
  const ui = useAuthUi();
  return (
    <Pressable
      onPress={onChoose}
      accessibilityRole="radio"
      accessibilityState={{ checked: chosen }}
      accessibilityLabel={`${office.name}, ${office.address}`}
      style={({ pressed }) => [
        styles.card,
        chosen
          ? { backgroundColor: ui.auth.chosenCard, borderColor: ui.accent }
          : { backgroundColor: ui.auth.card, borderColor: ui.auth.card },
        pressed && styles.pressed,
      ]}
    >
      <OfficeSummary office={office} address={office.address} />
      <View style={[styles.radio, chosen ? { backgroundColor: ui.accent } : { borderWidth: 1, borderColor: ui.auth.radio }]}>
        {chosen ? <AuthGlyph name="chosen" color={ui.onAccent} /> : null}
      </View>
    </Pressable>
  );
}

/** Название и адрес показываем целиком: одноимённые БЦ различаются только адресом. */
function OfficeSummary({ office, address }: { office: RegistrationOffice; address: string }) {
  const ui = useAuthUi();
  return (
    <>
      <Image
        source={getImageUri(office.photo)}
        style={[styles.photo, { backgroundColor: ui.auth.photo }]}
        contentFit="cover"
        accessible={false}
      />
      <View style={styles.texts}>
        <Text style={[styles.name, { color: ui.fg() }]}>{office.name}</Text>
        <Text style={[styles.address, { color: ui.auth.cardText }]}>{address}</Text>
      </View>
    </>
  );
}

/** Место карточки, пока список загружается. */
export function OfficeCardSkeleton() {
  const ui = useAuthUi();
  const block = { backgroundColor: ui.auth.card };
  return (
    <View style={[styles.card, styles.skeleton, { backgroundColor: ui.auth.field, borderColor: ui.auth.field }]}>
      <View style={[styles.photo, block]} />
      <View style={styles.lines}>
        <View style={[styles.nameLine, block]} />
        <View style={[styles.addressLine, block]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Рамка есть всегда: выбранная карточка не сдвигает соседние.
  card: { minHeight: 88, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderRadius: 15, padding: 10.5 },
  pressed: { opacity: 0.85 },
  photo: { width: 64, height: 64, borderRadius: 10 },
  texts: { flex: 1, gap: 4 },
  name: { fontSize: 16, lineHeight: 21, fontWeight: '600' },
  address: { fontSize: 14, lineHeight: 19 },
  radio: { width: 21, height: 21, alignItems: 'center', justifyContent: 'center', borderRadius: 10.5 },
  skeleton: { borderRadius: 14 },
  lines: { flex: 1, gap: 15, paddingLeft: 2 },
  nameLine: { width: 116, height: 13, borderRadius: 5 },
  addressLine: { width: 160, maxWidth: '100%', height: 10, borderRadius: 5 },
});
