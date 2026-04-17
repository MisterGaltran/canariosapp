import React, { useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  TextInput,
  Button,
  Text,
  SegmentedButtons,
  Menu,
  TouchableRipple,
  useTheme,
  HelperText,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { WizardStackParamList } from '../../navigation/types';
import { useWizard } from './WizardContext';
import { useBirds } from '../../contexts/BirdsContext';
import { ProgressDots } from '../../components/ProgressDots';
import { Sex } from '../../types/common';
import { Bird } from '../../types/bird';
import { todayISO, formatBR } from '../../utils/dates';

type Nav = NativeStackNavigationProp<WizardStackParamList, 'WizardStep2'>;

export function WizardStep2() {
  const nav = useNavigation<Nav>();
  const theme = useTheme();
  const { state, update } = useWizard();
  const { activeBirds } = useBirds();

  const males = useMemo(() => activeBirds.filter((b) => b.sex === Sex.Macho), [activeBirds]);
  const females = useMemo(() => activeBirds.filter((b) => b.sex === Sex.Femea), [activeBirds]);

  function canAdvance() {
    return !!state.birthDate && /^\d{4}-\d{2}-\d{2}$/.test(state.birthDate);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <ProgressDots total={3} current={1} />

        <Text variant="titleLarge" style={styles.sectionTitle}>Nascimento e sexo</Text>

        <TextInput
          label="Data de nascimento (AAAA-MM-DD)"
          value={state.birthDate}
          onChangeText={(v) => update({ birthDate: v })}
          mode="outlined"
          placeholder={todayISO()}
          keyboardType="numbers-and-punctuation"
          style={{ marginBottom: 4 }}
        />
        <HelperText type="info" visible>
          {state.birthDate && /^\d{4}-\d{2}-\d{2}$/.test(state.birthDate)
            ? `Equivalente a ${formatBR(state.birthDate)}`
            : 'Exemplo: 2026-03-14'}
        </HelperText>

        <Text variant="bodyMedium" style={{ marginTop: 8, marginBottom: 6, color: '#555' }}>
          Sexo
        </Text>
        <SegmentedButtons
          value={state.sex}
          onValueChange={(v) => update({ sex: v as Sex })}
          buttons={[
            { value: Sex.Macho, label: 'Macho' },
            { value: Sex.Femea, label: 'Fêmea' },
            { value: Sex.Indeterminado, label: 'Indet.' },
          ]}
          style={{ marginBottom: 16 }}
        />

        <Text variant="titleLarge" style={styles.sectionTitle}>Genealogia (opcional)</Text>
        <Text variant="bodySmall" style={{ color: '#666', marginBottom: 12 }}>
          Você pode deixar em branco e preencher depois.
        </Text>

        <ParentPicker
          label="Pai"
          icon="gender-male"
          options={males}
          selectedId={state.fatherId}
          onSelect={(id) => update({ fatherId: id })}
        />
        <ParentPicker
          label="Mãe"
          icon="gender-female"
          options={females}
          selectedId={state.motherId}
          onSelect={(id) => update({ motherId: id })}
        />

        <View style={styles.nav}>
          <Button mode="outlined" onPress={() => nav.goBack()} style={{ flex: 1 }}>
            Voltar
          </Button>
          <Button
            mode="contained"
            onPress={() => nav.navigate('WizardStep3')}
            disabled={!canAdvance()}
            style={{ flex: 1 }}
            contentStyle={{ paddingVertical: 6 }}
          >
            Avançar
          </Button>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ParentPicker({
  label,
  icon,
  options,
  selectedId,
  onSelect,
}: {
  label: string;
  icon: string;
  options: Bird[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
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
              right={
                selected ? (
                  <TextInput.Icon icon="close" onPress={() => onSelect(null)} />
                ) : (
                  <TextInput.Icon icon="menu-down" onPress={() => setVisible(true)} />
                )
              }
              placeholder="Nenhum"
              pointerEvents="none"
              style={{ marginBottom: 12 }}
            />
          </TouchableRipple>
        }
      >
        {options.length === 0 ? (
          <Menu.Item title="Nenhuma ave elegível" disabled />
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
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  sectionTitle: { fontWeight: '700', marginBottom: 8 },
  nav: { flexDirection: 'row', gap: 12, marginTop: 16 },
});
