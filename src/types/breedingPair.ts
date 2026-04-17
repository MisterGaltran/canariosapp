import { ID, ISODateString, FirestoreTimestamp } from './common';

export enum BreedingPairStatus {
  Ativo = 'ATIVO',
  Encerrado = 'ENCERRADO',
}

export const BREEDING_PAIR_STATUS_LABELS: Record<BreedingPairStatus, string> = {
  [BreedingPairStatus.Ativo]: 'Ativo',
  [BreedingPairStatus.Encerrado]: 'Encerrado',
};

export interface ClutchEvent {
  id: ID;
  layDate: ISODateString;
  eggsLaid: number;
  incubationDays: number;
  expectedHatchDate: ISODateString;
  actualHatchDate?: ISODateString;

  ovoscopyDueDate: ISODateString;
  bandingWindowStart: ISODateString;
  bandingWindowEnd: ISODateString;
  weaningDueDate: ISODateString;

  hatchedChicks: number;
  chickBirdIds: ID[];
  notes?: string;

  // IDs de notificações locais agendadas — usados para cancelar se o clutch
  // for editado ou deletado antes do disparo.
  alertIds?: {
    ovoscopy: string | null;
    banding: string | null;
    weaning: string | null;
  };
}

export interface BreedingPair {
  id: ID;
  ownerUid: ID;
  maleId: ID;
  femaleId: ID;
  startDate: ISODateString;
  endDate?: ISODateString;
  clutches: ClutchEvent[];
  status: BreedingPairStatus;
  notes?: string;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export type NewBreedingPairInput = Omit<
  BreedingPair,
  'id' | 'createdAt' | 'updatedAt' | 'clutches'
> & { clutches?: ClutchEvent[] };
