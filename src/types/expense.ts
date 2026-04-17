import { ID, ISODateString, FirestoreTimestamp } from './common';

export enum ExpenseCategory {
  Racao = 'RACAO',
  Semente = 'SEMENTE',
  Vitamina = 'VITAMINA',
  Medicacao = 'MEDICACAO',
  Higiene = 'HIGIENE',
  Equipamento = 'EQUIPAMENTO',
  Clube = 'CLUBE',
  Veterinario = 'VETERINARIO',
  Transporte = 'TRANSPORTE',
  Outro = 'OUTRO',
}

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  [ExpenseCategory.Racao]: 'Ração',
  [ExpenseCategory.Semente]: 'Semente',
  [ExpenseCategory.Vitamina]: 'Vitamina',
  [ExpenseCategory.Medicacao]: 'Medicação',
  [ExpenseCategory.Higiene]: 'Higiene',
  [ExpenseCategory.Equipamento]: 'Equipamento',
  [ExpenseCategory.Clube]: 'Taxa de clube',
  [ExpenseCategory.Veterinario]: 'Veterinário',
  [ExpenseCategory.Transporte]: 'Transporte',
  [ExpenseCategory.Outro]: 'Outro',
};

export const EXPENSE_CATEGORY_ICONS: Record<ExpenseCategory, string> = {
  [ExpenseCategory.Racao]: 'food-variant',
  [ExpenseCategory.Semente]: 'grain',
  [ExpenseCategory.Vitamina]: 'pill',
  [ExpenseCategory.Medicacao]: 'medical-bag',
  [ExpenseCategory.Higiene]: 'spray-bottle',
  [ExpenseCategory.Equipamento]: 'toolbox',
  [ExpenseCategory.Clube]: 'account-group',
  [ExpenseCategory.Veterinario]: 'stethoscope',
  [ExpenseCategory.Transporte]: 'truck',
  [ExpenseCategory.Outro]: 'cash',
};

export interface Expense {
  id: ID;
  ownerUid: ID;
  category: ExpenseCategory;
  description: string;
  amount: number;          // BRL
  date: ISODateString;
  supplier?: string;
  linkedInventoryItemId?: ID;  // opcional: se a despesa gerou entrada no estoque
  notes?: string;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export type NewExpenseInput = Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>;
