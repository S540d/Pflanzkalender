import React, { useEffect } from 'react';
import { initCrashReporting } from '../src/services/SentryService';
import type { ColorValue } from 'react-native';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { Fraunces_700Bold } from '@expo-google-fonts/fraunces/700Bold';
import { useFonts } from 'expo-font';
import { Text } from 'react-native';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { PlantLoadErrorGate } from '../src/components/PlantLoadErrorGate';
import { LanguageProvider, useLanguage } from '../src/contexts/LanguageContext';
import { PlantProvider } from '../src/contexts/PlantContext';
import { GardenOffsetProvider } from '../src/contexts/GardenOffsetContext';
import { DialogProvider } from '../src/contexts/DialogContext';
import { useTheme } from '../src/hooks/useTheme';
import { Icon, type IconName } from '../src/components/ui';
import { shadow } from '../src/constants/designTokens';

// Route bleibt erreichbar, nur der Tab-Button fehlt. Nicht `href: null` verwenden:
// Seit expo-router 58 macht das den Tab `hidden`, und Navigation/Deep-Links darauf
// landen auf der Startseite.
const HIDDEN_TAB = {
  tabBarItemStyle: { display: 'none' },
  tabBarButton: () => null,
} as const;

function TabBarIcon({
  name,
  color,
  focused,
}: {
  name: IconName;
  color: ColorValue;
  focused: boolean;
}) {
  return <Icon name={name} size={focused ? 26 : 23} color={color} />;
}

function TabBarLabel({ label, color }: { label: string; color: ColorValue }) {
  return (
    <Text
      style={{ fontSize: 11, fontWeight: '600', color }}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.75}
    >
      {label}
    </Text>
  );
}

function TabsNavigator() {
  const { language } = useLanguage();
  const { theme, isDark } = useTheme();
  const isDe = language === 'de';
  const insets = useSafeAreaInsets();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: theme.primary,
          tabBarInactiveTintColor: theme.textSecondary,
          tabBarStyle: {
            backgroundColor: theme.surfaceElevated,
            borderTopColor: theme.border,
            // Keine feste Höhe: Labels wurden im Web (Safari) abgeschnitten.
            height: 66 + insets.bottom,
            paddingTop: 6,
            paddingBottom: Math.max(insets.bottom, 8),
            ...shadow(2),
          },
          tabBarLabel: ({ color, children }) => <TabBarLabel label={children} color={color} />,
          tabBarItemStyle: {
            paddingTop: 2,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: isDe ? 'Jetzt' : 'Now',
            tabBarIcon: ({ color, focused }) => (
              <TabBarIcon name="sun" color={color} focused={focused} />
            ),
          }}
        />
        <Tabs.Screen
          name="calendar"
          options={{
            title: isDe ? 'Kalender' : 'Calendar',
            tabBarIcon: ({ color, focused }) => (
              <TabBarIcon name="calendar" color={color} focused={focused} />
            ),
          }}
        />
        {/* Mehrspalten-Agenda und Journal: erreichbar über „Jetzt im Garten", kein eigener Tab. */}
        <Tabs.Screen
          name="agenda"
          options={{
            title: 'Agenda',
            ...HIDDEN_TAB,
          }}
        />
        <Tabs.Screen
          name="plants"
          options={{
            title: isDe ? 'Pflanzen' : 'Plants',
            tabBarIcon: ({ color, focused }) => (
              <TabBarIcon name="plant" color={color} focused={focused} />
            ),
          }}
        />
        <Tabs.Screen
          name="climate"
          options={{
            title: isDe ? 'Klima' : 'Climate',
            tabBarIcon: ({ color, focused }) => (
              <TabBarIcon name="climate" color={color} focused={focused} />
            ),
          }}
        />
        <Tabs.Screen
          name="templates"
          options={{
            title: isDe ? 'Vorlagen' : 'Templates',
            tabBarIcon: ({ color, focused }) => (
              <TabBarIcon name="templates" color={color} focused={focused} />
            ),
          }}
        />
        {/* Einstellungen öffnen über das ⋮ im ScreenHeader; Route bleibt für Deep-Links erhalten. */}
        <Tabs.Screen
          name="settings"
          options={{
            title: isDe ? 'Einstellungen' : 'Settings',
            ...HIDDEN_TAB,
          }}
        />
      </Tabs>
    </>
  );
}

export default function RootLayout() {
  // Display-Schrift (Fraunces) lokal gebündelt; bei Ladefehler greift die Systemschrift.
  const [fontsLoaded, fontError] = useFonts({ Fraunces_600SemiBold, Fraunces_700Bold });
  // Absturzberichte: No-op ohne Build-DSN und ohne Zustimmung des Nutzers (#334).
  useEffect(() => {
    void initCrashReporting();
  }, []);
  if (!fontsLoaded && !fontError) return null;

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <LanguageProvider>
          <PlantProvider>
            <GardenOffsetProvider>
              <DialogProvider>
                <PlantLoadErrorGate>
                  <TabsNavigator />
                </PlantLoadErrorGate>
              </DialogProvider>
            </GardenOffsetProvider>
          </PlantProvider>
        </LanguageProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
