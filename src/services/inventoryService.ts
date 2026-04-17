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
import {
  InventoryItem,
  NewInventoryItemInput,
} from '../types/inventory';
import { ID } from '../types/common';

const COLLECTION = 'inventoryItems';

function itemsCollection() {
  return collection(db, COLLECTION);
}

export function subscribeInventory(
  ownerUid: string,
  onUpdate: (items: InventoryItem[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const q = query(
    itemsCollection(),
    where('ownerUid', '==', ownerUid),
    orderBy('name', 'asc'),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: InventoryItem[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<InventoryItem, 'id'>),
      }));
      onUpdate(list);
    },
    (err) => onError?.(err),
  );
}

export async function createInventoryItem(input: NewInventoryItemInput): Promise<ID> {
  const ref = doc(itemsCollection());
  const now = serverTimestamp();
  await setDoc(ref, { ...input, createdAt: now, updatedAt: now });
  return ref.id;
}

export async function updateInventoryItem(
  id: ID,
  patch: Partial<InventoryItem>,
): Promise<void> {
  const ref = doc(db, COLLECTION, id);
  await updateDoc(ref, { ...patch, updatedAt: serverTimestamp() });
}

export async function deleteInventoryItem(id: ID): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}

export function daysUntilExpiry(expiryDate: string | undefined): number | null {
  if (!expiryDate) return null;
  const [y, m, d] = expiryDate.split('-').map(Number);
  const exp = Date.UTC(y, m - 1, d);
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((exp - today) / (24 * 60 * 60 * 1000));
}

export function isLowStock(item: InventoryItem): boolean {
  return item.quantity <= item.lowStockThreshold;
}

export function isExpiringSoon(item: InventoryItem, withinDays = 30): boolean {
  const d = daysUntilExpiry(item.expiryDate);
  return d !== null && d >= 0 && d <= withinDays;
}

export function isExpired(item: InventoryItem): boolean {
  const d = daysUntilExpiry(item.expiryDate);
  return d !== null && d < 0;
}
