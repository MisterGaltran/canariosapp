import React, { useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import {
  Text,
  Card,
  Button,
  Chip,
  useTheme,
  ActivityIndicator,
  IconButton,
  Searchbar,
  SegmentedButtons,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useInventory } from '../../contexts/InventoryContext';
import {
  InventoryItem,
  InventoryCategory,
  INVENTORY_CATEGORY_LABELS,
  INVENTORY_CATEGORY_ICONS,
} from '../../types/inventory';
import {
  daysUntilExpiry,
  isLowStock,
  isExpired,
  isExpiringSoon,
  deleteInventoryItem,
} from '../../services/inventoryService';
import { cancelInventoryAlerts } from '../../utils/notifications';
import { formatBR } from '../../utils/dates';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type CategoryFilter = 'ALL' | InventoryCategory;

export function EstoqueScreen() {
  const nav = useNavigation<Nav>();
  const theme = useTheme();
  const { items, loading } = useInventory();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<CategoryFilter>('ALL');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((i) => {
      if (catFilter !== 'ALL' && i.category !== catFilter) return false;
      if (term) {
        const hay = [i.name, i.brand ?? '', i.notes ?? ''].join(' ').toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [items, search, catFilter]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.empty}>
        <Text style={{ fontSize: 64, marginBottom: 16 }}>📦</Text>
        <Text variant="headlineSmall" style={styles.emptyTitle}>
          Estoque vazio
        </Text>
        <Text variant="bodyLarge" style={styles.emptyText}>
          Cadastre ração, vitaminas e medicação para acompanhar quantidades e validades.
        </Text>
        <Button
          mode="contained"
          icon="plus"
          onPress={() => nav.navigate('InventoryItemCreate')}
          contentStyle={{ paddingVertical: 8 }}
        >
          Adicionar item
        </Button>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={styles.filtersWrap}>
        <Searchbar
          placeholder="Buscar item…"
          value={search}
          onChangeText={setSearch}
          style={{ marginBottom: 8 }}
          inputStyle={{ fontSize: 14 }}
        />
        <SegmentedButtons
          value={catFilter}
          onValueChange={(v) => setCatFilter(v as CategoryFilter)}
          density="small"
          buttons={[
            { value: 'ALL', label: 'Todos' },
            { value: InventoryCategory.Racao, label: 'Ração' },
            { value: InventoryCategory.Vitamina, label: 'Vit.' },
            { value: InventoryCategory.Medicacao, label: 'Med.' },
          ]}
        />
        <Text variant="bodySmall" style={{ color: '#666', marginTop: 6 }}>
          {filtered.length} de {items.length}
        </Text>
      </View>

      <FlatList
        contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 96 }}
        data={filtered}
        keyExtractor={(i) => i.id}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <Card mode="outlined">
            <Card.Content>
              <Text variant="bodyMedium" style={{ textAlign: 'center', color: '#666' }}>
                Nenhum item bate com os filtros.
              </Text>
            </Card.Content>
          </Card>
        }
        renderItem={({ item }) => <InventoryItemCard item={item} />}
      />

      <Button
        mode="contained"
        icon="plus"
        onPress={() => nav.navigate('InventoryItemCreate')}
        style={styles.fab}
        contentStyle={{ paddingVertical: 8 }}
      >
        Adicionar item
      </Button>
    </View>
  );
}

function InventoryItemCard({ item }: { item: InventoryItem }) {
  const nav = useNavigation<Nav>();
  const theme = useTheme();
  const days = daysUntilExpiry(item.expiryDate);
  const lowStock = isLowStock(item);
  const expired = isExpired(item);
  const expiring = isExpiringSoon(item, 30) && !expired;

  function handleDelete() {
    Alert.alert('Remover item?', `"${item.name}" será excluído do estoque.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          if (item.expiryAlertIds) await cancelInventoryAlerts(item.expiryAlertIds);
          await deleteInventoryItem(item.id);
        },
      },
    ]);
  }

  return (
    <Card
      mode="elevated"
      onPress={() => nav.navigate('InventoryItemEdit', { itemId: item.id })}
    >
      <Card.Content>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <IconButton
            icon={INVENTORY_CATEGORY_ICONS[item.category]}
            size={24}
            style={{ margin: 0 }}
            iconColor={theme.colors.primary}
          />
          <View style={{ flex: 1 }}>
            <Text variant="titleSmall" style={{ fontWeight: '700' }}>
              {item.name}
            </Text>
            <Text variant="bodySmall" style={{ color: '#666' }}>
              {INVENTORY_CATEGORY_LABELS[item.category]}
              {item.brand ? ` • ${item.brand}` : ''}
            </Text>
          </View>
          <IconButton icon="delete-outline" onPress={handleDelete} />
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text variant="labelSmall" style={{ color: '#666' }}>Qtd.</Text>
            <Text
              variant="titleMedium"
              style={{ fontWeight: '700', color: lowStock ? theme.colors.error : '#111' }}
            >
              {item.quantity} {item.unit}
            </Text>
          </View>
          {item.expiryDate ? (
            <View style={styles.stat}>
              <Text variant="labelSmall" style={{ color: '#666' }}>Validade</Text>
              <Text
                variant="bodyMedium"
                style={{
                  fontWeight: '600',
                  color: expired ? theme.colors.error : expiring ? '#B07200' : '#111',
                }}
              >
                {formatBR(item.expiryDate)}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
          {lowStock && (
            <Chip compact icon="alert" mode="flat" style={{ backgroundColor: '#FDE7E7' }}>
              Estoque baixo
            </Chip>
          )}
          {expired && (
            <Chip compact icon="close-circle" mode="flat" style={{ backgroundColor: '#FDE7E7' }}>
              Vencido
            </Chip>
          )}
          {expiring && !expired && days !== null && (
            <Chip compact icon="clock-alert-outline" mode="flat" style={{ backgroundColor: '#FFF2CD' }}>
              Vence em {days}d
            </Chip>
          )}
        </View>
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
  filtersWrap: { padding: 16, paddingBottom: 8 },
  statsRow: { flexDirection: 'row', gap: 20, marginTop: 4, marginLeft: 48 },
  stat: {},
});
