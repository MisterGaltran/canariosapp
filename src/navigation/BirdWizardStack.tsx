import React, { useMemo } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from 'react-native-paper';
import { WizardStackParamList, RootStackParamList } from './types';
import { WizardProvider, WizardPrefill } from '../screens/wizard/WizardContext';
import { WizardStep1 } from '../screens/wizard/WizardStep1';
import { WizardStep2 } from '../screens/wizard/WizardStep2';
import { WizardStep3 } from '../screens/wizard/WizardStep3';

const Stack = createNativeStackNavigator<WizardStackParamList>();

type WizardRoute = RouteProp<RootStackParamList, 'BirdWizard'>;

export function BirdWizardStack() {
  const theme = useTheme();
  const route = useRoute<WizardRoute>();
  const params = route.params;

  const prefill = useMemo<WizardPrefill | undefined>(() => {
    if (!params) return undefined;
    const { linkedPairId, linkedClutchId, birthDate, year, fatherId, motherId } = params;
    const hasAny =
      linkedPairId ||
      linkedClutchId ||
      birthDate ||
      year !== undefined ||
      fatherId !== undefined ||
      motherId !== undefined;
    if (!hasAny) return undefined;
    return {
      state: {
        ...(birthDate ? { birthDate } : {}),
        ...(year !== undefined ? { year } : {}),
        ...(fatherId !== undefined ? { fatherId } : {}),
        ...(motherId !== undefined ? { motherId } : {}),
      },
      linkedClutch:
        linkedPairId && linkedClutchId
          ? { pairId: linkedPairId, clutchId: linkedClutchId }
          : undefined,
    };
  }, [params]);

  return (
    <WizardProvider prefill={prefill}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.primary },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '700' },
        }}
      >
        <Stack.Screen
          name="WizardStep1"
          component={WizardStep1}
          options={{ title: 'Passo 1 de 3 — Anilha' }}
        />
        <Stack.Screen
          name="WizardStep2"
          component={WizardStep2}
          options={{ title: 'Passo 2 de 3 — Genealogia' }}
        />
        <Stack.Screen
          name="WizardStep3"
          component={WizardStep3}
          options={{ title: 'Passo 3 de 3 — Revisão' }}
        />
      </Stack.Navigator>
    </WizardProvider>
  );
}
