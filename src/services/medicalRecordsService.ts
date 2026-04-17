import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  setDoc,
  deleteDoc,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { MedicalRecord, NewMedicalRecordInput } from '../types/medicalRecord';
import { ID } from '../types/common';

const COLLECTION = 'medicalRecords';

function recordsCollection() {
  return collection(db, COLLECTION);
}

export function subscribeMedicalRecordsForBird(
  ownerUid: string,
  birdId: ID,
  onUpdate: (records: MedicalRecord[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const q = query(
    recordsCollection(),
    where('ownerUid', '==', ownerUid),
    where('birdId', '==', birdId),
    orderBy('startDate', 'desc'),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: MedicalRecord[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MedicalRecord, 'id'>),
      }));
      onUpdate(list);
    },
    (err) => onError?.(err),
  );
}

export async function createMedicalRecord(input: NewMedicalRecordInput): Promise<ID> {
  const ref = doc(recordsCollection());
  const now = serverTimestamp();
  await setDoc(ref, {
    ...input,
    createdAt: now,
    updatedAt: now,
  });
  return ref.id;
}

export async function deleteMedicalRecord(id: ID): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
