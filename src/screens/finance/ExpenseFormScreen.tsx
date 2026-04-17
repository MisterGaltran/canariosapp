import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  Text,
  TextInput,
  Button,
  useTheme,
  Snackbar,
  HelperText,
  Menu,
  TouchableRipple,
  Switch,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../contexts/AuthContext';
import { useExpenses } from '../../contexts/ExpensesContext';
import { useInventory } from '../../contexts/InventoryContext';
import { createExpense, updateExpense } from '../../services/expensesService';
import { updateInventoryItem } from '../../services/inventoryService';
import {
  ExpenseCategory,
  EXPENSE_CATEGORY_LABELS,
  NewExpenseInput,
} from '../../types/expense';
import { todayISO, formatBR } from '../../utils/dates';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type CreateRoute = RouteProp<RootStackParamList, 'ExpenseCreate'>;
type EditRoute = RouteProp<RootStackParamList, 'ExpenseEdit'>;

const CATEGORIES: ExpenseCategory[] = [
  ExpenseCategory.Racao,
  ExpenseCategory.Semente,
  ExpenseCategory.Vitamina,
  ExpenseCategory.Medicacao,
  ExpenseCategory.Higiene,
  ExpenseCategory.Equipamento,
  ExpenseCategory.Clube,
  ExpenseCategory.Veterinario,
  ExpenseCategory.Transporte,
  ExpenseCategory.Outro,
];

