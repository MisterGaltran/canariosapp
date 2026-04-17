import { Bird } from '../types/bird';
import { ID } from '../types/common';

// Fórmula: 100 / quantidade de ancestrais daquele nível.
// Pai/Mãe = 50% cada; 4 Avós = 25% cada; 8 Bisavós = 12.5% cada;
// 16 Trisavós = 6.25% cada. Soma de todos ancestrais conhecidos → % total.
const LEVEL_WEIGHTS = [50, 25, 12.5, 6.25]; // níveis 1 a 4 (pais..trisavós)
const MAX_LEVELS = LEVEL_WEIGHTS.length;

export function calculateGeneticKnowledge(
  rootBirdId: ID,
  birdsById: Map<ID, Bird>,
): number {
  let total = 0;

  // BFS nível a nível. Cada nível tem 2^level slots; cada slot conhecido soma
  // o peso correspondente.
  let currentParents: Array<ID | null> = [rootBirdId];

  for (let level = 0; level < MAX_LEVELS; level++) {
    const nextParents: Array<ID | null> = [];
    for (const id of currentParents) {
      const bird = id ? birdsById.get(id) : null;
      const fatherId = bird?.fatherId ?? null;
      const motherId = bird?.motherId ?? null;
      nextParents.push(fatherId, motherId);
    }

    const weight = LEVEL_WEIGHTS[level];
    const knownCount = nextParents.filter((id) => id && birdsById.has(id)).length;
    total += knownCount * weight;

    currentParents = nextParents;
  }

  // Teto em 100 por segurança (arredondamentos podem ultrapassar em casos raros).
  return Math.min(100, Math.round(total * 100) / 100);
}

/**
 * Coleta todos os ancestrais de uma ave até determinada profundidade, com o
 * nível (1 = pais, 2 = avós, etc.) em que aparecem.
 */
function collectAncestors(
  rootId: ID,
  birdsById: Map<ID, Bird>,
  maxDepth: number,
): Map<ID, number> {
  const result = new Map<ID, number>();
  const queue: Array<{ id: ID | null; depth: number }> = [{ id: rootId, depth: 0 }];
  while (queue.length) {
    const { id, depth } = queue.shift()!;
    if (!id || depth >= maxDepth) continue;
    const bird = birdsById.get(id);
    if (!bird) continue;
    for (const parentId of [bird.fatherId, bird.motherId]) {
      if (!parentId) continue;
      const nextDepth = depth + 1;
      // Se já vimos num nível mais próximo, mantemos o nível menor.
      if (!result.has(parentId) || result.get(parentId)! > nextDepth) {
        result.set(parentId, nextDepth);
      }
      queue.push({ id: parentId, depth: nextDepth });
    }
  }
  return result;
}

export interface SharedAncestor {
  id: ID;
  depthFromA: number;
  depthFromB: number;
}

export function findSharedAncestors(
  birdAId: ID,
  birdBId: ID,
  birdsById: Map<ID, Bird>,
  maxDepth = 4,
): SharedAncestor[] {
  const a = collectAncestors(birdAId, birdsById, maxDepth);
  const b = collectAncestors(birdBId, birdsById, maxDepth);
  const shared: SharedAncestor[] = [];
  for (const [id, depthFromA] of a) {
    if (b.has(id)) {
      shared.push({ id, depthFromA, depthFromB: b.get(id)! });
    }
  }
  return shared.sort((x, y) => x.depthFromA + x.depthFromB - (y.depthFromA + y.depthFromB));
}

/**
 * Aproximação prática do coeficiente de Wright (F): cada ancestral comum
 * contribui 0.5^(nA + nB + 1), onde nA/nB são as gerações que separam cada
 * descendente do ancestral comum. Não cobre loops complexos, mas serve como
 * alerta confiável para avisar consanguinidade próxima (pais, avós, bisavós).
 */
export function calculateRelationshipCoefficient(
  birdAId: ID,
  birdBId: ID,
  birdsById: Map<ID, Bird>,
  maxDepth = 4,
): number {
  const shared = findSharedAncestors(birdAId, birdBId, birdsById, maxDepth);
  let f = 0;
  for (const s of shared) {
    f += Math.pow(0.5, s.depthFromA + s.depthFromB + 1);
  }
  return Math.min(1, Math.round(f * 10000) / 10000);
}
