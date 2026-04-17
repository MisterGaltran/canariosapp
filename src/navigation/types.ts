import { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
};

export type WizardStackParamList = {
  WizardStep1: undefined;
  WizardStep2: undefined;
  WizardStep3: undefined;
};

export interface WizardRouteParams {
  linkedPairId?: string;
  linkedClutchId?: string;
  birthDate?: string;
  year?: number;
  fatherId?: string | null;
  motherId?: string | null;
}

export type AppTabsParamList = {
  Inicio: undefined;
  Plantel: undefined;
  Casais: undefined;
  Ajustes: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<AppTabsParamList>;
  BirdWizard: (NavigatorScreenParams<WizardStackParamList> & WizardRouteParams) | undefined;
  BirdDetail: { birdId: string };
  BirdEdit: { birdId: string };
  PairCreate: undefined;
  PairDetail: { pairId: string };
  ClutchCreate: { pairId: string };
  ClutchResult: { pairId: string; clutchId: string };
  ClutchEdit: { pairId: string; clutchId: string };
  MedicalRecordCreate: { birdId: string };
  Relatorios: undefined;
  QRScanner: undefined;
  Estoque: undefined;
  InventoryItemCreate: undefined;
  InventoryItemEdit: { itemId: string };
  Despesas: undefined;
  ExpenseCreate: undefined;
  ExpenseEdit: { expenseId: string };
};
