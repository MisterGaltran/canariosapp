export type ID = string;

export type ISODateString = string;

export interface FirestoreTimestamp {
  seconds: number;
  nanoseconds: number;
}

export enum Sex {
  Macho = 'MACHO',
  Femea = 'FEMEA',
  Indeterminado = 'INDETERMINADO',
}

export const SEX_LABELS: Record<Sex, string> = {
  [Sex.Macho]: 'Macho',
  [Sex.Femea]: 'Fêmea',
  [Sex.Indeterminado]: 'Indeterminado',
};

export type NomenclatureFamily = 'CC' | 'CP' | 'EXOTIC';
