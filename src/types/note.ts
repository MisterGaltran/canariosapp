import { ID, ISODateString, FirestoreTimestamp } from './common';

/**
 * Entrada livre no diário do criador. Não obrigatoriamente ligada a uma ave
 * ou casal específicos — serve para anotações gerais ("observei canto fraco
 * em vários machos hoje", "choveu muito, aves molhadas").
 */
export interface Note {
  id: ID;
  ownerUid: ID;
  date: ISODateString;
  title: string;
  body: string;
  // Vínculos opcionais para filtros futuros.
  birdId?: ID;
  pairId?: ID;
  tags?: string[];
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export type NewNoteInput = Omit<Note, 'id' | 'createdAt' | 'updatedAt'>;
