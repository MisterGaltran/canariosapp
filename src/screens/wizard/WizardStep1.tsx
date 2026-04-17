import React, { useMemo } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import {
  TextInput,
  Button,
  Text,
  SegmentedButtons,
  HelperText,
  Menu,
  TouchableRipple,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { WizardStackParamList } from '../../navigation/types';
import { useWizard } from './WizardContext';
import { ProgressDots } from '../../components/ProgressDots';
import {
  CC_CODES,
  CP_CODES,
  EXOTIC_CODES,
  FOB_CLUB_CODES,
  SpeciesEntry,
  getRingColorByYear,
} from '../../constants/birdData';
import { NomenclatureFamily } from '../../types/common';
import { isAiAvailable } from '../../services/aiService';

type Nav = NativeStackNavigationProp<WizardStackParamList, 'WizardStep1'>;

export function WizardStep1() {
  const nav = useNavigation<Nav>();
  const theme = useTheme();
  const { state, update } = useWizard();

  const [speciesMenu, setSpeciesMenu] = React.useState(false);
  const [clubMenu, setClubMenu] = React.useState(false);

  const speciesList = useMemo<SpeciesEntry[]>(() => {
    if (state.nomenclatureFamily === 'CC') return [...CC_CODES];
    if (state.nomenclatureFamily === 'CP') return [...CP_CODES];
    return [...EXOTIC_CODES];
  }, [state.nomenclatureFamily]);

  const selectedSpecies = speciesList.find((s) => s.code === state.speciesCode);
  const selectedClub = FOB_CLUB_CODES.find((c) => c.code === state.clubCode);
  const ringColor = getRingColorByYear(state.year);

  function setFamily(family: NomenclatureFamily) {
    update({ nomenclatureFamily: family, speciesCode: '', bitolaMm: 0 });
  }

  function selectSpecies(s: SpeciesEntry) {
    update({
      speciesCode: s.code,
      nomenclatureFamily: s.family,
      bitolaMm: s.defaultBitolaMm,
    });
    setSpeciesMenu(false);
  }

  function canAdvance(): boolean {
    return !!(
      state.speciesCode &&
      state.clubCode &&
      state.breederNumber.trim() &&
      state.sequential.trim() &&
      state.year > 1900
    );
  }

  function handleNext() {
    update({ ringColor: ringColor.label });
    nav.navigate('WizardStep2');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <ProgressDots total={3} current={0} />

        <Button
          mode="outlined"
          icon="file-image-outline"
          onPress={() => {
            if (isAiAvailable()) {
              Alert.alert('Em breve', 'Seleção de documento estará ativa assim que o serviço de IA for habilitado.');
            } else {
              Alert.alert(
                'Importar do IBAMA',
                'Em breve: envie o PDF ou foto do IBAMA e o app preencherá os campos automaticamente.',
              );
            }
          }}
          style={{ marginBottom: 16 }}
        >
          Importar do IBAMA (em breve)
        </Button>

        <Text variant="titleLarge" style={styles.sectionTitle}>Família da espécie</Text>
        <SegmentedButtons
          value={state.nomenclatureFamily}
          onValueChange={(v) => setFamily(v as NomenclatureFamily)}
          buttons={[
            { value: 'CC', label: 'Cor' },
            { value: 'CP', label: 'Porte' },
            { value: 'EXOTIC', label: 'Exóticos' },
          ]}
          style={{ marginBottom: 16 }}
        />

        <Menu
          visible={speciesMenu}
          onDismiss={() => setSpeciesMenu(false)}
          anchor={
            <TouchableRipple onPress={() => setSpeciesMenu(true)}>
              <TextInput
                label="Espécie/Raça"
                value={selectedSpecies ? `${selectedSpecies.code} — ${selectedSpecies.name}` : ''}
                mode="outlined"
                editable={false}
                right={<TextInput.Icon icon="menu-down" onPress={() => setSpeciesMenu(true)} />}
                pointerEvents="none"
              />
            </TouchableRipple>
          }
        >
          {speciesList.map((s) => (
            <Menu.Item
              key={s.code}
              title={`${s.code} — ${s.name}`}
              onPress={() => selectSpecies(s)}
            />
          ))}
        </Menu>
        {selectedSpecies && (
          <HelperText type="info" visible>
            Bitola sugerida: {selectedSpecies.defaultBitolaMm.toFixed(1)} mm (auto-preenchida)
          </HelperText>
        )}

        <Text variant="titleLarge" style={[styles.sectionTitle, { marginTop: 16 }]}>Anilha</Text>

        <View style={styles.row}>
          <TextInput
            label="Federação"
            value={state.federationSigla}
            onChangeText={(v) => update({ federationSigla: v.toUpperCase() })}
            mode="outlined"
            style={{ flex: 1 }}
            autoCapitalize="characters"
          />
          <Menu
            visible={clubMenu}
            onDismiss={() => setClubMenu(false)}
            anchor={
              <TouchableRipple onPress={() => setClubMenu(true)} style={{ flex: 1 }}>
                <TextInput
                  label="Clube"
                  value={selectedClub ? `${selectedClub.code} / ${selectedClub.uf}` : ''}
                  mode="outlined"
                  editable={false}
                  right={<TextInput.Icon icon="menu-down" onPress={() => setClubMenu(true)} />}
                  pointerEvents="none"
                />
              </TouchableRipple>
            }
          >
            {FOB_CLUB_CODES.map((c) => (
              <Menu.Item
                key={c.code}
                title={`${c.code} — ${c.name}`}
                onPress={() => {
                  update({ clubCode: c.code });
                  setClubMenu(false);
                }}
              />
            ))}
          </Menu>
        </View>

        <View style={styles.row}>
          <TextInput
            label="Nº do criador"
            value={state.breederNumber}
            onChangeText={(v) => update({ breederNumber: v })}
            mode="outlined"
            keyboardType="number-pad"
            style={{ flex: 1 }}
          />
          <TextInput
            label="Nº sequencial"
            value={state.sequential}
            onChangeText={(v) => update({ sequential: v })}
            mode="outlined"
            keyboardType="number-pad"
            style={{ flex: 1 }}
          />
        </View>

        <View style={styles.row}>
          <TextInput
            label="Ano"
            value={String(state.year)}
            onChangeText={(v) => update({ year: Number(v.replace(/\D/g, '')) || state.year })}
            mode="outlined"
            keyboardType="number-pad"
            maxLength={4}
            style={{ flex: 1 }}
          />
          <TextInput
            label="Bitola (mm)"
            value={state.bitolaMm ? state.bitolaMm.toFixed(1) : ''}
            mode="outlined"
            editable={false}
            style={{ flex: 1 }}
          />
        </View>

        <View style={styles.colorRow}>
          <Text variant="bodyMedium" style={{ color: '#555' }}>
            Cor da anilha {state.year}:
          </Text>
          <View style={[styles.colorSwatch, { backgroundColor: ringColor.hex }]} />
          <Text variant="bodyLarge" style={{ fontWeight: '600' }}>{ringColor.label}</Text>
        </View>

        <Button
          mode="contained"
          onPress={handleNext}
          disabled={!canAdvance()}
          style={styles.next}
          contentStyle={{ paddingVertical: 6 }}
        >
          Avançar
        </Button>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  sectionTitle: { fontWeight: '700', marginBottom: 8 },
  row: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  colorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 12 },
  colorSwatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: '#0002' },
  next: { marginTop: 16 },
});
