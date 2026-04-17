import React, { useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Menu,
  TouchableRipple,
  useTheme,
  Snackbar,
  HelperText,
  Card,
  Chip,
} from 'react-native-paper';
import {
  calculateRelationshipCoefficient,
  findSharedAncestors,
} from '../../utils/genetics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useBirds } from '../../contexts/BirdsContext';
import { useAuth } from '../../contexts/AuthContext';
import { Sex } from '../../types/common';
import { Bird } from '../../types/bird';
import { BreedingPairStatus, NewBreedingPairInput } from '../../types/breedingPair';
import { createBreedingPair } from '../../services/breedingPairsService';
import { todayISO, formatBR } from '../../utils/dates';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function PairCreateScreen() {
  const nav = useNavigation<Nav>();
  const theme = useTheme();
  const { user } = useAuth();
  const { activeBirds, birdsById } = useBirds();

  const males = useMemo(() => activeBirds.filter((b) => b.sex === Sex.Macho), [activeBirds]);
  const females = useMemo(() => activeBirds.filter((b) => b.sex === Sex.Femea), [activeBirds]);

  const [maleId, setMaleId] = useState<string | null>(null);
  const [femaleId, setFemaleId] = useState<string | null>(null);

  const consanguinity = useMemo(() => {
    if (!maleId || !femaleId) return null;
    const shared = findSharedAncestors(maleId, femaleId, birdsById, 4);
    if (shared.length === 0) return null;
    const f = calculateRelationshipCoefficient(maleId, femaleId, birdsById, 4);
    return { shared, f };
  }, [maleId, femaleId, birdsById]);
  const [startDate, setStartDate] = useState(todayISO());
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(startDate);
  const canSave = !!(maleId && femaleId && validDate && user);

  async function handleSave() {
    if (!canSave || !user) return;
    setSaving(true);
    try {
      const input: NewBreedingPairInput = {
        ownerUid: user.uid,
        maleId: maleId!,
        femaleId: femaleId!,
        startDate,
        status: BreedingPairStatus.Ativo,
        notes: notes.trim() || undefined,
      };
      await createBreedingPair(input);
      nav.goBack();
    } catch (e: any) {
      setError(e?.message ?? 'Não foi possível criar o casal.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <BirdPicker
          label="Macho"
          icon="gender-male"
          options={males}
          selectedId={maleId}
          onSelect={setMaleId}
          emptyText="Cadastre um macho ativo primeiro."
        />
        <BirdPicker
          label="Fêmea"
          icon="gender-female"
          options={females}
          selectedId={femaleId}
          onSelect={setFemaleId}
          emptyText="Cadastre uma fêmea ativa primeiro."
        />

        {consanguinity && (
          <Card
            mode="outlined"
            style={{
              marginBottom: 12,
              borderColor: consanguinity.f >= 0.0625 ? '#B3261E' : '#D9A404',
            }}
          >
            <Card.Content>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Text variant="titleSmall" style={{ fontWeight: '700' }}>
                  ⚠️ Atenção: consanguinidade detectada
                </Text>
              </View>
              <Text variant="bodyMedium">
                Coeficiente estimado: <Text style={{ fontWeight: '700' }}>{(consanguinity.f * 100).toFixed(2)}%</Text>
              </Text>
              <Text variant="bodySmall" style={{ color: '#666', marginTop: 4 }}>
                {consanguinity.shared.length} ancestral(is) comum(ns). Acima de 6.25% (primos em 1º grau)
                o cruzamento é desaconselhado, salvo para fixação intencional.
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {consanguinity.shared.slice(0, 6).map((s) => {
                  const b = birdsById.get(s.id);
                  const label = b
                    ? `${b.ringData.clubCode}-${b.ringData.sequential}`
                    : s.id.slice(0, 6);
                  return (
                    <Chip key={s.id} compact mode="outlined">
                      {label}
                    </Chip>
                  );
                })}
              </View>
            </Card.Content>
          </Card>
        )}

        <TextInput
          label="Data de formação (AAAA-MM-DD)"
          value={startDate}
          onChangeText={setStartDate}
          mode="outlined"
          keyboardType="numbers-and-punctuation"
          style={{ marginTop: 4 }}
        />
        <HelperText type="info" visible>
          {validDate ? `Equivalente a ${formatBR(startDate)}` : 'Formato: AAAA-MM-DD'}
        </HelperText>

        <TextInput
          label="Observações (opcional)"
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
            Formar casal
          </Button>
        </View>
      </ScrollView>
      <Snackbar visible={!!error} onDismiss={() => setError(null)} duration={4000}>
        {error}
      </Snackbar>
    </SafeAreaView>
  );
}

function BirdPicker({
  label,
  icon,
  options,
  selectedId,
  onSelect,
  emptyText,
}: {
  label: string;
  icon: string;
  options: Bird[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  emptyText: string;
}) {
  const [visible, setVisible] = useState(false);
  const selected = options.find((b) => b.id === selectedId);
  const displayValue = selected
    ? `${selected.ringData.clubCode}-${selected.ringData.sequential}/${selected.ringData.year}`
    : '';

  return (
    <>
      <Menu
        visible={visible}
        onDismiss={() => setVisible(false)}
        anchor={
          <TouchableRipple onPress={() => setVisible(true)}>
            <TextInput
              label={label}
              value={displayValue}
              mode="outlined"
              editable={false}
              left={<TextInput.Icon icon={icon} />}
              right={<TextInput.Icon icon="menu-down" onPress={() => setVisible(true)} />}
              pointerEvents="none"
              style={{ marginBottom: 4 }}
            />
          </TouchableRipple>
        }
      >
        {options.length === 0 ? (
          <Menu.Item title={emptyText} disabled />
        ) : (
          options.map((b) => (
            <Menu.Item
              key={b.id}
              title={`${b.ringData.clubCode}-${b.ringData.sequential}/${b.ringData.year}`}
              onPress={() => {
                onSelect(b.id);
                setVisible(false);
              }}
            />
          ))
        )}
      </Menu>
      {options.length === 0 && (
        <HelperText type="info" visible>{emptyText}</HelperText>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
});
