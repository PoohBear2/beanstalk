import { Tabs } from 'expo-router';
import { FoodIcon, GrowthIcon, InsightsIcon, MeIcon, TodayIcon } from '@/design/TabIcons';
import { fontFor, useColors } from '@/design/theme';

export default function TabsLayout() {
  const c = useColors();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.primary, tabBarInactiveTintColor: c.inkSoft, tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line }, tabBarLabelStyle: { fontFamily: fontFor(700), fontSize: 12 } }}>
      <Tabs.Screen name="today" options={{ title: 'Today', tabBarIcon: ({ color, focused }) => <TodayIcon color={String(color)} focused={focused} /> }} />
      <Tabs.Screen name="growth" options={{ title: 'Growth', tabBarIcon: ({ color, focused }) => <GrowthIcon color={String(color)} focused={focused} /> }} />
      <Tabs.Screen name="food" options={{ title: 'Food', tabBarIcon: ({ color, focused }) => <FoodIcon color={String(color)} focused={focused} /> }} />
      <Tabs.Screen name="insights" options={{ title: 'Insights', tabBarIcon: ({ color, focused }) => <InsightsIcon color={String(color)} focused={focused} /> }} />
      <Tabs.Screen name="me" options={{ title: 'Me', tabBarIcon: ({ color, focused }) => <MeIcon color={String(color)} focused={focused} /> }} />
    </Tabs>
  );
}
