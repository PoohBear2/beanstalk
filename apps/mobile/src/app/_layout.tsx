import { Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black, useFonts } from '@expo-google-fonts/nunito';
import { migrate, type Db } from '@beanstalk/db';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColors } from '@/design/theme';
import { allows, APP_ROUTES } from '@/features/access/gate';
import { syncReminders } from '@/services/notifications';
import { localStamp } from '@/state/dates';
import { AppProvider, useApp } from '@/state/store';

/**
 * The only navigator at the root, built from the gate: a route the gate does not allow is not part of
 * it, so no link, notification or back gesture can reach it. When the gate changes (the quiz is saved,
 * a purchase goes through, a subscription lapses) the routes that stop existing are dropped and the
 * router falls back to `index`, which sends the person to where the new gate starts.
 */
function GatedStack() {
  const c = useColors();
  const { gate, db, active } = useApp();
  const activeId = active?.id ?? null;
  // Reminders run only while the app proper is open to this person; the quiz saves them, this turns them on.
  useEffect(() => {
    if (gate !== 'loading') void syncReminders(db, activeId, gate === 'app', localStamp()).catch(() => undefined);
  }, [gate, db, activeId]);
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="building" options={{ gestureEnabled: false }} />
      <Stack.Protected guard={allows(gate, 'onboarding')}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={allows(gate, 'paywall')}>
        <Stack.Screen name="paywall" options={{ gestureEnabled: false, animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={gate === 'app'}>
        {APP_ROUTES.map((name) => <Stack.Screen key={name} name={name} />)}
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const c = useColors();
  const [fontsReady] = useFonts({ Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black });
  if (!fontsReady) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaProvider>
        <SQLiteProvider databaseName="beanstalk.db" onInit={async (db) => { await migrate(db as unknown as Db); }}>
          <AppProvider>
            <StatusBar style="auto" />
            <GatedStack />
          </AppProvider>
        </SQLiteProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
