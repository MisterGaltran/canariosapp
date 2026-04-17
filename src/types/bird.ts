import {
  ID,
  ISODateString,
  FirestoreTimestamp,
  Sex,
  NomenclatureFamily,
} from './common';

export interface SaleInfo {
  price: number;          // em BRL (reais)
  buyerName?: string;
  saleDate: ISODateString;
  notes?: string;
}

export enum BirdStatus {
  Ativo = 'ATIVO',
  Vendido = 'VENDIDO',
  Obito = 'OBITO',
  Fuga = 'FUGA',
  Roubo = 'ROUBO',
}

export const BIRD_STATUS_LABELS: Record<BirdStatus, string> = {
  [BirdStatus.Ativo]: 'Ativo',
  [BirdStatus.Vendido]: 'Vendido',
  [BirdStatus.Obito]: 'Óbito',
  [BirdStatus.Fuga]: 'Fuga',
  [BirdStatus.Roubo]: 'Roubo',
};

export interface RingData {
  federationSigla: string;
  clubCode: string;
  breederNumber: string;
  sequential: string;
  year: number;
  bitolaMm: number;
  color: string;
}

export interface Bird {
  id: ID;
  ownerUid: ID;

  ringData: RingData;

  speciesCode: string;
  nomenclatureFamily: NomenclatureFamily;

  birthDate: ISODateString;
  sex: Sex;

  fatherId: ID | null;
  motherId: ID | null;

  status: BirdStatus;
  statusChangedAt?: FirestoreTimestamp;
  statusReason?: string;
  saleInfo?: SaleInfo;

  photoUrls: string[];
  notes?: string;

  geneticKnowledgePct?: number;

  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export type NewBirdInput = Omit<
  Bird,
  'id' | 'createdAt' | 'updatedAt' | 'geneticKnowledgePct'
>;
