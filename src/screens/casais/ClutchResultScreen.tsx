import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  Text,
  TextInput,
  Button,
  useTheme,
  Snackbar,
  HelperText,
  Card,
  Divider,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useBreedingPairs } from '../../contexts/BreedingPairsContext';
import { replaceClutches } from '../../services/breedingPairsService';
import { formatBR, todayISO } from '../../utils/dates';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type R = RouteProp<RootStackParamList, 'ClutchResult'>;

export function ClutchResultScreen() {
  const nav = useNavigation<Nav>();
  const { params } = useRoute<R>();
  const theme = useTheme();
  const { pairsById } = useBreedingPairs();

  const pair = pairsById.get(params.pairId);
  const clutch = pair?.clutches.find((c) => c.id === params.clutchId);

  const [actualHatchDate, setActualHatchDate] = useState(
    clutch?.actualHatchDate ?? todayISO(),
  );
  const [hatched, setHatched] = useState(String(clutch?.hatchedChicks ?? 0));
  const [notes, setNotes] = useState(clutch?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!pair || !clutch) {
    return (
      <View style={styles.centered}>
        <Text>Postura não encontrada.</Text>
        <Button onPress={() => nav.goBack()}>Voltar</Button>
      </View>
    );
  }

  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(actualHatchDate);
  const hatchedNum = Number(hatched);
  const validHatched = Number.isInteger(hatchedNum) && hatchedNum >= 0 && hatchedNum <= clutch.eggsLaid;
  const canSave = validDate && validHatched;

  async function handleSave() {
    if (!canSave || !pair || !clutch) return;
    setSaving(true);
    try {
      const updated = pair.clutches.map((c) =>
        c.id !== clutch.id
          ? c
          : {
              ...c,
              actualHatchDate,
              hatchedChicks: Math.max(hatchedNum, c.chickBirdIds.length),
              notes: notes.trim() || undefined,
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
        <Card mode="outlined" style={{ marginBottom: 16 }}>
          <Card.Content>
            <Text variant="titleSmall" style={{ fontWeight: '700' }}>
              Postura de {formatBR(clutch.layDate)}
            </Text>
            <Divider style={{ marginVertical: 6 }} />
            <Row label="Ovos postos" value={String(clutch.eggsLaid)} />
            <Row label="Nascimento previsto" value={formatBR(clutch.expectedHatchDate)} />
            <Row label="Filhotes já vinculados" value={String(clutch.chickBirdIds.length)} />
          </Card.Content>
        </Card>

        <TextInput
          label="Data efetiva do nascimento (AAAA-MM-DD)"
          value={actualHatchDate}
          onChangeText={setActualHatchDate}
          mode="outlined"
          keyboardType="numbers-and-punctuation"
          style={{ marginBottom: 4 }}
        />
        <HelperText type={validDate ? 'info' : 'error'} visible>
          {validDate ? formatBR(actualHatchDate) : 'Formato: AAAA-MM-DD'}
        </HelperText>

        <TextInput
          label={`Filhotes nascidos (0 — ${clutch.eggsLaid})`}
          value={hatched}
          onChangeText={setHatched}
          mode="outlined"
          keyboardType="number-pad"
          style={{ marginTop: 4, marginBottom: 4 }}
        />
        <HelperText type={validHatched ? 'info' : 'error'} visible>
          {validHatched
            ? `${Math.round((hatchedNum / clutch.eggsLaid) * 100)}% de fertilidade`
            : `Valor deve ser entre 0 e ${clutch.eggsLaid}.`}
        </HelperText>

        <TextInput
          label="Observações"
          value={notes}
          onChangeText={setNotes}
          mode="outlined"
          multiline
          numberOfLines={3}
          style={{ marginTop: 8, marginBottom: 16 }}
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
            Salvar resultado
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
