import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { BreedingPair } from '../types/breedingPair';
import { ID } from '../types/common';
import { subscribeBreedingPairs } from '../services/breedingPairsService';
import { useAuth } from './AuthContext';

interface BreedingPairsContextValue {
  pairs: BreedingPair[];
  pairsById: Map<ID, BreedingPair>;
  loading: boolean;
  error: string | null;
}

const BreedingPairsContext = createContext<BreedingPairsContextValue | null>(null);

export function BreedingPairsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [pairs, setPairs] = useState<BreedingPair[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setPairs([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeBreedingPairs(
      user.uid,
      (list) => {
        setPairs(list);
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

  const value = useMemo<BreedingPairsContextValue>(() => {
    const pairsById = new Map<ID, BreedingPair>();
    for (const p of pairs) pairsById.set(p.id, p);
    return { pairs, pairsById, loading, error };
  }, [pairs, loading, error]);

  return (
    <BreedingPairsContext.Provider value={value}>{children}</BreedingPairsContext.Provider>
  );
}

export function useBreedingPairs(): BreedingPairsContextValue {
  const ctx = useContext(BreedingPairsContext);
  if (!ctx) throw new Error('useBreedingPairs deve ser usado dentro de BreedingPairsProvider');
  return ctx;
}
