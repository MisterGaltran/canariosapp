import React from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import {
  Text,
  Card,
  Button,
  Chip,
  Divider,
  useTheme,
  IconButton,
  List,
  TouchableRipple,
  Icon,
} from 'react-native-paper';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useBreedingPairs } from '../../contexts/BreedingPairsContext';
import { useBirds } from '../../contexts/BirdsContext';
import {
  BreedingPairStatus,
  BREEDING_PAIR_STATUS_LABELS,
  ClutchEvent,
} from '../../types/breedingPair';
import { BIRD_STATUS_LABELS } from '../../types/bird';
import {
  updatePairStatus,
  deleteBreedingPair,
  replaceClutches,
} from '../../services/breedingPairsService';
import { todayISO, formatBR } from '../../utils/dates';
import { cancelClutchAlerts } from '../../utils/notifications';
import { buildPairTimeline } from '../../utils/pairTimeline';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type R = RouteProp<RootStackParamList, 'PairDetail'>;

export function PairDetailScreen() {
  const nav = useNavigation<Nav>();
  const { params } = useRoute<R>();
  const theme = useTheme();
  const { pairsById } = useBreedingPairs();
  const { birdsById } = useBirds();

  const pair = pairsById.get(params.pairId);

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

  function ringOf(id: string | undefined) {
    const b = id ? birdsById.get(id) : undefined;
    return b
      ? `${b.ringData.clubCode}-${b.ringData.sequential}/${b.ringData.year}`
      : '?';
  }

  async function handleClose() {
    Alert.alert('Encerrar casal?', 'O histórico é mantido.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Encerrar',
        onPress: async () => {
          try {
            await updatePairStatus(pair!.id, BreedingPairStatus.Encerrado, todayISO());
          } catch (e: any) {
            Alert.alert('Erro', e?.message ?? 'Falha ao encerrar.');
          }
        },
      },
    ]);
  }

  async function handleDelete() {
    Alert.alert(
      'Remover casal?',
      'Todas as posturas registradas serão perdidas. Alertas agendados serão cancelados.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              for (const c of pair!.clutches) {
                if (c.alertIds) await cancelClutchAlerts(c.alertIds);
              }
              await deleteBreedingPair(pair!.id);
              nav.goBack();
            } catch (e: any) {
              Alert.alert('Erro', e?.message ?? 'Falha ao remover.');
            }
          },
        },
      ],
    );
  }

  async function handleRemoveClutch(c: ClutchEvent) {
    Alert.alert('Remover esta postura?', '', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          if (c.alertIds) await cancelClutchAlerts(c.alertIds);
          const next = pair!.clutches.filter((x) => x.id !== c.id);
          await replaceClutches(pair!.id, next);
        },
      },
    ]);
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={styles.container}>
        <Card mode="elevated" style={{ backgroundColor: '#fff' }}>
          <Card.Content>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text variant="titleLarge" style={{ fontWeight: '700' }}>
                ♂ {ringOf(male?.id)} × ♀ {ringOf(female?.id)}
              </Text>
              <Chip compact>{BREEDING_PAIR_STATUS_LABELS[pair.status]}</Chip>
            </View>
            <Text variant="bodySmall" style={{ color: '#666', marginTop: 4 }}>
              Formado em {formatBR(pair.startDate)}
              {pair.endDate ? ` • Encerrado em ${formatBR(pair.endDate)}` : ''}
            </Text>
            {pair.notes ? (
              <Text variant="bodyMedium" style={{ marginTop: 8 }}>{pair.notes}</Text>
            ) : null}
          </Card.Content>
        </Card>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          <Button
            mode="contained"
            icon="egg"
            onPress={() => nav.navigate('ClutchCreate', { pairId: pair.id })}
            style={{ flex: 1 }}
            contentStyle={{ paddingVertical: 4 }}
            disabled={pair.status === BreedingPairStatus.Encerrado}
          >
            Registrar postura
          </Button>
        </View>

        <Text variant="titleMedium" style={styles.section}>
          Posturas ({pair.clutches.length})
        </Text>

        {pair.clutches.length === 0 ? (
          <Card mode="outlined">
            <Card.Content>
              <Text variant="bodyMedium" style={{ textAlign: 'center', color: '#666' }}>
                Nenhuma postura registrada ainda.
              </Text>
            </Card.Content>
          </Card>
        ) : (
          [...pair.clutches]
            .sort((a, b) => b.layDate.localeCompare(a.layDate))
            .map((c) => (
              <Card mode="outlined" key={c.id} style={{ marginBottom: 10 }}>
                <Card.Content>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text variant="titleSmall" style={{ fontWeight: '700' }}>
                      Postura {formatBR(c.layDate)}
                    </Text>
                    <View style={{ flexDirection: 'row' }}>
                      <IconButton
                        icon="pencil-outline"
                        onPress={() => nav.navigate('ClutchEdit', { pairId: pair!.id, clutchId: c.id })}
                      />
                      <IconButton
                        icon="clipboard-check-outline"
                        onPress={() => nav.navigate('ClutchResult', { pairId: pair!.id, clutchId: c.id })}
                      />
                      <IconButton icon="delete-outline" onPress={() => handleRemoveClutch(c)} />
                    </View>
                  </View>
                  <Row label="Ovos" value={String(c.eggsLaid)} />
                  <Row
                    label="Nascimento previsto"
                    value={`${formatBR(c.expectedHatchDate)} (+${c.incubationDays}d)`}
                  />
                  <Divider style={{ marginVertical: 6 }} />
                  <Row label="🔦 Ovoscopia" value={formatBR(c.ovoscopyDueDate)} />
                  <Row
                    label="💍 Anilhamento"
                    value={`${formatBR(c.bandingWindowStart)} — ${formatBR(c.bandingWindowEnd)}`}
                  />
                  <Row label="🍼 Desmame" value={formatBR(c.weaningDueDate)} />
                  {c.alertIds ? (
                    <Text variant="bodySmall" style={{ color: '#5B8C3E', marginTop: 6 }}>
                      ✓ Alertas agendados
                    </Text>
                  ) : null}
                  {c.notes ? (
                    <Text variant="bodySmall" style={{ marginTop: 6 }}>{c.notes}</Text>
                  ) : null}

                  <Divider style={{ marginVertical: 8 }} />
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text variant="bodySmall" style={{ color: '#666' }}>
                      Filhotes registrados: {c.chickBirdIds.length} / {c.hatchedChicks}
                    </Text>
                    <Button
                      mode="text"
                      icon="plus"
                      compact
                      onPress={() =>
                        nav.navigate('BirdWizard', {
                          screen: 'WizardStep1',
                          linkedPairId: pair!.id,
                          linkedClutchId: c.id,
                          birthDate: c.actualHatchDate ?? c.expectedHatchDate,
                          year: Number((c.actualHatchDate ?? c.expectedHatchDate).slice(0, 4)),
                          fatherId: pair!.maleId,
                          motherId: pair!.femaleId,
                        })
                      }
                    >
                      Registrar filhote
                    </Button>
                  </View>
                </Card.Content>
              </Card>
            ))
        )}

        <Divider style={{ marginVertical: 16 }} />

        <Text variant="titleMedium" style={styles.section}>
          Linha do tempo
        </Text>
        <PairTimeline pairId={pair.id} />

        <Divider style={{ marginVertical: 16 }} />

        <Text variant="titleMedium" style={styles.section}>
          Filhotes desta família
        </Text>
        <OffspringList pairId={pair.id} />

        <Divider style={{ marginVertical: 16 }} />

        <List.Section>
          <List.Subheader>Ações</List.Subheader>
          {pair.status === BreedingPairStatus.Ativo && (
            <Button mode="outlined" icon="stop-circle-outline" onPress={handleClose} style={styles.btn}>
              Encerrar casal
            </Button>
          )}
          <Button
            mode="text"
            icon="delete-outline"
            textColor={theme.colors.error}
            onPress={handleDelete}
            style={styles.btn}
          >
            Remover definitivamente
          </Button>
        </List.Section>
      </View>
    </ScrollView>
  );
}

