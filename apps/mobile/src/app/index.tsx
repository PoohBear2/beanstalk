import { Redirect } from 'expo-router';
import { useApp } from '@/state/store';

export default function Index() {
  const { ready, onboarded, active } = useApp();
  if (!ready) return null;
  return <Redirect href={onboarded && active ? '/(tabs)/today' : '/onboarding'} />;
}
