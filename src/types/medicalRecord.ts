import { ID, ISODateString, FirestoreTimestamp } from './common';

export enum MedicalRecordType {
  Doenca = 'DOENCA',
  Tratamento = 'TRATAMENTO',
  Vacina = 'VACINA',
  Exame = 'EXAME',
  Obito = 'OBITO',
  Observacao = 'OBSERVACAO',
}

export const MEDICAL_RECORD_TYPE_LABELS: Record<MedicalRecordType, string> = {
  [MedicalRecordType.Doenca]: 'Doença',
  [MedicalRecordType.Tratamento]: 'Tratamento',
  [MedicalRecordType.Vacina]: 'Vacina',
  [MedicalRecordType.Exame]: 'Exame',
  [MedicalRecordType.Obito]: 'Óbito',
  [MedicalRecordType.Observacao]: 'Observação',
};

export interface MedicalRecord {
  id: ID;
  birdId: ID;
  ownerUid: ID;
  type: MedicalRecordType;
  title: string;
  description?: string;
  startDate: ISODateString;
  endDate?: ISODateString;
  medication?: string;
  dosage?: string;
  attachmentUrls: string[];
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export type NewMedicalRecordInput = Omit<
  MedicalRecord,
  'id' | 'createdAt' | 'updatedAt'
>;
