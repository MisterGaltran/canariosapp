import { BreedingPair, BreedingPairStatus, ClutchEvent } from '../types/breedingPair';
import { ISODateString, ID } from '../types/common';
import { todayISO } from './dates';

export type EventKind = 'OVOSCOPY' | 'BANDING_START' | 'BANDING_END' | 'HATCH' | 'WEANING';

export interface UpcomingEvent {
  kind: EventKind;
  date: ISODateString;
  pairId: ID;
  clutchId: ID;
  label: string;
  description: string;
}

const KIND_LABELS: Record<EventKind, string> = {
  OVOSCOPY: '🔦 Ovoscopia',
  HATCH: '🐣 Nascimento previsto',
  BANDING_START: '💍 Início anilhamento',
  BANDING_END: '⏳ Fim da janela de anilhamento',
  WEANING: '🍼 Desmame',
};

function clutchEvents(pair: BreedingPair, clutch: ClutchEvent, pairLabel: string): UpcomingEvent[] {
  const base = { pairId: pair.id, clutchId: clutch.id };
  return [
    {
      kind: 'OVOSCOPY',
      date: clutch.ovoscopyDueDate,
      label: KIND_LABELS.OVOSCOPY,
      description: pairLabel,
      ...base,
    },
    {
      kind: 'HATCH',
      date: clutch.expectedHatchDate,
      label: KIND_LABELS.HATCH,
      description: pairLabel,
      ...base,
    },
    {
      kind: 'BANDING_START',
      date: clutch.bandingWindowStart,
      label: KIND_LABELS.BANDING_START,
      description: pairLabel,
      ...base,
    },
    {
      kind: 'BANDING_END',
      date: clutch.bandingWindowEnd,
      label: KIND_LABELS.BANDING_END,
      description: pairLabel,
      ...base,
    },
    {
      kind: 'WEANING',
      date: clutch.weaningDueDate,
      label: KIND_LABELS.WEANING,
      description: pairLabel,
      ...base,
    },
  ];
}

/**
 * Agrega todos os próximos eventos de manejo de todos os casais ativos,
 * filtra os que já passaram e retorna em ordem cronológica.
 */
export function buildUpcomingEvents(
  pairs: BreedingPair[],
  pairLabelOf: (pair: BreedingPair) => string,
  maxItems = 10,
): UpcomingEvent[] {
  const today = todayISO();
  const all: UpcomingEvent[] = [];
  for (const pair of pairs) {
    if (pair.status !== BreedingPairStatus.Ativo) continue;
    const label = pairLabelOf(pair);
    for (const clutch of pair.clutches) {
      all.push(...clutchEvents(pair, clutch, label));
    }
  }
  return all
    .filter((e) => e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, maxItems);
}