function PairTimeline({ pairId }: { pairId: string }) {
  const nav = useNavigation<Nav>();
  const { pairsById } = useBreedingPairs();
  const { birdsById } = useBirds();
  const pair = pairsById.get(pairId);
  if (!pair) return null;

  const events = buildPairTimeline(pair, birdsById);

  return (
    <View>
      {events.map((e, idx) => (
        <View key={`${e.kind}-${e.date}-${idx}`} style={{ flexDirection: 'row', paddingVertical: 8 }}>
          <View style={{ width: 32, alignItems: 'center', paddingTop: 2 }}>
            <Icon source={e.icon} size={20} />
            {idx < events.length - 1 && (
              <View style={{ width: 2, flex: 1, backgroundColor: '#E0DAC5', marginTop: 4 }} />
            )}
          </View>
          <TouchableRipple
            onPress={() => {
              if (e.birdId) nav.navigate('BirdDetail', { birdId: e.birdId });
            }}
            style={{ flex: 1 }}
          >
            <View style={{ flex: 1 }}>
              <Text variant="bodySmall" style={{ color: '#666' }}>{formatBR(e.date)}</Text>
              <Text variant="bodyMedium" style={{ fontWeight: '600' }}>{e.title}</Text>
              {e.description && (
                <Text variant="bodySmall" style={{ color: '#555' }}>{e.description}</Text>
              )}
            </View>
          </TouchableRipple>
        </View>
      ))}
    </View>
  );
}

function OffspringList({ pairId }: { pairId: string }) {
  const nav = useNavigation<Nav>();
  const { pairsById } = useBreedingPairs();
  const { birdsById } = useBirds();
  const pair = pairsById.get(pairId);
  if (!pair) return null;
  const chickIds = pair.clutches.flatMap((c) => c.chickBirdIds);
  const chicks = chickIds
    .map((id) => birdsById.get(id))
    .filter((b): b is NonNullable<typeof b> => !!b);

  if (chicks.length === 0) {
    return (
      <Card mode="outlined">
        <Card.Content>
          <Text variant="bodyMedium" style={{ textAlign: 'center', color: '#666' }}>
            Nenhum filhote registrado ainda. Use "Registrar filhote" em uma postura para vinculá-lo.
          </Text>
        </Card.Content>
      </Card>
    );
  }

  return (
    <View>
      {chicks.map((b) => {
        const ring = `${b.ringData.clubCode}-${b.ringData.sequential}/${b.ringData.year}`;
        return (
          <Card
            key={b.id}
            mode="outlined"
            style={{ marginBottom: 8 }}
            onPress={() => nav.navigate('BirdDetail', { birdId: b.id })}
          >
            <Card.Content>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text variant="titleSmall" style={{ fontWeight: '700' }}>{ring}</Text>
                  <Text variant="bodySmall" style={{ color: '#666' }}>
                    Nascido em {formatBR(b.birthDate)}
                  </Text>
                </View>
                <Chip compact>{BIRD_STATUS_LABELS[b.status]}</Chip>
              </View>
            </Card.Content>
          </Card>
        );
      })}
    </View>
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
  section: { fontWeight: '700', marginVertical: 12 },
  btn: { marginVertical: 4 },
});
