import React from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Text, Card, Chip, Button, useTheme, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useBreedingPairs } from '../../contexts/BreedingPairsContext';
import { useBirds } from '../../contexts/BirdsContext';
import {
  BreedingPair,
  BreedingPairStatus,
  BREEDING_PAIR_STATUS_LABELS,
} from '../../types/breedingPair';
import { formatBR } from '../../utils/dates';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function CasaisScreen() {
  const nav = useNavigation<Nav>();
  const theme = useTheme();
  const { pairs, loading } = useBreedingPairs();

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (pairs.length === 0) {
    return (
      <SafeAreaView style={styles.empty}>
        <Text style={{ fontSize: 64, marginBottom: 16 }}>💞</Text>
        <Text variant="headlineSmall" style={styles.emptyTitle}>Nenhum casal formado</Text>
        <Text variant="bodyLarge" style={styles.emptyText}>
          Forme um casal para acompanhar posturas, ovoscopia, anilhamento e desmame com alertas
          automáticos no dia certo.
        </Text>
        <Button
          mode="contained"
          icon="plus"
          onPress={() => nav.navigate('PairCreate')}
          contentStyle={{ paddingVertical: 8 }}
        >
          Formar primeiro casal
        </Button>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <FlatList
        contentContainerStyle={{ padding: 16, paddingBottom: 96 }}
        data={pairs}
        keyExtractor={(p) => p.id}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        renderItem={({ item }) => <PairListItem pair={item} />}
      />
      <Button
        mode="contained"
        icon="plus"
        onPress={() => nav.navigate('PairCreate')}
        style={styles.fab}
        contentStyle={{ paddingVertical: 8 }}
      >
        Novo casal
      </Button>
    </View>
  );
}

function PairListItem({ pair }: { pair: BreedingPair }) {
  const nav = useNavigation<Nav>();
  const { birdsById } = useBirds();
  const male = birdsById.get(pair.maleId);
  const female = birdsById.get(pair.femaleId);
  const lastClutch = pair.clutches[pair.clutches.length - 1];

  function ringOf(id: string | undefined, fallback: string) {
    const b = id ? birdsById.get(id) : undefined;
    return b
      ? `${b.ringData.clubCode}-${b.ringData.sequential}/${b.ringData.year}`
      : fallback;
  }

  return (
    <Card mode="elevated" onPress={() => nav.navigate('PairDetail', { pairId: pair.id })}>
      <Card.Content>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="titleMedium" style={{ fontWeight: '700' }}>
            ♂ {ringOf(male?.id, '?')} × ♀ {ringOf(female?.id, '?')}
          </Text>
          <Chip compact>{BREEDING_PAIR_STATUS_LABELS[pair.status]}</Chip>
        </View>
        <Text variant="bodySmall" style={{ color: '#666', marginTop: 4 }}>
          Desde {formatBR(pair.startDate)} • {pair.clutches.length} postura
          {pair.clutches.length === 1 ? '' : 's'}
        </Text>
        {lastClutch && (
          <Text variant="bodySmall" style={{ color: '#555', marginTop: 4 }}>
            Última postura: {formatBR(lastClutch.layDate)} → nascimento previsto{' '}
            {formatBR(lastClutch.expectedHatchDate)}
          </Text>
        )}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, padding: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFBF0' },
  emptyTitle: { fontWeight: '700', marginBottom: 12, textAlign: 'center' },
  emptyText: { textAlign: 'center', color: '#555', marginBottom: 24 },
  fab: { position: 'absolute', bottom: 16, left: 16, right: 16 },
});
