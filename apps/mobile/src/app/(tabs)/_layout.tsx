import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useColors } from '@/design/theme';

const icon = (glyph: string) => ({ focused }: { focused: boolean }) => <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.5 }}>{glyph}</Text>;

export default function TabsLayout() {
  const c = useColors();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.primary, tabBarInactiveTintColor: c.inkSoft, tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line }, tabBarLabelStyle: { fontWeight: '700' } }}>
      <Tabs.Screen name="today" options={{ title: 'Today', tabBarIcon: icon('☀️') }} />
      <Tabs.Screen name="growth" options={{ title: 'Growth', tabBarIcon: icon('🌱') }} />
      <Tabs.Screen name="food" options={{ title: 'Food', tabBarIcon: icon('🍎') }} />
      <Tabs.Screen name="me" options={{ title: 'Me', tabBarIcon: icon('🙂') }} />
    </Tabs>
  );
}
