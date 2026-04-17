import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  TextInput,
  Button,
  Text,
  SegmentedButtons,
  useTheme,
  Snackbar,
  HelperText,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useBirds } from '../../contexts/BirdsContext';
import { Sex } from '../../types/common';
import { updateBird } from '../../services/birdsService';
import { formatBR } from '../../utils/dates';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type R = RouteProp<RootStackParamList, 'BirdEdit'>;

export function BirdEditScreen() {
  const nav = useNavigation<Nav>();
  const { params } = useRoute<R>();
  const theme = useTheme();
  const { birdsById } = useBirds();
  const bird = birdsById.get(params.birdId);

  const [birthDate, setBirthDate] = useState(bird?.birthDate ?? '');
  const [sex, setSex] = useState<Sex>(bird?.sex ?? Sex.Indeterminado);
  const [notes, setNotes] = useState(bird?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!bird) {
    return (
      <View style={styles.centered}>
        <Text>Ave não encontrada.</Text>
        <Button onPress={() => nav.goBack()}>Voltar</Button>
      </View>
    );
  }

  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(birthDate);

  async function handleSave() {
    if (!validDate) {
      setError('Data inválida. Use AAAA-MM-DD.');
      return;
    }
    setSaving(true);
    try {
      await updateBird(params.birdId, {
        birthDate,
        sex,
        notes: notes.trim() || undefined,
      });
      nav.goBack();
    } catch (e: any) {
      setError(e?.message ?? 'Falha ao salvar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text variant="bodySmall" style={{ color: '#666', marginBottom: 12 }}>
          Anilha e espécie não podem ser alteradas depois do cadastro (são a identidade da ave).
        </Text>

        <TextInput
          label="Data de nascimento (AAAA-MM-DD)"
          value={birthDate}
          onChangeText={setBirthDate}
          mode="outlined"
          keyboardType="numbers-and-punctuation"
          style={{ marginBottom: 4 }}
        />
        <HelperText type="info" visible>
          {validDate ? `Equivalente a ${formatBR(birthDate)}` : 'Exemplo: 2026-03-14'}
        </HelperText>

        <Text variant="bodyMedium" style={{ marginTop: 8, marginBottom: 6, color: '#555' }}>
          Sexo
        </Text>
        <SegmentedButtons
          value={sex}
          onValueChange={(v) => setSex(v as Sex)}
          buttons={[
            { value: Sex.Macho, label: 'Macho' },
            { value: Sex.Femea, label: 'Fêmea' },
            { value: Sex.Indeterminado, label: 'Indet.' },
          ]}
          style={{ marginBottom: 16 }}
        />

        <TextInput
          label="Observações"
          value={notes}
          onChangeText={setNotes}
          mode="outlined"
          multiline
          numberOfLines={4}
          style={{ marginBottom: 16 }}
        />

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button mode="outlined" onPress={() => nav.goBack()} style={{ flex: 1 }}>
            Cancelar
          </Button>
          <Button
            mode="contained"
            onPress={handleSave}
            loading={saving}
            disabled={saving}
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

const styles = StyleSheet.create({
  container: { padding: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
});
