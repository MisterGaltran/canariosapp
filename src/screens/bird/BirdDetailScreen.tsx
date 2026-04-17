import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, Alert, Image } from 'react-native';
import {
  Text,
  Card,
  Chip,
  Button,
  Divider,
  useTheme,
  SegmentedButtons,
  Portal,
  Dialog,
  TextInput,
  List,
  IconButton,
} from 'react-native-paper';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useBirds } from '../../contexts/BirdsContext';
import { BirdStatus, BIRD_STATUS_LABELS, SaleInfo } from '../../types/bird';
import { SEX_LABELS } from '../../types/common';
import { lookupSpecies, lookupClub } from '../../constants/birdData';
import { formatBR, todayISO } from '../../utils/dates';
import { calculateGeneticKnowledge } from '../../utils/genetics';
import { changeBirdStatus, deleteBird } from '../../services/birdsService';
import {
  subscribeMedicalRecordsForBird,
  deleteMedicalRecord,
} from '../../services/medicalRecordsService';
import { useAuth } from '../../contexts/AuthContext';
import { MedicalRecord, MEDICAL_RECORD_TYPE_LABELS } from '../../types/medicalRecord';
import { GenealogyTree } from '../../components/GenealogyTree';
import { PhotoGallery } from '../../components/PhotoGallery';
import { BirdQRCode } from '../../components/BirdQRCode';
import { exportCagePlate, exportPedigree } from '../../services/pdfService';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type R = RouteProp<RootStackParamList, 'BirdDetail'>;

type Tab = 'info' | 'genealogy' | 'medical';

const TERMINAL_STATUSES: BirdStatus[] = [
  BirdStatus.Vendido,
  BirdStatus.Obito,
  BirdStatus.Fuga,
  BirdStatus.Roubo,
];

