import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import {
  Text,
  List,
  Button,
  Divider,
  TextInput,
  Switch,
  Snackbar,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useBirds } from '../../contexts/BirdsContext';
import { useSetting, SETTING_KEYS } from '../../hooks/useSettings';
import {
  DEFAULT_INCUBATION_DAYS,
  WEANING_OFFSET_DAYS,
} from '../../utils/dates';
import { exportBirdsToCSV, exportFullBackup } from '../../services/exportService';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function AjustesScreen() {
  const theme = useTheme();
  const nav = useNavigation<Nav>();
  const { user, signOut } = useAuth();
  const { birds } = useBirds();

  const [incubation, setIncubation] = useSetting<number>(
    SETTING_KEYS.defaultIncubationDays,
    DEFAULT_INCUBATION_DAYS,
  );
  const [weaning, setWeaning] = useSetting<number>(
    SETTING_KEYS.defaultWeaningDays,
    WEANING_OFFSET_DAYS,
  );
  const [autoAlerts, setAutoAlerts] = useSetting<boolean>(
    SETTING_KEYS.scheduleAlertsByDefault,
    true,
  );
  const [darkMode, setDarkMode] = useSetting<boolean>(SETTING_KEYS.darkMode, false);

  const [incubationInput, setIncubationInput] = useState(String(incubation));
  const [weaningInput, setWeaningInput] = useState(String(weaning));
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  React.useEffect(() => setIncubationInput(String(incubation)), [incubation]);
  React.useEffect(() => setWeaningInput(String(weaning)), [weaning]);

  function commitIncubation() {
    const n = Number(incubationInput);
    if (!Number.isInteger(n) || n < 10 || n > 20) {
      setIncubationInput(String(incubation));
      setToast('Valor inválido. Use entre 10 e 20 dias.');
      return;
    }
    setIncubation(n);
    setToast('Incubação padrão atualizada.');
  }

  function commitWeaning() {
    const n = Number(weaningInput);
    if (!Number.isInteger(n) || n < 20 || n > 60) {
      setWeaningInput(String(weaning));
      setToast('Valor inválido. Use entre 20 e 60 dias.');
      return;
    }
    setWeaning(n);
    setToast('Desmame padrão atualizado.');
  }

  async function handleExport() {
    if (birds.length === 0) {
      Alert.alert('Nada a exportar', 'Cadastre aves antes de gerar o CSV.');
      return;
    }
    setExporting(true);
    try {
      await exportBirdsToCSV(birds);
    } catch (e: any) {
      Alert.alert('Falha ao exportar', e?.message ?? 'Tente novamente.');
    } finally {
      setExporting(false);
    }
  }

  async function handleBackup() {
    if (!user) return;
    setExporting(true);
    try {
      await exportFullBackup(user.uid);
    } catch (e: any) {
      Alert.alert('Falha no backup', e?.message ?? 'Tente novamente.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={['bottom']}>
      <ScrollView>
        <List.Section>
          <List.Subheader>Conta</List.Subheader>
          <List.Item
            title="E-mail"
            description={user?.email ?? '—'}
            left={(props) => <List.Icon {...props} icon="account" />}
          />
          <Divider />
        </List.Section>

        <List.Section>
          <List.Subheader>Preferências de manejo</List.Subheader>
          <View style={styles.prefRow}>
            <View style={{ flex: 1 }}>
              <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
                Incubação padrão (dias)
              </Text>
              <Text variant="bodySmall" style={{ color: '#666' }}>
                Pré-preenchido ao registrar postura.
              </Text>
            </View>
            <TextInput
              value={incubationInput}
              onChangeText={setIncubationInput}
              onBlur={commitIncubation}
              mode="outlined"
              keyboardType="number-pad"
              dense
              style={styles.prefInput}
            />
          </View>
          <View style={styles.prefRow}>
            <View style={{ flex: 1 }}>
              <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
                Desmame padrão (dias)
              </Text>
              <Text variant="bodySmall" style={{ color: '#666' }}>
                Após a eclosão. Entre 20 e 60.
              </Text>
            </View>
            <TextInput
              value={weaningInput}
              onChangeText={setWeaningInput}
              onBlur={commitWeaning}
              mode="outlined"
              keyboardType="number-pad"
              dense
              style={styles.prefInput}
            />
          </View>
          <View style={styles.prefRow}>
            <View style={{ flex: 1 }}>
              <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
                Agendar alertas automaticamente
              </Text>
              <Text variant="bodySmall" style={{ color: '#666' }}>
                Ao registrar uma postura, o toggle já vem ligado.
              </Text>
            </View>
            <Switch value={autoAlerts} onValueChange={setAutoAlerts} />
          </View>
          <Divider />
        </List.Section>

        <List.Section>
          <List.Subheader>Aparência</List.Subheader>
          <View style={styles.prefRow}>
            <View style={{ flex: 1 }}>
              <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
                Tema escuro
              </Text>
              <Text variant="bodySmall" style={{ color: '#666' }}>
                Reduz brilho em ambientes pouco iluminados.
              </Text>
            </View>
            <Switch value={darkMode} onValueChange={setDarkMode} />
          </View>
          <Divider />
        </List.Section>

        <List.Section>
          <List.Subheader>Operação</List.Subheader>
          <List.Item
            title="Gerenciar estoque"
            description="Ração, vitaminas, medicação e validades"
            left={(props) => <List.Icon {...props} icon="package-variant" />}
            onPress={() => nav.navigate('Estoque')}
          />
          <List.Item
            title="Despesas"
            description="Lançamentos do criadouro"
            left={(props) => <List.Icon {...props} icon="cash-minus" />}
            onPress={() => nav.navigate('Despesas')}
          />
        </List.Section>

        <List.Section>
          <List.Subheader>Dados</List.Subheader>
          <List.Item
            title="Exportar plantel (CSV)"
            description={`${birds.length} ave(s) no banco`}
            left={(props) => <List.Icon {...props} icon="download" />}
            onPress={handleExport}
            disabled={exporting}
          />
          <List.Item
            title="Backup completo (JSON)"
            description="Todas as aves, casais, prontuário e estoque"
            left={(props) => <List.Icon {...props} icon="cloud-download" />}
            onPress={handleBackup}
            disabled={exporting}
          />
        </List.Section>

        <List.Section>
          <List.Subheader>Sobre</List.Subheader>
          <List.Item
            title="Versão"
            description="0.2.0 (MVP)"
            left={(props) => <List.Icon {...props} icon="information" />}
          />
        </List.Section>

        <View style={styles.footer}>
          <Button
            mode="outlined"
            icon="logout"
            onPress={signOut}
            contentStyle={{ paddingVertical: 6 }}
          >
            Sair da conta
          </Button>
        </View>
      </ScrollView>
      <Snackbar visible={!!toast} onDismiss={() => setToast(null)} duration={2500}>
        {toast}
      </Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  footer: { padding: 16, marginTop: 24 },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  prefInput: { width: 80 },
});
