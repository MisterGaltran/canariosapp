import 'react-native-gesture-handler';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { canariosLightTheme, canariosDarkTheme } from './src/theme/paperTheme';
import { useSetting, SETTING_KEYS } from './src/hooks/useSettings';
import { AuthProvider } from './src/contexts/AuthContext';
import { BirdsProvider } from './src/contexts/BirdsContext';
import { BreedingPairsProvider } from './src/contexts/BreedingPairsContext';
import { InventoryProvider } from './src/contexts/InventoryContext';
import { ExpensesProvider } from './src/contexts/ExpensesContext';
import { RootNavigator } from './src/navigation/RootNavigator';

function ThemedApp() {
  const [dark] = useSetting<boolean>(SETTING_KEYS.darkMode, false);
  const theme = dark ? canariosDarkTheme : canariosLightTheme;
  return (
    <PaperProvider theme={theme}>
      <AuthProvider>
        <BirdsProvider>
          <BreedingPairsProvider>
            <InventoryProvider>
              <ExpensesProvider>
                <StatusBar style={dark ? 'light' : 'dark'} />
                <RootNavigator />
              </ExpensesProvider>
            </InventoryProvider>
          </BreedingPairsProvider>
        </BirdsProvider>
      </AuthProvider>
    </PaperProvider>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemedApp />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
