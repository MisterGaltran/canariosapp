import React, { useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Card,
  useTheme,
  Snackbar,
  HelperText,
  Divider,
  Switch,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useBreedingPairs } from '../../contexts/BreedingPairsContext';
import { useBirds } from '../../contexts/BirdsContext';
import {
  buildClutch,
  replaceClutches,
} from '../../services/breedingPairsService';
import {
  buildClutchSchedule,
  DEFAULT_INCUBATION_DAYS,
  WEANING_OFFSET_DAYS,
  todayISO,
  formatBR,
} from '../../utils/dates';
import { scheduleClutchAlerts } from '../../utils/notifications';
import { useSetting, SETTING_KEYS } from '../../hooks/useSettings';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type R = RouteProp<RootStackParamList, 'ClutchCreate'>;

export function ClutchCreateScreen() {
  const nav = useNavigation<Nav>();
  const { params } = useRoute<R>();
  const theme = useTheme();
  const { pairsById } = useBreedingPairs();
  const { birdsById } = useBirds();
  const pair = pairsById.get(params.pairId);

  const [prefIncubation] = useSetting<number>(
    SETTING_KEYS.defaultIncubationDays,
    DEFAULT_INCUBATION_DAYS,
  );
  const [prefWeaning] = useSetting<number>(
    SETTING_KEYS.defaultWeaningDays,
    WEANING_OFFSET_DAYS,
  );
  const [prefAutoAlerts] = useSetting<boolean>(
    SETTING_KEYS.scheduleAlertsByDefault,
    true,
  );

  const [layDate, setLayDate] = useState(todayISO());
  const [eggs, setEggs] = useState('4');
  const [incubation, setIncubation] = useState(String(prefIncubation));
  const [weaning, setWeaning] = useState(String(prefWeaning));
  const [scheduleAlerts, setScheduleAlerts] = useState(prefAutoAlerts);
  const [notes, setNotes] = useState('');

  // Se as preferências mudarem enquanto a tela está aberta (ex: usuário acabou
  // de ajustar em Ajustes em outro stack), refletimos nos campos.
  React.useEffect(() => setIncubation(String(prefIncubation)), [prefIncubation]);
  React.useEffect(() => setWeaning(String(prefWeaning)), [prefWeaning]);
  React.useEffect(() => setScheduleAlerts(prefAutoAlerts), [prefAutoAlerts]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(layDate);
  const eggsNum = Number(eggs) || 0;
  const incubationNum = Number(incubation) || DEFAULT_INCUBATION_DAYS;
  const weaningNum = Number(weaning) || WEANING_OFFSET_DAYS;

  const preview = useMemo(() => {
    if (!validDate) return null;
    return buildClutchSchedule(layDate, incubationNum, weaningNum);
  }, [layDate, incubationNum, weaningNum, validDate]);

  if (!pair) {
    return (
      <View style={styles.centered}>
        <Text>Casal não encontrado.</Text>
        <Button onPress={() => nav.goBack()}>Voltar</Button>
      </View>
    );
  }

  const male = birdsById.get(pair.maleId);
  const female = birdsById.get(pair.femaleId);
  const pairLabel = `${male?.ringData.clubCode ?? '?'}-${male?.ringData.sequential ?? '?'} × ${
    female?.ringData.clubCode ?? '?'
  }-${female?.ringData.sequential ?? '?'}`;

  const canSave = validDate && eggsNum > 0 && incubationNum > 0 && weaningNum > 0;

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    try {
      const clutch = buildClutch({
        layDate,
        eggsLaid: eggsNum,
        incubationDays: incubationNum,
        weaningDays: weaningNum,
        notes: notes.trim() || undefined,
      });

      if (scheduleAlerts) {
        const ids = await scheduleClutchAlerts({
          pairLabel,
          ovoscopyDueDate: clutch.ovoscopyDueDate,
          bandingWindowStart: clutch.bandingWindowStart,
          weaningDueDate: clutch.weaningDueDate,
          pairId: pair!.id,
          clutchId: clutch.id,
        });
        clutch.alertIds = ids;
      }

      const next = [...pair!.clutches, clutch];
      await replaceClutches(pair!.id, next);
      nav.goBack();
    } catch (e: any) {
      setError(e?.message ?? 'Não foi possível registrar a postura.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text variant="bodySmall" style={{ color: '#666', marginBottom: 12 }}>
          Casal: {pairLabel}
        </Text>

        <TextInput
          label="Data da postura (AAAA-MM-DD)"
          value={layDate}
          onChangeText={setLayDate}
          mode="outlined"
          keyboardType="numbers-and-punctuation"
          style={{ marginBottom: 4 }}
        />
        <HelperText type={validDate ? 'info' : 'error'} visible>
          {validDate ? formatBR(layDate) : 'Formato: AAAA-MM-DD'}
        </HelperText>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
          <TextInput
            label="Nº de ovos"
            value={eggs}
            onChangeText={setEggs}
            mode="outlined"
            keyboardType="number-pad"
            style={{ flex: 1 }}
          />
          <TextInput
            label="Incubação (dias)"
            value={incubation}
            onChangeText={setIncubation}
            mode="outlined"
            keyboardType="number-pad"
            style={{ flex: 1 }}
          />
        </View>

        <TextInput
          label="Desmame (dias após nascimento)"
          value={weaning}
          onChangeText={setWeaning}
          mode="outlined"
          keyboardType="number-pad"
          style={{ marginTop: 12 }}
        />

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
              Agendar alertas no celular
            </Text>
            <Text variant="bodySmall" style={{ color: '#666' }}>
              Ovoscopia, anilhamento e desmame — nos dias certos.
            </Text>
          </View>
          <Switch value={scheduleAlerts} onValueChange={setScheduleAlerts} />
        </View>

        {preview && (
          <Card mode="outlined" style={{ marginTop: 12 }}>
            <Card.Content>
              <Text variant="titleSmall" style={{ fontWeight: '700', marginBottom: 6 }}>
                Cronograma previsto
              </Text>
              <Row label="Nascimento" value={formatBR(preview.expectedHatchDate)} />
              <Divider style={{ marginVertical: 4 }} />
              <Row label="🔦 Ovoscopia" value={formatBR(preview.ovoscopyDueDate)} />
              <Row
                label="💍 Anilhamento"
                value={`${formatBR(preview.bandingWindowStart)} — ${formatBR(preview.bandingWindowEnd)}`}
              />
              <Row label="🍼 Desmame" value={formatBR(preview.weaningDueDate)} />
            </Card.Content>
          </Card>
        )}

        <TextInput
          label="Observações (opcional)"
          value={notes}
          onChangeText={setNotes}
          mode="outlined"
          multiline
          numberOfLines={3}
          style={{ marginTop: 12, marginBottom: 16 }}
        />

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button mode="outlined" onPress={() => nav.goBack()} style={{ flex: 1 }}>
            Cancelar
          </Button>
          <Button
            mode="contained"
            onPress={handleSave}
            loading={saving}
            disabled={!canSave || saving}
            style={{ flex: 1 }}
            contentStyle={{ paddingVertical: 6 }}
          >
            Salvar postura
          </Button>
        </View>
      </ScrollView>
      <Snackbar visible={!!error} onDismiss={() => setError(null)} duration={4000}>
        {error}
      </Snackbar>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 }}>
      <Text variant="bodyMedium" style={{ color: '#666' }}>{label}</Text>
      <Text variant="bodyMedium" style={{ fontWeight: '600' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    padding: 12,
    backgroundColor: '#F5EEDC',
    borderRadius: 12,
  },
});
