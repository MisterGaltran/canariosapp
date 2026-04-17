import React, { useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  Text,
  TextInput,
  Button,
  SegmentedButtons,
  useTheme,
  Snackbar,
  HelperText,
  Menu,
  TouchableRipple,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../contexts/AuthContext';
import { useInventory } from '../../contexts/InventoryContext';
import {
  createInventoryItem,
  updateInventoryItem,
} from '../../services/inventoryService';
import {
  scheduleInventoryExpiryAlerts,
  cancelInventoryAlerts,
} from '../../utils/notifications';
import {
  InventoryCategory,
  INVENTORY_CATEGORY_LABELS,
  NewInventoryItemInput,
} from '../../types/inventory';
import { formatBR } from '../../utils/dates';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type CreateRoute = RouteProp<RootStackParamList, 'InventoryItemCreate'>;
type EditRoute = RouteProp<RootStackParamList, 'InventoryItemEdit'>;

const UNIT_OPTIONS = ['kg', 'g', 'L', 'ml', 'un', 'cx', 'sc'];

export function InventoryItemFormScreen() {
  const nav = useNavigation<Nav>();
  const route = useRoute<CreateRoute | EditRoute>();
  const theme = useTheme();
  const { user } = useAuth();
  const { itemsById } = useInventory();

  const editingId = route.name === 'InventoryItemEdit' ? (route.params as { itemId: string }).itemId : null;
  const editing = editingId ? itemsById.get(editingId) : undefined;

  const [category, setCategory] = useState<InventoryCategory>(
    editing?.category ?? InventoryCategory.Racao,
  );
  const [name, setName] = useState(editing?.name ?? '');
  const [brand, setBrand] = useState(editing?.brand ?? '');
  const [quantity, setQuantity] = useState(String(editing?.quantity ?? 0));
  const [unit, setUnit] = useState(editing?.unit ?? 'kg');
  const [threshold, setThreshold] = useState(String(editing?.lowStockThreshold ?? 1));
  const [expiryDate, setExpiryDate] = useState(editing?.expiryDate ?? '');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [unitMenu, setUnitMenu] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const quantityNum = Number(quantity.replace(',', '.'));
  const thresholdNum = Number(threshold.replace(',', '.'));
  const validExpiry = expiryDate === '' || /^\d{4}-\d{2}-\d{2}$/.test(expiryDate);
  const canSave = !!(
    user &&
    name.trim() &&
    Number.isFinite(quantityNum) && quantityNum >= 0 &&
    Number.isFinite(thresholdNum) && thresholdNum >= 0 &&
    unit.trim() &&
    validExpiry
  );

  async function handleSave() {
    if (!canSave || !user) return;
    setSaving(true);
    try {
      if (editing) {
        // Se tinha alertas agendados e a validade mudou (ou foi removida), cancela.
        if (editing.expiryAlertIds && editing.expiryDate !== expiryDate) {
          await cancelInventoryAlerts(editing.expiryAlertIds);
        }
        const newAlerts = expiryDate
          ? await scheduleInventoryExpiryAlerts({
              itemId: editing.id,
              itemName: name.trim(),
              expiryDate,
            })
          : null;
        await updateInventoryItem(editing.id, {
          category,
          name: name.trim(),
          brand: brand.trim() || undefined,
          quantity: quantityNum,
          unit: unit.trim(),
          lowStockThreshold: thresholdNum,
          expiryDate: expiryDate || undefined,
          notes: notes.trim() || undefined,
          expiryAlertIds: newAlerts ?? undefined,
        });
      } else {
        const input: NewInventoryItemInput = {
          ownerUid: user.uid,
          category,
          name: name.trim(),
          brand: brand.trim() || undefined,
          quantity: quantityNum,
          unit: unit.trim(),
          lowStockThreshold: thresholdNum,
          expiryDate: expiryDate || undefined,
          notes: notes.trim() || undefined,
        };
        const newId = await createInventoryItem(input);
        if (expiryDate) {
          const alerts = await scheduleInventoryExpiryAlerts({
            itemId: newId,
            itemName: name.trim(),
            expiryDate,
          });
          await updateInventoryItem(newId, { expiryAlertIds: alerts });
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
        <Text variant="bodyMedium" style={{ marginBottom: 8, color: '#555' }}>Categoria</Text>
        <SegmentedButtons
          value={category}
          onValueChange={(v) => setCategory(v as InventoryCategory)}
          density="small"
          buttons={[
            { value: InventoryCategory.Racao, label: 'Ração' },
            { value: InventoryCategory.Semente, label: 'Sem.' },
            { value: InventoryCategory.Vitamina, label: 'Vit.' },
            { value: InventoryCategory.Medicacao, label: 'Med.' },
          ]}
          style={{ marginBottom: 8 }}
        />
        <SegmentedButtons
          value={category}
          onValueChange={(v) => setCategory(v as InventoryCategory)}
          density="small"
          buttons={[
            { value: InventoryCategory.Higiene, label: 'Higiene' },
            { value: InventoryCategory.Outro, label: 'Outro' },
          ]}
          style={{ marginBottom: 16 }}
        />

        <TextInput
          label="Nome do item"
          value={name}
          onChangeText={setName}
          mode="outlined"
          style={{ marginBottom: 12 }}
          placeholder="Ex: Alpiste premium"
        />

        <TextInput
          label="Marca (opcional)"
          value={brand}
          onChangeText={setBrand}
          mode="outlined"
          style={{ marginBottom: 12 }}
        />

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <TextInput
            label="Quantidade"
            value={quantity}
            onChangeText={setQuantity}
            mode="outlined"
            keyboardType="decimal-pad"
            style={{ flex: 2 }}
          />
          <Menu
            visible={unitMenu}
            onDismiss={() => setUnitMenu(false)}
            anchor={
              <TouchableRipple onPress={() => setUnitMenu(true)} style={{ flex: 1 }}>
                <TextInput
                  label="Unidade"
                  value={unit}
                  mode="outlined"
                  editable={false}
                  right={<TextInput.Icon icon="menu-down" onPress={() => setUnitMenu(true)} />}
                  pointerEvents="none"
                />
              </TouchableRipple>
            }
          >
            {UNIT_OPTIONS.map((u) => (
              <Menu.Item
                key={u}
                title={u}
                onPress={() => {
                  setUnit(u);
                  setUnitMenu(false);
                }}
              />
            ))}
          </Menu>
        </View>

        <TextInput
          label="Alerta de estoque baixo (≤)"
          value={threshold}
          onChangeText={setThreshold}
          mode="outlined"
          keyboardType="decimal-pad"
          style={{ marginTop: 12 }}
        />
        <HelperText type="info" visible>
          Você será avisado no Dashboard quando a quantidade ficar neste valor ou menos.
        </HelperText>

        <TextInput
          label="Validade (AAAA-MM-DD, opcional)"
          value={expiryDate}
          onChangeText={setExpiryDate}
          mode="outlined"
          keyboardType="numbers-and-punctuation"
          style={{ marginTop: 4 }}
        />
        <HelperText type={validExpiry ? 'info' : 'error'} visible>
          {expiryDate === ''
            ? 'Deixe em branco se o item não vence.'
            : validExpiry
              ? formatBR(expiryDate)
              : 'Formato inválido.'}
        </HelperText>

        <TextInput
          label="Observações"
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
            {editing ? 'Salvar' : 'Adicionar'}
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
});
