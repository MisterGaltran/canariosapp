import { useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_PREFIX = '@canariosapp:settings:';

/**
 * Hook genérico que persiste uma preferência em AsyncStorage.
 * Sobrevive a reinícios; reescreve a cada alteração.
 * O valor em memória fica em sincronia entre múltiplos consumidores via
 * observadores registrados por chave.
 */

type Listener<T> = (value: T) => void;

const listeners = new Map<string, Set<Listener<any>>>();

function notify<T>(key: string, value: T) {
  listeners.get(key)?.forEach((l) => l(value));
}

function subscribe<T>(key: string, listener: Listener<T>): () => void {
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key)!.add(listener);
  return () => listeners.get(key)?.delete(listener);
}

export function useSetting<T>(key: string, defaultValue: T) {
  const storageKey = KEY_PREFIX + key;
  const [value, setValueState] = useState<T>(defaultValue);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (!mounted) return;
        if (raw != null) {
          try {
            setValueState(JSON.parse(raw) as T);
          } catch {
            // valor corrompido — mantém default
          }
        }
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
    const unsub = subscribe<T>(key, (v) => mounted && setValueState(v));
    return () => {
      mounted = false;
      unsub();
    };
  }, [storageKey, key]);

  const setValue = useCallback(
    async (next: T | ((prev: T) => T)) => {
      setValueState((prev) => {
        const resolved =
          typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        AsyncStorage.setItem(storageKey, JSON.stringify(resolved)).catch(() => {});
        notify(key, resolved);
        return resolved;
      });
    },
    [storageKey, key],
  );

  return [value, setValue, loaded] as const;
}

// Chaves tipadas para evitar typos espalhados pelo app.
export const SETTING_KEYS = {
  defaultIncubationDays: 'defaultIncubationDays',
  defaultWeaningDays: 'defaultWeaningDays',
  scheduleAlertsByDefault: 'scheduleAlertsByDefault',
  darkMode: 'darkMode',
  plantelFilters: 'plantelFilters',
} as const;
