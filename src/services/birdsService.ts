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
  Timestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Bird, NewBirdInput, BirdStatus, SaleInfo } from '../types/bird';
import { ID, FirestoreTimestamp } from '../types/common';

const COLLECTION = 'birds';

function birdsCollection() {
  return collection(db, COLLECTION);
}

export function subscribeBirds(
  ownerUid: string,
  onUpdate: (birds: Bird[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const q = query(
    birdsCollection(),
    where('ownerUid', '==', ownerUid),
    orderBy('createdAt', 'desc'),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: Bird[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Bird, 'id'>) }));
      onUpdate(list);
    },
    (err) => onError?.(err),
  );
}

export async function createBird(input: NewBirdInput): Promise<ID> {
  const ref = doc(birdsCollection());
  const now = serverTimestamp();
  await setDoc(ref, {
    ...input,
    createdAt: now,
    updatedAt: now,
  });
  return ref.id;
}

export async function updateBird(id: ID, patch: Partial<Bird>): Promise<void> {
  const ref = doc(db, COLLECTION, id);
  await updateDoc(ref, { ...patch, updatedAt: serverTimestamp() });
}

export async function changeBirdStatus(
  id: ID,
  status: BirdStatus,
  reason?: string,
  saleInfo?: SaleInfo,
): Promise<void> {
  const ref = doc(db, COLLECTION, id);
  const payload: Record<string, unknown> = {
    status,
    statusReason: reason ?? null,
    statusChangedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  // Só grava saleInfo quando a transição é para Vendido. Para outros status,
  // limpa o campo (Firestore: valor null remove na próxima leitura prática).
  if (status === BirdStatus.Vendido && saleInfo) {
    payload.saleInfo = saleInfo;
  } else if (status !== BirdStatus.Vendido) {
    payload.saleInfo = null;
  }
  await updateDoc(ref, payload);
}

export async function deleteBird(id: ID): Promise<void> {
  const ref = doc(db, COLLECTION, id);
  await deleteDoc(ref);
}

export function tsToDate(ts: FirestoreTimestamp | undefined): Date | null {
  if (!ts) return null;
  return new Timestamp(ts.seconds, ts.nanoseconds).toDate();
}
