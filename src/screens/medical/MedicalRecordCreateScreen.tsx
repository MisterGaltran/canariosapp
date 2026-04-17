import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  Text,
  TextInput,
  Button,
  SegmentedButtons,
  useTheme,
  Snackbar,
  HelperText,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../contexts/AuthContext';
import { createMedicalRecord } from '../../services/medicalRecordsService';
import {
  MedicalRecordType,
  MEDICAL_RECORD_TYPE_LABELS,
  NewMedicalRecordInput,
} from '../../types/medicalRecord';
import { todayISO, formatBR } from '../../utils/dates';
import { MedicalPhotoPicker } from '../../components/MedicalPhotoPicker';
import { deletePhotoByUrl } from '../../services/photosService';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type R = RouteProp<RootStackParamList, 'MedicalRecordCreate'>;

const TYPE_OPTIONS: MedicalRecordType[] = [
  MedicalRecordType.Doenca,
  MedicalRecordType.Tratamento,
  MedicalRecordType.Vacina,
  MedicalRecordType.Exame,
  MedicalRecordType.Observacao,
];

export function MedicalRecordCreateScreen() {
  const nav = useNavigation<Nav>();
  const { params } = useRoute<R>();
  const theme = useTheme();
  const { user } = useAuth();

  const [type, setType] = useState<MedicalRecordType>(MedicalRecordType.Tratamento);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(todayISO());
  const [endDate, setEndDate] = useState('');
  const [medication, setMedication] = useState('');
  const [dosage, setDosage] = useState('');
  const [attachmentUrls, setAttachmentUrls] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validStart = /^\d{4}-\d{2}-\d{2}$/.test(startDate);
  const validEnd = endDate === '' || /^\d{4}-\d{2}-\d{2}$/.test(endDate);
  const canSave = !!(user && title.trim() && validStart && validEnd);

  async function handleSave() {
    if (!canSave || !user) return;
    setSaving(true);
    try {
      const input: NewMedicalRecordInput = {
        birdId: params.birdId,
        ownerUid: user.uid,
        type,
        title: title.trim(),
        description: description.trim() || undefined,
        startDate,
        endDate: endDate || undefined,
        medication: medication.trim() || undefined,
        dosage: dosage.trim() || undefined,
        attachmentUrls,
      };
      await createMedicalRecord(input);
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
        <Text variant="bodyMedium" style={{ marginBottom: 8, color: '#555' }}>Tipo</Text>
        <SegmentedButtons
          value={type}
          onValueChange={(v) => setType(v as MedicalRecordType)}
          density="small"
          buttons={TYPE_OPTIONS.map((t) => ({
            value: t,
            label: MEDICAL_RECORD_TYPE_LABELS[t],
          }))}
          style={{ marginBottom: 16 }}
        />

        <TextInput
          label="Título"
          value={title}
          onChangeText={setTitle}
          mode="outlined"
          style={{ marginBottom: 12 }}
        />

        <TextInput
          label="Descrição"
          value={description}
          onChangeText={setDescription}
          mode="outlined"
          multiline
          numberOfLines={3}
          style={{ marginBottom: 12 }}
        />

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <TextInput
              label="Início"
              value={startDate}
              onChangeText={setStartDate}
              mode="outlined"
              keyboardType="numbers-and-punctuation"
            />
            <HelperText type="info" visible>
              {validStart ? formatBR(startDate) : 'AAAA-MM-DD'}
            </HelperText>
          </View>
          <View style={{ flex: 1 }}>
            <TextInput
              label="Fim (opcional)"
              value={endDate}
              onChangeText={setEndDate}
              mode="outlined"
              keyboardType="numbers-and-punctuation"
            />
            <HelperText type="info" visible>
              {endDate === '' ? '—' : validEnd ? formatBR(endDate) : 'AAAA-MM-DD'}
            </HelperText>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
          <TextInput
            label="Medicação"
            value={medication}
            onChangeText={setMedication}
            mode="outlined"
            style={{ flex: 1 }}
          />
          <TextInput
            label="Dose"
            value={dosage}
            onChangeText={setDosage}
            mode="outlined"
            style={{ flex: 1 }}
          />
        </View>

        <Text variant="bodyMedium" style={{ marginTop: 20, marginBottom: 8, color: '#555' }}>
          Anexos (receitas, fotos da lesão, exames)
        </Text>
        <MedicalPhotoPicker urls={attachmentUrls} onChange={setAttachmentUrls} />

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
          <Button
            mode="outlined"
            onPress={async () => {
              // limpa fotos órfãs do storage antes de voltar
              for (const u of attachmentUrls) await deletePhotoByUrl(u);
              nav.goBack();
            }}
            style={{ flex: 1 }}
          >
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
            Salvar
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
