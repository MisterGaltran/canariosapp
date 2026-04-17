import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { Bird, BirdStatus } from '../types/bird';
import { ID } from '../types/common';
import { subscribeBirds } from '../services/birdsService';
import { useAuth } from './AuthContext';

interface BirdsContextValue {
  birds: Bird[];
  birdsById: Map<ID, Bird>;
  activeBirds: Bird[];
  loading: boolean;
  error: string | null;
}

const BirdsContext = createContext<BirdsContextValue | null>(null);

export function BirdsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [birds, setBirds] = useState<Bird[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setBirds([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeBirds(
      user.uid,
      (list) => {
        setBirds(list);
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

  const value = useMemo<BirdsContextValue>(() => {
    const birdsById = new Map<ID, Bird>();
    for (const b of birds) birdsById.set(b.id, b);
    const activeBirds = birds.filter((b) => b.status === BirdStatus.Ativo);
    return { birds, birdsById, activeBirds, loading, error };
  }, [birds, loading, error]);

  return <BirdsContext.Provider value={value}>{children}</BirdsContext.Provider>;
}

export function useBirds(): BirdsContextValue {
  const ctx = useContext(BirdsContext);
  if (!ctx) throw new Error('useBirds deve ser usado dentro de BirdsProvider');
  return ctx;
}
