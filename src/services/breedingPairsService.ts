import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import uuid from 'react-native-uuid';
import { db } from '../config/firebase';
import {
  BreedingPair,
  NewBreedingPairInput,
  BreedingPairStatus,
  ClutchEvent,
} from '../types/breedingPair';
import { ID, ISODateString } from '../types/common';
import { buildClutchSchedule, DEFAULT_INCUBATION_DAYS, WEANING_OFFSET_DAYS } from '../utils/dates';

const COLLECTION = 'breedingPairs';

function pairsCollection() {
  return collection(db, COLLECTION);
}

export function subscribeBreedingPairs(
  ownerUid: string,
  onUpdate: (pairs: BreedingPair[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const q = query(
    pairsCollection(),
    where('ownerUid', '==', ownerUid),
    orderBy('createdAt', 'desc'),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: BreedingPair[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<BreedingPair, 'id'>),
      }));
      onUpdate(list);
    },
    (err) => onError?.(err),
  );
}

export async function createBreedingPair(input: NewBreedingPairInput): Promise<ID> {
  const ref = doc(pairsCollection());
  const now = serverTimestamp();
  await setDoc(ref, {
    ...input,
    clutches: input.clutches ?? [],
    createdAt: now,
    updatedAt: now,
  });
  return ref.id;
}

export async function updatePairStatus(
  id: ID,
  status: BreedingPairStatus,
  endDate?: ISODateString,
): Promise<void> {
  const ref = doc(db, COLLECTION, id);
  await updateDoc(ref, {
    status,
    endDate: endDate ?? null,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteBreedingPair(id: ID): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}

export interface AddClutchInput {
  layDate: ISODateString;
  eggsLaid: number;
  incubationDays?: number;
  weaningDays?: number;
  notes?: string;
}

export function buildClutch(input: AddClutchInput): ClutchEvent {
  const incubationDays = input.incubationDays ?? DEFAULT_INCUBATION_DAYS;
  const weaningDays = input.weaningDays ?? WEANING_OFFSET_DAYS;
  const schedule = buildClutchSchedule(input.layDate, incubationDays, weaningDays);
  return {
    id: String(uuid.v4()),
    layDate: input.layDate,
    eggsLaid: input.eggsLaid,
    incubationDays,
    expectedHatchDate: schedule.expectedHatchDate,
    ovoscopyDueDate: schedule.ovoscopyDueDate,
    bandingWindowStart: schedule.bandingWindowStart,
    bandingWindowEnd: schedule.bandingWindowEnd,
    weaningDueDate: schedule.weaningDueDate,
    hatchedChicks: 0,
    chickBirdIds: [],
    notes: input.notes,
  };
}

export async function addClutch(pairId: ID, clutch: ClutchEvent): Promise<void> {
  const ref = doc(db, COLLECTION, pairId);
  await updateDoc(ref, {
    clutches: arrayUnion(clutch),
    updatedAt: serverTimestamp(),
  });
}

export async function removeClutch(pairId: ID, clutch: ClutchEvent): Promise<void> {
  const ref = doc(db, COLLECTION, pairId);
  await updateDoc(ref, {
    clutches: arrayRemove(clutch),
    updatedAt: serverTimestamp(),
  });
}

// Atualização de um clutch específico: Firestore não permite patch em item de
// array pelo índice, então recebemos o array completo e substituímos.
export async function replaceClutches(
  pairId: ID,
  clutches: ClutchEvent[],
): Promise<void> {
  const ref = doc(db, COLLECTION, pairId);
  await updateDoc(ref, {
    clutches,
    updatedAt: serverTimestamp(),
  });
}
