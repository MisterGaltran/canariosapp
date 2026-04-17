import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme, Icon } from 'react-native-paper';
import { AppTabsParamList } from './types';
import { DashboardScreen } from '../screens/dashboard/DashboardScreen';
import { PlantelScreen } from '../screens/plantel/PlantelScreen';
import { CasaisScreen } from '../screens/casais/CasaisScreen';
import { AjustesScreen } from '../screens/ajustes/AjustesScreen';

const Tabs = createBottomTabNavigator<AppTabsParamList>();

export function AppTabs() {
  const theme = useTheme();
  return (
    <Tabs.Navigator
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: '#888',
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        tabBarStyle: { height: 64, paddingBottom: 8, paddingTop: 6 },
        headerStyle: { backgroundColor: theme.colors.primary },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="Inicio"
        component={DashboardScreen}
        options={{
          title: 'Início',
          tabBarIcon: ({ color, size }) => <Icon source="home" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="Plantel"
        component={PlantelScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Icon source="bird" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="Casais"
        component={CasaisScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Icon source="heart" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="Ajustes"
        component={AjustesScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Icon source="cog" color={color} size={size} />,
        }}
      />
    </Tabs.Navigator>
  );
}
