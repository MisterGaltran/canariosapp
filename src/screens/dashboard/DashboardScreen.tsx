import React, { useMemo } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Card, Button, useTheme, ActivityIndicator, Chip } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useBirds } from '../../contexts/BirdsContext';
import { useBreedingPairs } from '../../contexts/BreedingPairsContext';
import { useInventory } from '../../contexts/InventoryContext';
import { BirdStatus } from '../../types/bird';
import { Sex } from '../../types/common';
import { buildUpcomingEvents } from '../../utils/upcomingEvents';
import { formatBR, todayISO } from '../../utils/dates';
import { daysUntilExpiry } from '../../services/inventoryService';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function DashboardScreen() {
  const nav = useNavigation<Nav>();
  const theme = useTheme();
  const { birds, activeBirds, birdsById, loading } = useBirds();
  const { pairs } = useBreedingPairs();
  const { lowStock, expiringSoon, expired } = useInventory();

  const upcoming = useMemo(
    () =>
      buildUpcomingEvents(pairs, (p) => {
        const male = birdsById.get(p.maleId);
        const female = birdsById.get(p.femaleId);
        const m = male ? `${male.ringData.clubCode}-${male.ringData.sequential}` : '?';
        const f = female ? `${female.ringData.clubCode}-${female.ringData.sequential}` : '?';
        return `♂ ${m} × ♀ ${f}`;
      }, 8),
    [pairs, birdsById],
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (birds.length === 0) {
    return <EmptyState onAdd={() => nav.navigate('BirdWizard', { screen: 'WizardStep1' })} />;
  }

  const males = activeBirds.filter((b) => b.sex === Sex.Macho).length;
  const females = activeBirds.filter((b) => b.sex === Sex.Femea).length;
  const sold = birds.filter((b) => b.status === BirdStatus.Vendido).length;
  const deceased = birds.filter((b) => b.status === BirdStatus.Obito).length;

  const today = todayISO();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={styles.container}>
        <Text variant="titleLarge" style={styles.greeting}>Seu plantel</Text>

        <View style={styles.row}>
          <StatCard label="Ativas" value={activeBirds.length} color={theme.colors.primary} />
          <StatCard label="Machos" value={males} color="#2E6BD9" />
        </View>
        <View style={styles.row}>
          <StatCard label="Fêmeas" value={females} color="#D94E8B" />
          <StatCard label="Vendidas" value={sold} color="#5B8C3E" />
        </View>
        <View style={styles.row}>
          <StatCard label="Óbitos" value={deceased} color="#888" />
          <StatCard label="Total" value={birds.length} color="#8B5A2B" />
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          <Button
            mode="contained"
            icon="plus"
            onPress={() => nav.navigate('BirdWizard', { screen: 'WizardStep1' })}
            contentStyle={{ paddingVertical: 4 }}
            style={{ flex: 1 }}
          >
            Nova ave
          </Button>
          <Button
            mode="outlined"
            icon="chart-bar"
            onPress={() => nav.navigate('Relatorios')}
            contentStyle={{ paddingVertical: 4 }}
            style={{ flex: 1 }}
          >
            Relatórios
          </Button>
        </View>

        {(lowStock.length > 0 || expiringSoon.length > 0 || expired.length > 0) && (
          <>
            <Text variant="titleLarge" style={[styles.greeting, { marginTop: 24 }]}>
              Avisos do estoque
            </Text>
            {expired.slice(0, 3).map((it) => (
              <Card
                key={`exp-${it.id}`}
                mode="outlined"
                style={{ marginBottom: 8, borderColor: theme.colors.error }}
                onPress={() => nav.navigate('InventoryItemEdit', { itemId: it.id })}
              >
                <Card.Content>
                  <Text variant="titleSmall" style={{ fontWeight: '700', color: theme.colors.error }}>
                    ❌ {it.name} — vencido
                  </Text>
                  <Text variant="bodySmall" style={{ color: '#666' }}>
                    Validade em {it.expiryDate ? formatBR(it.expiryDate) : '—'}
                  </Text>
                </Card.Content>
              </Card>
            ))}
            {expiringSoon.slice(0, 3).map((it) => {
              const d = daysUntilExpiry(it.expiryDate);
              return (
                <Card
                  key={`soon-${it.id}`}
                  mode="outlined"
                  style={{ marginBottom: 8 }}
                  onPress={() => nav.navigate('InventoryItemEdit', { itemId: it.id })}
                >
                  <Card.Content>
                    <Text variant="titleSmall" style={{ fontWeight: '700' }}>
                      ⏳ {it.name} — vence em {d}d
                    </Text>
                    <Text variant="bodySmall" style={{ color: '#666' }}>
                      {it.quantity} {it.unit} em estoque
                    </Text>
                  </Card.Content>
                </Card>
              );
            })}
            {lowStock.slice(0, 3).map((it) => (
              <Card
                key={`low-${it.id}`}
                mode="outlined"
                style={{ marginBottom: 8 }}
                onPress={() => nav.navigate('InventoryItemEdit', { itemId: it.id })}
              >
                <Card.Content>
                  <Text variant="titleSmall" style={{ fontWeight: '700' }}>
                    📉 {it.name} — estoque baixo
                  </Text>
                  <Text variant="bodySmall" style={{ color: '#666' }}>
                    {it.quantity} {it.unit} (mínimo configurado: {it.lowStockThreshold})
                  </Text>
                </Card.Content>
              </Card>
            ))}
          </>
        )}

        <Text variant="titleLarge" style={[styles.greeting, { marginTop: 24 }]}>
          Próximos manejos
        </Text>

        {upcoming.length === 0 ? (
          <Card mode="outlined">
            <Card.Content>
              <Text variant="bodyMedium" style={{ textAlign: 'center', color: '#666' }}>
                Nenhum manejo agendado. Registre posturas nos casais ativos para ver alertas aqui.
              </Text>
            </Card.Content>
          </Card>
        ) : (
          upcoming.map((e, idx) => {
            const isToday = e.date === today;
            return (
              <Card
                key={`${e.clutchId}-${e.kind}-${idx}`}
                mode="outlined"
                style={{ marginBottom: 8 }}
                onPress={() => nav.navigate('PairDetail', { pairId: e.pairId })}
              >
                <Card.Content>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text variant="titleSmall" style={{ fontWeight: '700' }}>{e.label}</Text>
                      <Text variant="bodySmall" style={{ color: '#666', marginTop: 2 }}>
                        {e.description}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      {isToday ? (
                        <Chip compact mode="flat" style={{ backgroundColor: theme.colors.primaryContainer }}>
                          Hoje
                        </Chip>
                      ) : (
                        <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
                          {formatBR(e.date)}
                        </Text>
                      )}
                    </View>
                  </View>
                </Card.Content>
              </Card>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <Card style={[styles.statCard, { borderLeftColor: color }]} mode="elevated">
      <Card.Content>
        <Text variant="labelLarge" style={{ color: '#555' }}>{label}</Text>
        <Text variant="displaySmall" style={{ fontWeight: '700', color }}>{value}</Text>
      </Card.Content>
    </Card>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emoji}>🐦</Text>
      <Text variant="headlineSmall" style={styles.emptyTitle}>
        Você ainda não tem aves cadastradas
      </Text>
      <Text variant="bodyLarge" style={styles.emptyText}>
        Toque no botão abaixo para cadastrar a primeira ave do seu plantel. É um passo a passo
        simples — leva menos de um minuto.
      </Text>
      <Button
        mode="contained"
        icon="plus"
        onPress={onAdd}
        contentStyle={{ paddingVertical: 10, paddingHorizontal: 8 }}
        style={styles.emptyBtn}
      >
        Cadastrar primeira ave
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  greeting: { marginBottom: 16, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  statCard: { flex: 1, borderLeftWidth: 4 },
  empty: { flex: 1, padding: 32, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 72, marginBottom: 16 },
  emptyTitle: { textAlign: 'center', marginBottom: 12, fontWeight: '700' },
  emptyText: { textAlign: 'center', color: '#555', marginBottom: 32 },
  emptyBtn: { width: '100%' },
});
