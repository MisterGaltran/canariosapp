import { BreedingPair, BreedingPairStatus } from '../types/breedingPair';
import { Bird } from '../types/bird';
import { ID, ISODateString } from '../types/common';

export type TimelineEventKind =
  | 'PAIR_CREATED'
  | 'CLUTCH_LAID'
  | 'HATCH'
  | 'CHICK_LINKED'
  | 'PAIR_CLOSED';

export interface TimelineEvent {
  kind: TimelineEventKind;
  date: ISODateString;
  icon: string;
  title: string;
  description?: string;
  birdId?: ID;
}

/**
 * Deriva eventos do casal a partir dos dados já armazenados. Não persiste nada
 * extra — o histórico é sempre recalculado a partir de pair.clutches e
 * chickBirdIds mapeados para birthDate das aves.
 */
export function buildPairTimeline(
  pair: BreedingPair,
  birdsById: Map<ID, Bird>,
): TimelineEvent[] {
  const events: TimelineEvent[] = [];

  events.push({
    kind: 'PAIR_CREATED',
    date: pair.startDate,
    icon: 'heart',
    title: 'Casal formado',
  });

  for (const c of pair.clutches) {
    events.push({
      kind: 'CLUTCH_LAID',
      date: c.layDate,
      icon: 'egg-outline',
      title: `Postura (${c.eggsLaid} ${c.eggsLaid === 1 ? 'ovo' : 'ovos'})`,
      description: `Nascimento previsto ${c.expectedHatchDate}`,
    });
    if (c.actualHatchDate) {
      events.push({
        kind: 'HATCH',
        date: c.actualHatchDate,
        icon: 'egg',
        title: `Eclosão — ${c.hatchedChicks} filhote(s)`,
        description: `Fertilidade ${Math.round((c.hatchedChicks / Math.max(1, c.eggsLaid)) * 100)}%`,
      });
    }
    for (const chickId of c.chickBirdIds) {
      const chick = birdsById.get(chickId);
      if (chick) {
        events.push({
          kind: 'CHICK_LINKED',
          date: chick.birthDate,
          icon: 'bird',
          title: `Filhote vinculado: ${chick.ringData.clubCode}-${chick.ringData.sequential}/${chick.ringData.year}`,
          birdId: chick.id,
        });
      }
    }
  }

  if (pair.status === BreedingPairStatus.Encerrado && pair.endDate) {
    events.push({
      kind: 'PAIR_CLOSED',
      date: pair.endDate,
      icon: 'stop-circle-outline',
      title: 'Casal encerrado',
    });
  }

  // Do mais recente para o mais antigo
  return events.sort((a, b) => b.date.localeCompare(a.date));
}
