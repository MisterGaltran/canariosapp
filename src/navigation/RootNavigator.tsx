import React from 'react';
import { NavigationContainer, LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Linking from 'expo-linking';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from 'react-native-paper';
import { useAuth } from '../contexts/AuthContext';
import { AuthStack } from './AuthStack';
import { AppTabs } from './AppTabs';
import { BirdWizardStack } from './BirdWizardStack';
import { RootStackParamList } from './types';
import { BirdDetailScreen } from '../screens/bird/BirdDetailScreen';
import { BirdEditScreen } from '../screens/bird/BirdEditScreen';
import { PairCreateScreen } from '../screens/casais/PairCreateScreen';
import { PairDetailScreen } from '../screens/casais/PairDetailScreen';
import { ClutchCreateScreen } from '../screens/casais/ClutchCreateScreen';
import { MedicalRecordCreateScreen } from '../screens/medical/MedicalRecordCreateScreen';
import { ClutchResultScreen } from '../screens/casais/ClutchResultScreen';
import { ClutchEditScreen } from '../screens/casais/ClutchEditScreen';
import { RelatoriosScreen } from '../screens/relatorios/RelatoriosScreen';
import { QRScannerScreen } from '../screens/scanner/QRScannerScreen';
import { EstoqueScreen } from '../screens/inventory/EstoqueScreen';
import { InventoryItemFormScreen } from '../screens/inventory/InventoryItemFormScreen';
import { ExpensesScreen } from '../screens/finance/ExpensesScreen';
import { ExpenseFormScreen } from '../screens/finance/ExpenseFormScreen';
import { NotificationTapListener } from './NotificationTapListener';
import { navigationRef } from './navigationRef';

const Stack = createNativeStackNavigator<RootStackParamList>();

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [Linking.createURL('/'), 'canariosapp://'],
  config: {
    screens: {
      Tabs: {
        screens: {
          Inicio: 'inicio',
          Plantel: 'plantel',
          Casais: 'casais',
          Ajustes: 'ajustes',
        },
      },
      BirdDetail: 'bird/:birdId',
      BirdEdit: 'bird/:birdId/edit',
      PairDetail: 'pair/:pairId',
      Relatorios: 'relatorios',
      Estoque: 'estoque',
      Despesas: 'despesas',
    },
  },
};

export function RootNavigator() {
  const { user, initializing } = useAuth();
  const theme = useTheme();

  if (initializing) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer linking={linking} ref={navigationRef}>
      {user ? (
        <>
        <NotificationTapListener />
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: theme.colors.primary },
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '700' },
          }}
        >
          <Stack.Screen name="Tabs" component={AppTabs} options={{ headerShown: false }} />
          <Stack.Screen
            name="BirdWizard"
            component={BirdWizardStack}
            options={{ headerShown: false, presentation: 'modal' }}
          />
          <Stack.Screen
            name="BirdDetail"
            component={BirdDetailScreen}
            options={{ title: 'Detalhes da ave' }}
          />
          <Stack.Screen
            name="BirdEdit"
            component={BirdEditScreen}
            options={{ title: 'Editar ave' }}
          />
          <Stack.Screen
            name="PairCreate"
            component={PairCreateScreen}
            options={{ title: 'Novo casal', presentation: 'modal' }}
          />
          <Stack.Screen
            name="PairDetail"
            component={PairDetailScreen}
            options={{ title: 'Casal' }}
          />
          <Stack.Screen
            name="ClutchCreate"
            component={ClutchCreateScreen}
            options={{ title: 'Nova postura', presentation: 'modal' }}
          />
          <Stack.Screen
            name="MedicalRecordCreate"
            component={MedicalRecordCreateScreen}
            options={{ title: 'Nova ocorrência', presentation: 'modal' }}
          />
          <Stack.Screen
            name="ClutchResult"
            component={ClutchResultScreen}
            options={{ title: 'Resultado da postura', presentation: 'modal' }}
          />
          <Stack.Screen
            name="ClutchEdit"
            component={ClutchEditScreen}
            options={{ title: 'Editar postura', presentation: 'modal' }}
          />
          <Stack.Screen
            name="Relatorios"
            component={RelatoriosScreen}
            options={{ title: 'Relatórios' }}
          />
          <Stack.Screen
            name="QRScanner"
            component={QRScannerScreen}
            options={{ title: 'Escanear QR', presentation: 'modal' }}
          />
          <Stack.Screen
            name="Estoque"
            component={EstoqueScreen}
            options={{ title: 'Estoque' }}
          />
          <Stack.Screen
            name="InventoryItemCreate"
            component={InventoryItemFormScreen}
            options={{ title: 'Novo item', presentation: 'modal' }}
          />
          <Stack.Screen
            name="InventoryItemEdit"
            component={InventoryItemFormScreen}
            options={{ title: 'Editar item', presentation: 'modal' }}
          />
          <Stack.Screen
            name="Despesas"
            component={ExpensesScreen}
            options={{ title: 'Despesas' }}
          />
          <Stack.Screen
            name="ExpenseCreate"
            component={ExpenseFormScreen}
            options={{ title: 'Nova despesa', presentation: 'modal' }}
          />
          <Stack.Screen
            name="ExpenseEdit"
            component={ExpenseFormScreen}
            options={{ title: 'Editar despesa', presentation: 'modal' }}
          />
        </Stack.Navigator>
        </>
      ) : (
        <AuthStack />
      )}
    </NavigationContainer>
  );
}
