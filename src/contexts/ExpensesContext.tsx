import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { Expense } from '../types/expense';
import { ID } from '../types/common';
import { subscribeExpenses } from '../services/expensesService';
import { useAuth } from './AuthContext';

interface ExpensesContextValue {
  expenses: Expense[];
  expensesById: Map<ID, Expense>;
  loading: boolean;
  error: string | null;
}

const ExpensesContext = createContext<ExpensesContextValue | null>(null);

export function ExpensesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setExpenses([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeExpenses(
      user.uid,
      (list) => {
        setExpenses(list);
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

  const value = useMemo<ExpensesContextValue>(() => {
    const expensesById = new Map<ID, Expense>();
    for (const e of expenses) expensesById.set(e.id, e);
    return { expenses, expensesById, loading, error };
  }, [expenses, loading, error]);

  return <ExpensesContext.Provider value={value}>{children}</ExpensesContext.Provider>;
}

export function useExpenses(): ExpensesContextValue {
  const ctx = useContext(ExpensesContext);
  if (!ctx) throw new Error('useExpenses deve ser usado dentro de ExpensesProvider');
  return ctx;
}
