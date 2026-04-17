import React, { useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, ScrollView } from 'react-native';
import {
  Text,
  Card,
  Chip,
  useTheme,
  Button,
  Searchbar,
  SegmentedButtons,
  Menu,
  IconButton,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useBirds } from '../../contexts/BirdsContext';
import { BIRD_STATUS_LABELS, BirdStatus } from '../../types/bird';
import { SEX_LABELS, Sex, NomenclatureFamily } from '../../types/common';
import { lookupSpecies } from '../../constants/birdData';
import { useSetting, SETTING_KEYS } from '../../hooks/useSettings';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type SexFilter = 'ALL' | Sex;
type StatusFilter = 'ACTIVE' | 'ALL' | BirdStatus;
type FamilyFilter = 'ALL' | NomenclatureFamily;

interface PersistedFilters {
  sex: SexFilter;
  status: StatusFilter;
  family: FamilyFilter;
}

const DEFAULT_FILTERS: PersistedFilters = {
  sex: 'ALL',
  status: 'ACTIVE',
  family: 'ALL',
};

export function PlantelScreen() {
  const nav = useNavigation<Nav>();
  const theme = useTheme();
  const { birds } = useBirds();

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useSetting<PersistedFilters>(
    SETTING_KEYS.plantelFilters,
    DEFAULT_FILTERS,
  );
  const sexFilter = filters.sex;
  const statusFilter = filters.status;
  const familyFilter = filters.family;
  const setSexFilter = (v: SexFilter) => setFilters((f) => ({ ...f, sex: v }));
  const setStatusFilter = (v: StatusFilter) => setFilters((f) => ({ ...f, status: v }));
  const setFamilyFilter = (v: FamilyFilter) => setFilters((f) => ({ ...f, family: v }));
  const [familyMenu, setFamilyMenu] = useState(false);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return birds.filter((b) => {
      if (sexFilter !== 'ALL' && b.sex !== sexFilter) return false;
      if (statusFilter === 'ACTIVE' && b.status !== BirdStatus.Ativo) return false;
      if (
        statusFilter !== 'ACTIVE' &&
        statusFilter !== 'ALL' &&
        b.status !== statusFilter
      ) return false;
      if (familyFilter !== 'ALL' && b.nomenclatureFamily !== familyFilter) return false;
      if (term) {
        const species = lookupSpecies(b.speciesCode);
        const ring = `${b.ringData.clubCode}-${b.ringData.sequential}/${b.ringData.year}`.toLowerCase();
        const hay = [ring, species?.name ?? '', species?.code ?? '', b.notes ?? '']
          .join(' ')
          .toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [birds, search, sexFilter, statusFilter, familyFilter]);

  if (birds.length === 0) {
    return (
      <SafeAreaView style={styles.empty}>
        <Text style={{ fontSize: 64, marginBottom: 16 }}>🪺</Text>
        <Text variant="headlineSmall" style={{ textAlign: 'center', fontWeight: '700', marginBottom: 12 }}>
          Nenhuma ave no plantel
        </Text>
        <Text variant="bodyLarge" style={{ textAlign: 'center', color: '#555', marginBottom: 24 }}>
          Cadastre sua primeira ave para começar.
        </Text>
        <Button
          mode="contained"
          icon="plus"
          onPress={() => nav.navigate('BirdWizard', { screen: 'WizardStep1' })}
          contentStyle={{ paddingVertical: 8 }}
        >
          Cadastrar ave
        </Button>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={styles.filtersWrap}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Searchbar
            placeholder="Buscar por anilha, espécie…"
            value={search}
            onChangeText={setSearch}
            style={[styles.search, { flex: 1 }]}
            inputStyle={{ fontSize: 14 }}
          />
          <IconButton
            icon="qrcode-scan"
            mode="contained-tonal"
            onPress={() => nav.navigate('QRScanner')}
          />
        </View>
        <SegmentedButtons
          value={sexFilter}
          onValueChange={(v) => setSexFilter(v as SexFilter)}
          density="small"
          buttons={[
            { value: 'ALL', label: 'Todos' },
            { value: Sex.Macho, label: '♂' },
            { value: Sex.Femea, label: '♀' },
            { value: Sex.Indeterminado, label: '?' },
          ]}
          style={{ marginBottom: 8 }}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          <Chip
            selected={statusFilter === 'ACTIVE'}
            onPress={() => setStatusFilter('ACTIVE')}
          >
            Apenas ativos
          </Chip>
          <Chip selected={statusFilter === 'ALL'} onPress={() => setStatusFilter('ALL')}>
            Todos
          </Chip>
          {[BirdStatus.Vendido, BirdStatus.Obito, BirdStatus.Fuga, BirdStatus.Roubo].map((s) => (
            <Chip key={s} selected={statusFilter === s} onPress={() => setStatusFilter(s)}>
              {BIRD_STATUS_LABELS[s]}
            </Chip>
          ))}
          <Menu
            visible={familyMenu}
            onDismiss={() => setFamilyMenu(false)}
            anchor={
              <Chip icon="menu-down" onPress={() => setFamilyMenu(true)}>
                {familyFilter === 'ALL' ? 'Todas famílias' : familyFilter}
              </Chip>
            }
          >
            {(['ALL', 'CC', 'CP', 'EXOTIC'] as const).map((f) => (
              <Menu.Item
                key={f}
                title={f === 'ALL' ? 'Todas famílias' : f}
                onPress={() => {
                  setFamilyFilter(f as FamilyFilter);
                  setFamilyMenu(false);
                }}
              />
            ))}
          </Menu>
        </ScrollView>
        <Text variant="bodySmall" style={{ color: '#666', marginTop: 6 }}>
          {filtered.length} de {birds.length}
        </Text>
      </View>

      <FlatList
        contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 96 }}
        data={filtered}
        keyExtractor={(b) => b.id}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          <Card mode="outlined">
            <Card.Content>
              <Text variant="bodyMedium" style={{ textAlign: 'center', color: '#666' }}>
                Nenhuma ave corresponde aos filtros atuais.
              </Text>
            </Card.Content>
          </Card>
        }
        renderItem={({ item }) => {
          const species = lookupSpecies(item.speciesCode);
          const ringLabel = `${item.ringData.clubCode}-${item.ringData.sequential}/${item.ringData.year}`;
          return (
            <Card
              mode="elevated"
              onPress={() => nav.navigate('BirdDetail', { birdId: item.id })}
            >
              <Card.Content>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text variant="titleMedium" style={{ fontWeight: '700' }}>{ringLabel}</Text>
                  <Chip compact>{BIRD_STATUS_LABELS[item.status]}</Chip>
                </View>
                <Text variant="bodyMedium" style={{ color: '#555', marginTop: 4 }}>
                  {species?.name ?? item.speciesCode} • {SEX_LABELS[item.sex]}
                </Text>
                <Text variant="bodySmall" style={{ color: '#888', marginTop: 2 }}>
                  Bitola {item.ringData.bitolaMm.toFixed(1)} mm • {item.ringData.color}
                </Text>
              </Card.Content>
            </Card>
          );
        }}
      />
      <Button
        mode="contained"
        icon="plus"
        onPress={() => nav.navigate('BirdWizard', { screen: 'WizardStep1' })}
        style={styles.fab}
        contentStyle={{ paddingVertical: 8 }}
      >
        Nova ave
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, padding: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFBF0' },
  fab: { position: 'absolute', bottom: 16, left: 16, right: 16 },
  filtersWrap: { padding: 16, paddingBottom: 8 },
  search: { marginBottom: 8 },
});
