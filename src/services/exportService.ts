import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  collection,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { Bird, BIRD_STATUS_LABELS } from '../types/bird';
import { SEX_LABELS } from '../types/common';
import { lookupSpecies, lookupClub } from '../constants/birdData';
import { db } from '../config/firebase';

const HEADERS = [
  'id',
  'anilha',
  'federacao',
  'clube',
  'clube_nome',
  'criador',
  'sequencial',
  'ano',
  'bitola_mm',
  'cor_anilha',
  'especie_codigo',
  'especie_nome',
  'familia',
  'sexo',
  'nascimento',
  'status',
  'motivo_status',
  'pai_id',
  'mae_id',
  'observacoes',
];

function escapeCSV(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const s = String(value);
  if (/[",\n;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function birdToRow(bird: Bird): string {
  const species = lookupSpecies(bird.speciesCode);
  const club = lookupClub(bird.ringData.clubCode);
  const ringFull = `${bird.ringData.clubCode}-${bird.ringData.sequential}/${bird.ringData.year}`;
  const values: Array<string | number | null | undefined> = [
    bird.id,
    ringFull,
    bird.ringData.federationSigla,
    bird.ringData.clubCode,
    club?.name ?? '',
    bird.ringData.breederNumber,
    bird.ringData.sequential,
    bird.ringData.year,
    bird.ringData.bitolaMm,
    bird.ringData.color,
    bird.speciesCode,
    species?.name ?? '',
    bird.nomenclatureFamily,
    SEX_LABELS[bird.sex],
    bird.birthDate,
    BIRD_STATUS_LABELS[bird.status],
    bird.statusReason ?? '',
    bird.fatherId ?? '',
    bird.motherId ?? '',
    bird.notes ?? '',
  ];
  return values.map(escapeCSV).join(',');
}

export async function exportBirdsToCSV(birds: Bird[]): Promise<void> {
  const rows = [HEADERS.join(','), ...birds.map(birdToRow)];
  // BOM + CRLF: Excel pt-BR reconhece acentos e separa em colunas.
  const content = '\uFEFF' + rows.join('\r\n');

  const fileUri = `${FileSystem.cacheDirectory}plantel_${new Date().toISOString().slice(0, 10)}.csv`;
  await FileSystem.writeAsStringAsync(fileUri, content, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'text/csv',
      dialogTitle: 'Exportar plantel',
      UTI: 'public.comma-separated-values-text',
    });
  }
}

/**
 * Backup completo em JSON: puxa todas as coleções do usuário via Firestore REST
 * e grava num arquivo .json compartilhável. Não depende dos contexts — funciona
 * mesmo se alguma coleção ainda não estiver carregada na memória.
 */
export async function exportFullBackup(ownerUid: string): Promise<void> {
  const [birds, breedingPairs, medicalRecords, inventoryItems, expenses] = await Promise.all([
    fetchOwned('birds', ownerUid),
    fetchOwned('breedingPairs', ownerUid),
    fetchOwned('medicalRecords', ownerUid),
    fetchOwned('inventoryItems', ownerUid),
    fetchOwned('expenses', ownerUid),
  ]);

  const backup = {
    appVersion: '0.3.0',
    exportedAt: new Date().toISOString(),
    ownerUid,
    counts: {
      birds: birds.length,
      breedingPairs: breedingPairs.length,
      medicalRecords: medicalRecords.length,
      inventoryItems: inventoryItems.length,
      expenses: expenses.length,
    },
    data: {
      birds,
      breedingPairs,
      medicalRecords,
      inventoryItems,
      expenses,
    },
  };

  const content = JSON.stringify(backup, null, 2);
  const fileUri = `${FileSystem.cacheDirectory}canarios_backup_${new Date()
    .toISOString()
    .slice(0, 10)}.json`;
  await FileSystem.writeAsStringAsync(fileUri, content, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'application/json',
      dialogTitle: 'Backup completo',
      UTI: 'public.json',
    });
  }
}

async function fetchOwned(collectionName: string, ownerUid: string): Promise<unknown[]> {
  const q = query(collection(db, collectionName), where('ownerUid', '==', ownerUid));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