export function BirdDetailScreen() {
  const nav = useNavigation<Nav>();
  const { params } = useRoute<R>();
  const theme = useTheme();
  const { user } = useAuth();
  const { birdsById } = useBirds();

  const bird = birdsById.get(params.birdId);

  const [tab, setTab] = useState<Tab>('info');
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [statusDialog, setStatusDialog] = useState<BirdStatus | null>(null);
  const [statusReason, setStatusReason] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [saleBuyer, setSaleBuyer] = useState('');
  const [saleDate, setSaleDate] = useState(todayISO());

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeMedicalRecordsForBird(user.uid, params.birdId, setRecords);
    return unsub;
  }, [user, params.birdId]);

  const knowledge = useMemo(() => {
    if (!bird) return 0;
    return calculateGeneticKnowledge(bird.id, birdsById);
  }, [bird, birdsById]);

  if (!bird) {
    return (
      <View style={styles.centered}>
        <Text variant="bodyLarge">Ave não encontrada.</Text>
        <Button onPress={() => nav.goBack()} style={{ marginTop: 12 }}>Voltar</Button>
      </View>
    );
  }

  const species = lookupSpecies(bird.speciesCode);
  const club = lookupClub(bird.ringData.clubCode);
  const ringLabel = `${bird.ringData.federationSigla} ${bird.ringData.clubCode}-${bird.ringData.sequential}/${bird.ringData.year}`;

  async function confirmStatusChange() {
    if (!statusDialog || !bird) return;

    let saleInfo: SaleInfo | undefined;
    if (statusDialog === BirdStatus.Vendido) {
      const price = Number(salePrice.replace(',', '.'));
      if (!Number.isFinite(price) || price < 0) {
        Alert.alert('Valor inválido', 'Informe um preço de venda válido.');
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(saleDate)) {
        Alert.alert('Data inválida', 'Use o formato AAAA-MM-DD para a data da venda.');
        return;
      }
      saleInfo = {
        price,
        buyerName: saleBuyer.trim() || undefined,
        saleDate,
        notes: statusReason.trim() || undefined,
      };
    }

    try {
      await changeBirdStatus(
        bird.id,
        statusDialog,
        statusReason.trim() || undefined,
        saleInfo,
      );
      setStatusDialog(null);
      setStatusReason('');
      setSalePrice('');
      setSaleBuyer('');
      setSaleDate(todayISO());
    } catch (e: any) {
      Alert.alert('Erro', e?.message ?? 'Não foi possível atualizar o status.');
    }
  }

  async function confirmDelete() {
    Alert.alert(
      'Remover ave',
      'Esta ação remove permanentemente a ave do banco. Para histórico genealógico, prefira "dar baixa". Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            if (!bird) return;
            try {
              await deleteBird(bird.id);
              nav.goBack();
            } catch (e: any) {
              Alert.alert('Erro', e?.message ?? 'Falha ao remover.');
            }
          },
        },
      ],
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={styles.container}>
        <Card mode="elevated" style={styles.headerCard}>
          <Card.Content>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text variant="titleLarge" style={{ fontWeight: '700' }}>{ringLabel}</Text>
              <Chip compact mode="flat">{BIRD_STATUS_LABELS[bird.status]}</Chip>
            </View>
            <Text variant="bodyMedium" style={{ color: '#555', marginTop: 4 }}>
              {species?.name ?? bird.speciesCode} • {SEX_LABELS[bird.sex]}
            </Text>
          </Card.Content>
        </Card>

        <SegmentedButtons
          value={tab}
          onValueChange={(v) => setTab(v as Tab)}
          buttons={[
            { value: 'info', label: 'Ficha' },
            { value: 'genealogy', label: 'Árvore' },
            { value: 'medical', label: 'Prontuário' },
          ]}
          style={{ marginVertical: 12 }}
        />

        {tab === 'info' && (
          <>
          <Card mode="outlined" style={{ marginBottom: 12 }}>
            <Card.Content>
              <Text variant="titleMedium" style={{ fontWeight: '700', marginBottom: 8 }}>Fotos</Text>
              <PhotoGallery bird={bird} />
            </Card.Content>
          </Card>
          <Card mode="outlined">
            <Card.Content>
              <Row label="Bitola" value={`${bird.ringData.bitolaMm.toFixed(1)} mm`} />
              <Row label="Cor da anilha" value={bird.ringData.color || '—'} />
              <Row label="Clube" value={club ? `${club.code} — ${club.name}` : bird.ringData.clubCode} />
              <Row label="Criador nº" value={bird.ringData.breederNumber} />
              <Divider style={{ marginVertical: 8 }} />
              <Row label="Nascimento" value={formatBR(bird.birthDate)} />
              <Row label="Conhecimento genético" value={`${knowledge.toFixed(2)}%`} />
              {bird.saleInfo ? (
                <>
                  <Divider style={{ marginVertical: 8 }} />
                  <Row label="Venda" value={`R$ ${bird.saleInfo.price.toFixed(2)}`} />
                  {bird.saleInfo.buyerName ? (
                    <Row label="Comprador" value={bird.saleInfo.buyerName} />
                  ) : null}
                  <Row label="Data da venda" value={formatBR(bird.saleInfo.saleDate)} />
                </>
              ) : null}
              {bird.notes ? (
                <>
                  <Divider style={{ marginVertical: 8 }} />
                  <Text variant="bodyMedium" style={{ color: '#555' }}>Observações</Text>
                  <Text variant="bodyLarge">{bird.notes}</Text>
                </>
              ) : null}
            </Card.Content>
          </Card>
          <Card mode="outlined" style={{ marginTop: 12 }}>
            <Card.Content>
              <Text variant="titleMedium" style={{ fontWeight: '700', marginBottom: 8 }}>
                QR da ave
              </Text>
              <Text variant="bodySmall" style={{ color: '#666', marginBottom: 12 }}>
                Abra com a câmera para ir direto à ficha no app.
              </Text>
              <View style={{ alignItems: 'center' }}>
                <BirdQRCode birdId={bird.id} size={160} />
              </View>
            </Card.Content>
          </Card>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <Button
              mode="outlined"
              icon="card-text-outline"
              onPress={() => exportCagePlate(bird).catch((e) => Alert.alert('Erro', e?.message ?? ''))}
              style={{ flex: 1 }}
            >
              Placa
            </Button>
            <Button
              mode="outlined"
              icon="file-document-outline"
              onPress={() =>
                exportPedigree(bird, birdsById).catch((e) => Alert.alert('Erro', e?.message ?? ''))
              }
              style={{ flex: 1 }}
            >
              Pedigree
            </Button>
          </View>
          </>
        )}

        {tab === 'genealogy' && (
          <Card mode="outlined">
            <Card.Content>
              <Text variant="titleMedium" style={{ fontWeight: '700', marginBottom: 8 }}>
                Conhecimento genético: {knowledge.toFixed(2)}%
              </Text>
              <Text variant="bodySmall" style={{ color: '#666', marginBottom: 12 }}>
                Soma ponderada dos ancestrais conhecidos até a 4ª geração.
              </Text>
              <GenealogyTree rootBirdId={bird.id} birdsById={birdsById} generations={3} />
            </Card.Content>
          </Card>
        )}

        {tab === 'medical' && (
          <View>
            <Button
              mode="contained"
              icon="plus"
              onPress={() => nav.navigate('MedicalRecordCreate', { birdId: bird.id })}
              style={{ marginBottom: 12 }}
              contentStyle={{ paddingVertical: 4 }}
            >
              Nova ocorrência
            </Button>
            {records.length === 0 ? (
              <Card mode="outlined">
                <Card.Content>
                  <Text variant="bodyMedium" style={{ textAlign: 'center', color: '#666' }}>
                    Nenhuma ocorrência registrada.
                  </Text>
                </Card.Content>
              </Card>
            ) : (
              records.map((r) => (
                <Card mode="outlined" key={r.id} style={{ marginBottom: 10 }}>
                  <Card.Content>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <View style={{ flex: 1 }}>
                        <Text variant="titleSmall" style={{ fontWeight: '700' }}>
                          {MEDICAL_RECORD_TYPE_LABELS[r.type]} — {r.title}
                        </Text>
                        <Text variant="bodySmall" style={{ color: '#666' }}>
                          {formatBR(r.startDate)}
                          {r.endDate ? ` → ${formatBR(r.endDate)}` : ''}
                        </Text>
                        {r.description ? (
                          <Text variant="bodyMedium" style={{ marginTop: 4 }}>{r.description}</Text>
                        ) : null}
                        {r.medication ? (
                          <Text variant="bodySmall" style={{ color: '#555', marginTop: 4 }}>
                            💊 {r.medication}{r.dosage ? ` — ${r.dosage}` : ''}
                          </Text>
                        ) : null}
                        {r.attachmentUrls && r.attachmentUrls.length > 0 && (
                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            style={{ marginTop: 8 }}
                          >
                            {r.attachmentUrls.map((url) => (
                              <Image
                                key={url}
                                source={{ uri: url }}
                                style={{
                                  width: 60,
                                  height: 60,
                                  borderRadius: 8,
                                  marginRight: 6,
                                  backgroundColor: '#EFEADA',
                                }}
                              />
                            ))}
                          </ScrollView>
                        )}
                      </View>
                      <IconButton
                        icon="delete-outline"
                        onPress={() =>
                          Alert.alert('Remover ocorrência?', '', [
                            { text: 'Cancelar', style: 'cancel' },
                            {
                              text: 'Remover',
                              style: 'destructive',
                              onPress: () => deleteMedicalRecord(r.id),
                            },
                          ])
                        }
                      />
                    </View>
                  </Card.Content>
                </Card>
              ))
            )}
          </View>
        )}

        <Divider style={{ marginVertical: 16 }} />

        <List.Section>
          <List.Subheader>Ações</List.Subheader>
          <Button
            mode="outlined"
            icon="pencil"
            onPress={() => nav.navigate('BirdEdit', { birdId: bird.id })}
            style={styles.actionBtn}
          >
            Editar
          </Button>
          {bird.status === BirdStatus.Ativo && (
            <>
              <Text variant="bodySmall" style={{ color: '#666', marginTop: 12, marginBottom: 4 }}>
                Dar baixa (mantém no histórico):
              </Text>
              {TERMINAL_STATUSES.map((s) => (
                <Button
                  key={s}
                  mode="outlined"
                  onPress={() => setStatusDialog(s)}
                  style={styles.actionBtn}
                >
                  {BIRD_STATUS_LABELS[s]}
                </Button>
              ))}
            </>
          )}
          {bird.status !== BirdStatus.Ativo && (
            <Button
              mode="outlined"
              icon="restore"
              onPress={() => setStatusDialog(BirdStatus.Ativo)}
              style={styles.actionBtn}
            >
              Reativar ave
            </Button>
          )}
          <Button
            mode="text"
            icon="delete-outline"
            textColor={theme.colors.error}
            onPress={confirmDelete}
            style={styles.actionBtn}
          >
            Remover definitivamente
          </Button>
        </List.Section>
      </View>

      <Portal>
        <Dialog visible={!!statusDialog} onDismiss={() => setStatusDialog(null)}>
          <Dialog.Title>
            {statusDialog ? `Marcar como ${BIRD_STATUS_LABELS[statusDialog]}?` : ''}
          </Dialog.Title>
          <Dialog.Content>
            {statusDialog === BirdStatus.Vendido && (
              <>
                <TextInput
                  label="Preço de venda (R$)"
                  value={salePrice}
                  onChangeText={setSalePrice}
                  mode="outlined"
                  keyboardType="decimal-pad"
                  left={<TextInput.Affix text="R$" />}
                  style={{ marginBottom: 8 }}
                />
                <TextInput
                  label="Comprador (opcional)"
                  value={saleBuyer}
                  onChangeText={setSaleBuyer}
                  mode="outlined"
                  style={{ marginBottom: 8 }}
                />
                <TextInput
                  label="Data da venda (AAAA-MM-DD)"
                  value={saleDate}
                  onChangeText={setSaleDate}
                  mode="outlined"
                  keyboardType="numbers-and-punctuation"
                  style={{ marginBottom: 8 }}
                />
              </>
            )}
            <TextInput
              label={statusDialog === BirdStatus.Vendido ? 'Observações' : 'Motivo (opcional)'}
              value={statusReason}
              onChangeText={setStatusReason}
              mode="outlined"
              multiline
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setStatusDialog(null)}>Cancelar</Button>
            <Button onPress={confirmStatusChange} mode="contained">Confirmar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text variant="bodyMedium" style={{ color: '#666' }}>{label}</Text>
      <Text variant="bodyLarge" style={{ fontWeight: '600' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  headerCard: { backgroundColor: '#fff' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  actionBtn: { marginVertical: 4 },
});
