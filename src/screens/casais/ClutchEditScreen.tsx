import React, { useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Card,
  Divider,
  useTheme,
  Snackbar,
  HelperText,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useBreedingPairs } from '../../contexts/BreedingPairsContext';
import { useBirds } from '../../contexts/BirdsContext';
import { replaceClutches } from '../../services/breedingPairsService';
import { buildClutchSchedule, formatBR } from '../../utils/dates';
import {
  cancelClutchAlerts,
  scheduleClutchAlerts,
} from '../../utils/notifications';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type R = RouteProp<RootStackParamList, 'ClutchEdit'>;

export function ClutchEditScreen() {
  const nav = useNavigation<Nav>();
  const { params } = useRoute<R>();
  const theme = useTheme();
  const { pairsById } = useBreedingPairs();
  const { birdsById } = useBirds();

  const pair = pairsById.get(params.pairId);
  const clutch = pair?.clutches.find((c) => c.id === params.clutchId);

  const [layDate, setLayDate] = useState(clutch?.layDate ?? '');
  const [eggs, setEggs] = useState(String(clutch?.eggsLaid ?? 0));
  const [incubation, setIncubation] = useState(String(clutch?.incubationDays ?? 13));
  const [weaning, setWeaning] = useState('30');
  const [notes, setNotes] = useState(clutch?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(layDate);
  const eggsNum = Number(eggs);
  const incNum = Number(incubation);
  const weanNum = Number(weaning);
  const canSave =
    validDate &&
    Number.isInteger(eggsNum) && eggsNum >= 0 &&
    Number.isInteger(incNum) && incNum > 0 &&
    Number.isInteger(weanNum) && weanNum > 0;

  const preview = useMemo(() => {
    if (!validDate) return null;
    return buildClutchSchedule(layDate, incNum, weanNum);
  }, [layDate, incNum, weanNum, validDate]);

  if (!pair || !clutch) {
    return (
      <View style={styles.centered}>
        <Text>Postura não encontrada.</Text>
        <Button onPress={() => nav.goBack()}>Voltar</Button>
      </View>
    );
  }

  const male = birdsById.get(pair.maleId);
  const female = birdsById.get(pair.femaleId);
  const pairLabel = `${male?.ringData.clubCode ?? '?'}-${male?.ringData.sequential ?? '?'} × ${
    female?.ringData.clubCode ?? '?'
  }-${female?.ringData.sequential ?? '?'}`;

  async function handleSave() {
    if (!canSave || !pair || !clutch) return;
    setSaving(true);
    try {
      const sched = buildClutchSchedule(layDate, incNum, weanNum);

      // Se havia alertas agendados, cancela os antigos e reagenda.
      let alertIds = clutch.alertIds ?? null;
      if (alertIds) {
        await cancelClutchAlerts(alertIds);
        alertIds = await scheduleClutchAlerts({
          pairLabel,
          ovoscopyDueDate: sched.ovoscopyDueDate,
          bandingWindowStart: sched.bandingWindowStart,
          weaningDueDate: sched.weaningDueDate,
          pairId: pair.id,
          clutchId: clutch.id,
        });
      }

      const updated = pair.clutches.map((c) =>
        c.id !== clutch.id
          ? c
          : {
              ...c,
              layDate,
              eggsLaid: eggsNum,
              incubationDays: incNum,
              expectedHatchDate: sched.expectedHatchDate,
              ovoscopyDueDate: sched.ovoscopyDueDate,
              bandingWindowStart: sched.bandingWindowStart,
              bandingWindowEnd: sched.bandingWindowEnd,
              weaningDueDate: sched.weaningDueDate,
              notes: notes.trim() || undefined,
              alertIds: alertIds ?? undefined,
            },
      );
      await replaceClutches(pair.id, updated);
      nav.goBack();
    } catch (e: any) {
      setError(e?.message ?? 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <TextInput
          label="Data da postura (AAAA-MM-DD)"
          value={layDate}
          onChangeText={setLayDate}
          mode="outlined"
          keyboardType="numbers-and-punctuation"
        />
        <HelperText type={validDate ? 'info' : 'error'} visible>
          {validDate ? formatBR(layDate) : 'Formato: AAAA-MM-DD'}
        </HelperText>

        <View style={{ flexDirection: 'row', gap: 12 }}>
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

        {preview && (
          <Card mode="outlined" style={{ marginTop: 12 }}>
            <Card.Content>
              <Text variant="titleSmall" style={{ fontWeight: '700', marginBottom: 6 }}>
                Novo cronograma
              </Text>
              <Row label="Nascimento" value={formatBR(preview.expectedHatchDate)} />
              <Divider style={{ marginVertical: 4 }} />
              <Row label="🔦 Ovoscopia" value={formatBR(preview.ovoscopyDueDate)} />
              <Row
                label="💍 Anilhamento"
                value={`${formatBR(preview.bandingWindowStart)} — ${formatBR(preview.bandingWindowEnd)}`}
              />
              <Row label="🍼 Desmame" value={formatBR(preview.weaningDueDate)} />
              {clutch.alertIds ? (
                <Text variant="bodySmall" style={{ color: '#5B8C3E', marginTop: 8 }}>
                  Alertas ativos serão reagendados automaticamente.
                </Text>
              ) : null}
            </Card.Content>
          </Card>
        )}

        <TextInput
          label="Observações"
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
            Salvar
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
});
