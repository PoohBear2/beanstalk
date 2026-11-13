import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Share, View } from 'react-native';
import { Character } from '@/design/Character';
import { space, useColors } from '@/design/theme';
import { Big, Button, Card, Label, Row, Screen, Text, Title } from '@/design/ui';
import { MaskedRange } from '@/features/onboarding/Masked';
import { scheduleTrialReminder } from '@/services/notifications';
import { buy, loadPlans, previewAllowed, restore, storeConfigured, type Plan } from '@/services/purchases';
import { useApp } from '@/state/store';

const INCLUDED = ['Your adult-height range', 'Updates as you measure', 'Food, sleep and activity check-ins', 'Growth PDF for the doctor'];

export default function Paywall() {
  const app = useApp();
  const c = useColors();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [picked, setPicked] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => { void loadPlans().then((p) => { setPlans(p); setPicked(p[0]?.id); }).catch(() => setError('The store could not be reached. Try again.')); }, []);
  const plan = plans.find((p) => p.id === picked);
  const done = () => router.replace('/result');
  const leave = () => router.replace('/(tabs)/growth');

  const purchase = async () => {
    if (!plan) return;
    setBusy(true); setError(undefined);
    try { if (await buy(plan)) { if (plan.trialDays > 2) void scheduleTrialReminder(plan.trialDays - 2); await app.refreshUnlock(); done(); } }
    catch { setError("It didn't go through. You were not charged."); }
    finally { setBusy(false); }
  };

  return (
    <Screen
      footer={
        <>
          {storeConfigured ? (
            <Button testID="buy" disabled={!plan || busy} onPress={() => void purchase()} label={plan && plan.trialDays > 0 ? `Start ${plan.trialDays}-day free trial` : 'Continue'} />
          ) : previewAllowed ? (
            <Button testID="preview-unlock" label="Unlock (preview)" onPress={() => void app.refreshUnlock(true).then(done)} />
          ) : null}
          <Row style={{ justifyContent: 'space-between' }}>
            <Button kind="ghost" testID="ask-parent" label="Ask a parent" onPress={() => void Share.share({ message: 'Can I get Beanstalk? It estimates adult height and tracks growth.' })} />
            <Button kind="ghost" testID="restore" label="Restore" onPress={() => void restore().then(async (ok) => { if (ok) { await app.refreshUnlock(); done(); } else setError('No purchase found for this account.'); })} />
          </Row>
        </>
      }>
      <Row style={{ justifyContent: 'flex-end' }}><Button kind="ghost" testID="close-paywall" label="Not now" onPress={leave} /></Row>
      <View style={{ alignItems: 'center' }}>{app.characterOn ? <Character size={120} stage={3} /> : null}</View>
      <Title>Your estimate is ready</Title>
      <Card tone="green"><Label>Adult height, 9-in-10 range</Label><MaskedRange unit={app.unit} /></Card>
      <Card>{INCLUDED.map((line) => <Text key={line}>✓ {line}</Text>)}</Card>

      {plans.map((p) => (
        <Card key={p.id} tone={p.id === picked ? 'green' : 'plain'} style={{ borderWidth: 2, borderColor: p.id === picked ? c.primary : c.line }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Label>{p.title}</Label>
              <Big style={{ fontSize: 34, lineHeight: 40 }}>{p.price}</Big>
              <Text soft>{p.trialDays > 0 ? `after a ${p.trialDays}-day free trial` : `billed ${p.title.toLowerCase()}`}</Text>
            </View>
            <Button kind="soft" testID={`plan-${p.id}`} label={p.id === picked ? 'Chosen' : 'Choose'} onPress={() => setPicked(p.id)} />
          </Row>
        </Card>
      ))}

      {plan && plan.trialDays > 0 ? (
        <Card>
          <Label>How the trial works</Label>
          <Text>Today: everything unlocked, nothing charged.</Text>
          <Text>Day {plan.trialDays - 2}: we remind you.</Text>
          <Text>Day {plan.trialDays}: {plan.price} is charged unless you cancel in your store account.</Text>
        </Card>
      ) : null}
      {!storeConfigured ? <Card tone="sun"><Text>Store keys are not set, so prices cannot be shown in this build.</Text></Card> : null}
      {error ? <Card tone="notice"><Text>{error}</Text></Card> : null}
      <View style={{ height: space.s }} />
    </Screen>
  );
}