export function ExpenseFormScreen() {
  const nav = useNavigation<Nav>();
  const route = useRoute<CreateRoute | EditRoute>();
  const theme = useTheme();
  const { user } = useAuth();
  const { expensesById } = useExpenses();
  const { items } = useInventory();

  const editingId = route.name === 'ExpenseEdit' ? (route.params as { expenseId: string }).expenseId : null;
  const editing = editingId ? expensesById.get(editingId) : undefined;

  const [category, setCategory] = useState<ExpenseCategory>(
    editing?.category ?? ExpenseCategory.Racao,
  );
  const [description, setDescription] = useState(editing?.description ?? '');
  const [amount, setAmount] = useState(editing ? String(editing.amount).replace('.', ',') : '');
  const [date, setDate] = useState(editing?.date ?? todayISO());
  const [supplier, setSupplier] = useState(editing?.supplier ?? '');
  const [linkedItemId, setLinkedItemId] = useState<string | undefined>(editing?.linkedInventoryItemId);
  const [stockIncrement, setStockIncrement] = useState('');
  const [applyToStock, setApplyToStock] = useState(false);
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [categoryMenu, setCategoryMenu] = useState(false);
  const [itemMenu, setItemMenu] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amountNum = Number(amount.replace(/\./g, '').replace(',', '.'));
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const canSave = !!(
    user &&
    description.trim() &&
    Number.isFinite(amountNum) && amountNum > 0 &&
    validDate
  );

  const linkedItem = linkedItemId ? items.find((i) => i.id === linkedItemId) : undefined;

  async function handleSave() {
    if (!canSave || !user) return;
    setSaving(true);
    try {
      const payload: Omit<NewExpenseInput, 'ownerUid'> = {
        category,
        description: description.trim(),
        amount: amountNum,
        date,
        supplier: supplier.trim() || undefined,
        linkedInventoryItemId: linkedItemId,
        notes: notes.trim() || undefined,
      };
      if (editing) {
        await updateExpense(editing.id, payload);
      } else {
        await createExpense({ ...payload, ownerUid: user.uid });
      }

      // Ao criar com vínculo ao estoque e toggle ligado, soma no item.
      if (!editing && linkedItem && applyToStock) {
        const inc = Number(stockIncrement.replace(',', '.'));
        if (Number.isFinite(inc) && inc > 0) {
          await updateInventoryItem(linkedItem.id, {
            quantity: linkedItem.quantity + inc,
          });
        }
      }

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
        <Menu
          visible={categoryMenu}
          onDismiss={() => setCategoryMenu(false)}
          anchor={
            <TouchableRipple onPress={() => setCategoryMenu(true)}>
              <TextInput
                label="Categoria"
                value={EXPENSE_CATEGORY_LABELS[category]}
                mode="outlined"
                editable={false}
                right={<TextInput.Icon icon="menu-down" onPress={() => setCategoryMenu(true)} />}
                pointerEvents="none"
              />
            </TouchableRipple>
          }
        >
          {CATEGORIES.map((c) => (
            <Menu.Item
              key={c}
              title={EXPENSE_CATEGORY_LABELS[c]}
              onPress={() => {
                setCategory(c);
                setCategoryMenu(false);
              }}
            />
          ))}
        </Menu>

        <TextInput
          label="Descrição"
          value={description}
          onChangeText={setDescription}
          mode="outlined"
          style={{ marginTop: 12 }}
          placeholder="Ex: Saco de alpiste 25kg"
        />

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
          <TextInput
            label="Valor"
            value={amount}
            onChangeText={setAmount}
            mode="outlined"
            keyboardType="decimal-pad"
            left={<TextInput.Affix text="R$" />}
            style={{ flex: 1 }}
          />
          <TextInput
            label="Data"
            value={date}
            onChangeText={setDate}
            mode="outlined"
            keyboardType="numbers-and-punctuation"
            style={{ flex: 1 }}
          />
        </View>
        <HelperText type={validDate ? 'info' : 'error'} visible>
          {validDate ? formatBR(date) : 'Formato: AAAA-MM-DD'}
        </HelperText>

        <TextInput
          label="Fornecedor (opcional)"
          value={supplier}
          onChangeText={setSupplier}
          mode="outlined"
          style={{ marginTop: 4 }}
        />

        {items.length > 0 && (
          <Menu
            visible={itemMenu}
            onDismiss={() => setItemMenu(false)}
            anchor={
              <TouchableRipple onPress={() => setItemMenu(true)}>
                <TextInput
                  label="Vincular a item do estoque (opcional)"
                  value={linkedItem ? linkedItem.name : ''}
                  mode="outlined"
                  editable={false}
                  right={
                    linkedItem ? (
                      <TextInput.Icon icon="close" onPress={() => setLinkedItemId(undefined)} />
                    ) : (
                      <TextInput.Icon icon="menu-down" onPress={() => setItemMenu(true)} />
                    )
                  }
                  pointerEvents="none"
                  style={{ marginTop: 12 }}
                />
              </TouchableRipple>
            }
          >
            {items.map((i) => (
              <Menu.Item
                key={i.id}
                title={i.name}
                onPress={() => {
                  setLinkedItemId(i.id);
                  setItemMenu(false);
                }}
              />
            ))}
          </Menu>
        )}

        {!editing && linkedItem && (
          <View style={styles.stockBox}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
                  Somar ao estoque?
                </Text>
                <Text variant="bodySmall" style={{ color: '#666' }}>
                  Atual: {linkedItem.quantity} {linkedItem.unit}
                </Text>
              </View>
              <Switch value={applyToStock} onValueChange={setApplyToStock} />
            </View>
            {applyToStock && (
              <TextInput
                label={`Quantidade em ${linkedItem.unit}`}
                value={stockIncrement}
                onChangeText={setStockIncrement}
                mode="outlined"
                keyboardType="decimal-pad"
                dense
                style={{ marginTop: 8 }}
              />
            )}
          </View>
        )}

        <TextInput
          label="Observações"
          value={notes}
          onChangeText={setNotes}
          mode="outlined"
          multiline
          numberOfLines={3}
          style={{ marginTop: 12, marginBottom: 16 }}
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
            {editing ? 'Salvar' : 'Lançar'}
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
  stockBox: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#F5EEDC',
    borderRadius: 12,
  },
});
