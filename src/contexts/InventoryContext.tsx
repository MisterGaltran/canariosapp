import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { InventoryItem } from '../types/inventory';
import { ID } from '../types/common';
import {
  subscribeInventory,
  isLowStock,
  isExpiringSoon,
  isExpired,
} from '../services/inventoryService';
import { useAuth } from './AuthContext';

interface InventoryContextValue {
  items: InventoryItem[];
  itemsById: Map<ID, InventoryItem>;
  lowStock: InventoryItem[];
  expiringSoon: InventoryItem[];
  expired: InventoryItem[];
  loading: boolean;
  error: string | null;
}

const InventoryContext = createContext<InventoryContextValue | null>(null);

export function InventoryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeInventory(
      user.uid,
      (list) => {
        setItems(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );
    return unsub;
  }, [user]);

  const value = useMemo<InventoryContextValue>(() => {
    const itemsById = new Map<ID, InventoryItem>();
    for (const it of items) itemsById.set(it.id, it);
    return {
      items,
      itemsById,
      lowStock: items.filter(isLowStock),
      expiringSoon: items.filter((i) => isExpiringSoon(i, 30) && !isExpired(i)),
      expired: items.filter(isExpired),
      loading,
      error,
    };
  }, [items, loading, error]);

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>;
}

export function useInventory(): InventoryContextValue {
  const ctx = useContext(InventoryContext);
  if (!ctx) throw new Error('useInventory deve ser usado dentro de InventoryProvider');
  return ctx;
}
