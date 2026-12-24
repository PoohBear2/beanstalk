import { Redirect } from 'expo-router';
import { homeFor } from '@/features/access/gate';
import { useApp } from '@/state/store';

/** Nothing is shown until the entitlement is known; then the gate picks the first screen. */
export default function Index() {
  const { gate, justEntitled } = useApp();
  if (gate === 'loading') return null;
  return <Redirect href={homeFor(gate, justEntitled)} />;
}
