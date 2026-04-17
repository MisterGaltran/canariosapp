import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { Note } from '../types/note';
import { ID } from '../types/common';
import { subscribeNotes } from '../services/notesService';
import { useAuth } from './AuthContext';

interface NotesContextValue {
  notes: Note[];
  notesById: Map<ID, Note>;
  loading: boolean;
  error: string | null;
}

const NotesContext = createContext<NotesContextValue | null>(null);

export function NotesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setNotes([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeNotes(
      user.uid,
      (list) => {
        setNotes(list);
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

  const value = useMemo<NotesContextValue>(() => {
    const notesById = new Map<ID, Note>();
    for (const n of notes) notesById.set(n.id, n);
    return { notes, notesById, loading, error };
  }, [notes, loading, error]);

  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>;
}

export function useNotes(): NotesContextValue {
  const ctx = useContext(NotesContext);
  if (!ctx) throw new Error('useNotes deve ser usado dentro de NotesProvider');
  return ctx;
}
