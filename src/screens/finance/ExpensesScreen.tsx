import React, { useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import {
  Text,
  Card,
  Button,
  useTheme,
  ActivityIndicator,
  IconButton,
  Searchbar,
  Chip,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useExpenses } from '../../contexts/ExpensesContext';
import {
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_CATEGORY_ICONS,
  Expense,
} from '../../types/expense';
import { deleteExpense } from '../../services/expensesService';
import { formatBR } from '../../utils/dates';
import { formatBRL } from '../../utils/reports';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function ExpensesScreen() {
  const nav = useNavigation<Nav>();
  const theme = useTheme();
  const { expenses, loading } = useExpenses();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return expenses;
    return expenses.filter((e) => {
      const hay = [
        e.description,
        e.supplier ?? '',
        e.notes ?? '',
        EXPENSE_CATEGORY_LABELS[e.category],
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(term);
    });
  }, [expenses, search]);

  const monthTotal = useMemo(() => {
    const month = new Date().toISOString().slice(0, 7);
    return expenses
      .filter((e) => e.date.startsWith(month))
      .reduce((s, e) => s + e.amount, 0);
  }, [expenses]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (expenses.length === 0) {
    return (
      <SafeAreaView style={styles.empty}>
        <Text style={{ fontSize: 64, marginBottom: 16 }}>💸</Text>
        <Text variant="headlineSmall" style={styles.emptyTitle}>
          Nenhuma despesa registrada
        </Text>
        <Text variant="bodyLarge" style={styles.emptyText}>
          Registre compras de ração, medicação, taxas do clube e outras saídas para acompanhar a
          rentabilidade do criadouro.
        </Text>
        <Button
          mode="contained"
          icon="plus"
          onPress={() => nav.navigate('ExpenseCreate')}
          contentStyle={{ paddingVertical: 8 }}
        >
          Lançar despesa
        </Button>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={styles.filtersWrap}>
        <Card mode="elevated" style={{ marginBottom: 10 }}>
          <Card.Content>
            <Text variant="labelSmall" style={{ color: '#666' }}>
              DESPESAS NESTE MÊS
            </Text>
            <Text variant="headlineSmall" style={{ fontWeight: '700', color: theme.colors.error }}>
              {formatBRL(monthTotal)}
            </Text>
          </Card.Content>
        </Card>
        <Searchbar
          placeholder="Buscar despesa…"
          value={search}
          onChangeText={setSearch}
          inputStyle={{ fontSize: 14 }}
        />
      </View>

      <FlatList
        contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 96 }}
        data={filtered}
        keyExtractor={(e) => e.id}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <Card mode="outlined">
            <Card.Content>
              <Text variant="bodyMedium" style={{ textAlign: 'center', color: '#666' }}>
                Nada encontrado.
              </Text>
            </Card.Content>
          </Card>
        }
        renderItem={({ item }) => <ExpenseCard expense={item} />}
      />

      <Button
        mode="contained"
        icon="plus"
        onPress={() => nav.navigate('ExpenseCreate')}
        style={styles.fab}
        contentStyle={{ paddingVertical: 8 }}
      >
        Lançar despesa
      </Button>
    </View>
  );
}

function ExpenseCard({ expense }: { expense: Expense }) {
  const nav = useNavigation<Nav>();
  const theme = useTheme();

  function handleDelete() {
    Alert.alert('Remover despesa?', expense.description, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () => deleteExpense(expense.id),
      },
    ]);
  }

  return (
    <Card
      mode="elevated"
      onPress={() => nav.navigate('ExpenseEdit', { expenseId: expense.id })}
    >
      <Card.Content>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <IconButton
            icon={EXPENSE_CATEGORY_ICONS[expense.category]}
            size={24}
            style={{ margin: 0 }}
            iconColor={theme.colors.primary}
          />
          <View style={{ flex: 1 }}>
            <Text variant="titleSmall" style={{ fontWeight: '700' }}>
              {expense.description}
            </Text>
            <Text variant="bodySmall" style={{ color: '#666' }}>
              {EXPENSE_CATEGORY_LABELS[expense.category]} • {formatBR(expense.date)}
              {expense.supplier ? ` • ${expense.supplier}` : ''}
            </Text>
          </View>
          <Text
            variant="titleMedium"
            style={{ fontWeight: '700', color: theme.colors.error, marginRight: 8 }}
          >
            −{formatBRL(expense.amount)}
          </Text>
          <IconButton icon="delete-outline" onPress={handleDelete} />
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
});
