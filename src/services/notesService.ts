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
import { Note, NewNoteInput } from '../types/note';
import { ID } from '../types/common';

const COLLECTION = 'notes';

function notesCollection() {
  return collection(db, COLLECTION);
}

export function subscribeNotes(
  ownerUid: string,
  onUpdate: (items: Note[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const q = query(
    notesCollection(),
    where('ownerUid', '==', ownerUid),
    orderBy('date', 'desc'),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: Note[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Note, 'id'>),
      }));
      onUpdate(list);
    },
    (err) => onError?.(err),
  );
}

export async function createNote(input: NewNoteInput): Promise<ID> {
  const ref = doc(notesCollection());
  const now = serverTimestamp();
  await setDoc(ref, { ...input, createdAt: now, updatedAt: now });
  return ref.id;
}

export async function updateNote(id: ID, patch: Partial<Note>): Promise<void> {
  const ref = doc(db, COLLECTION, id);
  await updateDoc(ref, { ...patch, updatedAt: serverTimestamp() });
}

export async function deleteNote(id: ID): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
