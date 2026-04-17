import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import {
  TextInput,
  Button,
  Text,
  Card,
  useTheme,
  Snackbar,
  Divider,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, CommonActions } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { WizardStackParamList } from '../../navigation/types';
import { useWizard } from './WizardContext';
import { useAuth } from '../../contexts/AuthContext';
import { ProgressDots } from '../../components/ProgressDots';
import { createBird } from '../../services/birdsService';
import { replaceClutches } from '../../services/breedingPairsService';
import { useBreedingPairs } from '../../contexts/BreedingPairsContext';
import { BirdStatus, NewBirdInput } from '../../types/bird';
import { formatBR } from '../../utils/dates';
import { SEX_LABELS } from '../../types/common';
import { lookupSpecies, lookupClub } from '../../constants/birdData';

type Nav = NativeStackNavigationProp<WizardStackParamList, 'WizardStep3'>;

export function WizardStep3() {
  const nav = useNavigation<Nav>();
  const theme = useTheme();
  const { state, linkedClutch, reset } = useWizard();
  const { user } = useAuth();
  const { pairsById } = useBreedingPairs();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const species = lookupSpecies(state.speciesCode);
  const club = lookupClub(state.clubCode);

  async function handleSave() {
    if (!user) {
      setError('Sessão expirou. Faça login novamente.');
      return;
    }
    setSaving(true);
    try {
      const input: NewBirdInput = {
        ownerUid: user.uid,
        ringData: {
          federationSigla: state.federationSigla,
          clubCode: state.clubCode,
          breederNumber: state.breederNumber,
          sequential: state.sequential,
          year: state.year,
          bitolaMm: state.bitolaMm,
          color: state.ringColor,
        },
        speciesCode: state.speciesCode,
        nomenclatureFamily: state.nomenclatureFamily,
        birthDate: state.birthDate,
        sex: state.sex,
        fatherId: state.fatherId,
        motherId: state.motherId,
        status: BirdStatus.Ativo,
        photoUrls: [],
        notes: state.notes.trim() || undefined,
      };
      const newBirdId = await createBird(input);

      // Se o wizard foi aberto a partir de uma postura, vinculamos o filhote.
      if (linkedClutch) {
        const pair = pairsById.get(linkedClutch.pairId);
        if (pair) {
          const nextClutches = pair.clutches.map((c) => {
            if (c.id !== linkedClutch.clutchId) return c;
            const chickBirdIds = [...c.chickBirdIds, newBirdId];
            return {
              ...c,
              chickBirdIds,
              hatchedChicks: Math.max(c.hatchedChicks, chickBirdIds.length),
            };
          });
          await replaceClutches(pair.id, nextClutches);
        }
      }

      reset();
      // Volta direto para as Tabs fechando o modal do wizard.
      nav.getParent()?.dispatch(CommonActions.goBack());
      setTimeout(() => {
        Alert.alert(
          'Sucesso',
          linkedClutch
            ? 'Filhote cadastrado e vinculado à postura! 🐣'
            : 'Ave cadastrada com sucesso! 🐦',
        );
      }, 300);
    } catch (e: any) {
      setError(e?.message ?? 'Não foi possível salvar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <ProgressDots total={3} current={2} />

        <Text variant="titleLarge" style={styles.sectionTitle}>Revise os dados</Text>

        <Card style={styles.card}>
          <Card.Content>
            <SummaryRow label="Espécie" value={species ? `${species.code} — ${species.name}` : '—'} />
            <SummaryRow label="Família" value={state.nomenclatureFamily} />
            <Divider style={styles.divider} />
            <SummaryRow label="Federação" value={state.federationSigla} />
            <SummaryRow label="Clube" value={club ? `${club.code} — ${club.name}` : state.clubCode} />
            <SummaryRow label="Criador nº" value={state.breederNumber} />
            <SummaryRow label="Sequencial" value={state.sequential} />
            <SummaryRow label="Ano" value={String(state.year)} />
            <SummaryRow label="Bitola" value={`${state.bitolaMm.toFixed(1)} mm`} />
            <SummaryRow label="Cor" value={state.ringColor || '—'} />
            <Divider style={styles.divider} />
            <SummaryRow
              label="Nascimento"
              value={state.birthDate ? formatBR(state.birthDate) : '—'}
            />
            <SummaryRow label="Sexo" value={SEX_LABELS[state.sex]} />
            <SummaryRow label="Pai" value={state.fatherId ? '✓ vinculado' : '—'} />
            <SummaryRow label="Mãe" value={state.motherId ? '✓ vinculada' : '—'} />
          </Card.Content>
        </Card>

        <NotesEditor />

        <View style={styles.nav}>
          <Button mode="outlined" onPress={() => nav.goBack()} style={{ flex: 1 }}>
            Voltar
          </Button>
          <Button
            mode="contained"
            onPress={handleSave}
            loading={saving}
            disabled={saving}
            style={{ flex: 1 }}
            contentStyle={{ paddingVertical: 6 }}
          >
            Salvar ave
          </Button>
        </View>
      </ScrollView>

      <Snackbar visible={!!error} onDismiss={() => setError(null)} duration={4000}>
        {error}
      </Snackbar>
    </SafeAreaView>
  );
}

function NotesEditor() {
  // Componente separado para simplificar binding com o WizardContext.
  const { state, update } = useWizard();
  return (
    <TextInput
      label="Observações (opcional)"
      value={state.notes}
      onChangeText={(v) => update({ notes: v })}
      mode="outlined"
      multiline
      numberOfLines={4}
      style={{ marginTop: 8 }}
    />
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text variant="bodyMedium" style={{ color: '#666' }}>{label}</Text>
      <Text variant="bodyLarge" style={{ fontWeight: '600' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  sectionTitle: { fontWeight: '700', marginBottom: 12 },
  card: { backgroundColor: '#fff' },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  divider: { marginVertical: 6 },
  nav: { flexDirection: 'row', gap: 12, marginTop: 16 },
});
