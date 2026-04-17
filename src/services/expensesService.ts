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
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Expense, NewExpenseInput } from '../types/expense';
import { ID } from '../types/common';

const COLLECTION = 'expenses';

function expensesCollection() {
  return collection(db, COLLECTION);
}

export function subscribeExpenses(
  ownerUid: string,
  onUpdate: (items: Expense[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const q = query(
    expensesCollection(),
    where('ownerUid', '==', ownerUid),
    orderBy('date', 'desc'),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: Expense[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Expense, 'id'>),
      }));
      onUpdate(list);
    },
    (err) => onError?.(err),
  );
}

export async function createExpense(input: NewExpenseInput): Promise<ID> {
  const ref = doc(expensesCollection());
  const now = serverTimestamp();
  await setDoc(ref, { ...input, createdAt: now, updatedAt: now });
  return ref.id;
}

export async function updateExpense(id: ID, patch: Partial<Expense>): Promise<void> {
  const ref = doc(db, COLLECTION, id);
  await updateDoc(ref, { ...patch, updatedAt: serverTimestamp() });
}

export async function deleteExpense(id: ID): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
