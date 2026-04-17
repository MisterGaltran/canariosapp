import { ID, ISODateString, FirestoreTimestamp } from './common';

export enum InventoryCategory {
  Racao = 'RACAO',
  Semente = 'SEMENTE',
  Vitamina = 'VITAMINA',
  Medicacao = 'MEDICACAO',
  Higiene = 'HIGIENE',
  Outro = 'OUTRO',
}

export const INVENTORY_CATEGORY_LABELS: Record<InventoryCategory, string> = {
  [InventoryCategory.Racao]: 'Ração',
  [InventoryCategory.Semente]: 'Semente',
  [InventoryCategory.Vitamina]: 'Vitamina',
  [InventoryCategory.Medicacao]: 'Medicação',
  [InventoryCategory.Higiene]: 'Higiene',
  [InventoryCategory.Outro]: 'Outro',
};

export const INVENTORY_CATEGORY_ICONS: Record<InventoryCategory, string> = {
  [InventoryCategory.Racao]: 'food-variant',
  [InventoryCategory.Semente]: 'grain',
  [InventoryCategory.Vitamina]: 'pill',
  [InventoryCategory.Medicacao]: 'medical-bag',
  [InventoryCategory.Higiene]: 'spray-bottle',
  [InventoryCategory.Outro]: 'package-variant',
};

export interface InventoryItem {
  id: ID;
  ownerUid: ID;
  category: InventoryCategory;
  name: string;
  brand?: string;
  quantity: number;
  unit: string;            // 'kg', 'g', 'ml', 'un', etc.
  lowStockThreshold: number;
  expiryDate?: ISODateString;
  notes?: string;

  // IDs das notificações locais agendadas (validade próxima)
  expiryAlertIds?: {
    thirtyDays: string | null;
    sevenDays: string | null;
    onDay: string | null;
  };

  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export type NewInventoryItemInput = Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'>;
