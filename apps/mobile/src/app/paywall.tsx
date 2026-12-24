import { getSetting, listMeasurements } from '@beanstalk/db';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Share, View } from 'react-native';
import { BuddyView } from '@/features/buddy/BuddyView';
import { space, useColors } from '@/design/theme';
import { Big, Button, Card, Label, Row, Screen, Text, Title } from '@/design/ui';
import { useGrowth } from '@/features/growth/useGrowth';
import { measureEveryOf, nextMeasureDay, parsePlan, parseReminders, planKey } from '@/features/habits/plan';
import { goalKey, parseGoal } from '@/features/insights/insights';
import { MaskedRange } from '@/features/onboarding/Masked';
import { calculatorContrast, includedLines, subjectOf, teaser, termsLine } from '@/features/onboarding/teaser';
import { track } from '@/services/analytics';
import { buy, loadPlans, previewAllowed, restore, storeConfigured, type Plan } from '@/services/purchases';
import { ageYearsOn, localDay, niceDay } from '@/state/dates';
import { useApp, useLive } from '@/state/store';

const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
const PRIVACY_URL = 'https://poohbear2.github.io/beanstalk-website/privacy/';

/**
 * The only way into the app: there is nothing to close and nowhere to go back to. It leaves by itself
 * when the store reports the entitlement (the root layout then drops this route).
 */
export default function Paywall() {
  const app = useApp();
  const c = useColors();
  const g = useGrowth();
  const p = app.active;
  const setup = useLive(async (db) => {
    if (!p) return null;
    const [goal, plan, reminders, rows] = await Promise.all([getSetting(db, goalKey(p.id)), getSetting(db, planKey(p.id)), getSetting(db, 'reminders'), listMeasurements(db, p.id)]);
    const age = ageYearsOn(p.dob, localDay());
    const last = rows[rows.length - 1]?.takenAt.slice(0, 10);
    return { goal: parseGoal(goal), plan: parsePlan(plan, age), age, nextMeasure: last ? nextMeasureDay(last, measureEveryOf(parseReminders(reminders).measureEvery)) : null };
  }, [p?.id]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [picked, setPicked] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [storeDown, setStoreDown] = useState(false);

  const load = useCallback(() => {
    setStoreDown(false);
    void loadPlans().then((list) => { setPlans(list); setPicked(list[0]?.id); if (list.length === 0) setStoreDown(true); }).catch(() => setStoreDown(true));
  }, []);
  useEffect(() => { track('paywall_shown'); load(); }, [load]);

  if (!g || setup === undefined) return null;
  const why = calculatorContrast(subjectOf(p), (setup?.age ?? 0) < 18);
  const plan = plans.find((x) => x.id === picked);
  const subject = subjectOf(p);
  const t = teaser(subject, p?.sex, g, app.unit);

  const purchase = async () => {
    if (!plan) return;
    setBusy(true); setError(undefined);
    try {
      if (await buy(plan)) {
        await app.confirmEntitled();
      }
    } catch { track('purchase_failed', { plan: plan.title.toLowerCase() }); setError("It didn't go through. You were not charged."); }
    finally { setBusy(false); }
  };
  const restorePurchases = async () => {
    setBusy(true); setError(undefined);
    try { if (await restore()) await app.confirmEntitled(); else setError('No purchase found for this account.'); }
    catch { setError('The store could not be reached. Try again.'); }
    finally { setBusy(false); }
  };

  return (
    <Screen
      footer={
        <>
          {storeConfigured ? (
            <Button testID="buy" disabled={!plan || busy} onPress={() => void purchase()} label="Subscribe" />
          ) : previewAllowed ? (
            <Button testID="preview-unlock" label="Unlock (preview)" onPress={() => void app.refreshEntitlement(true)} />
          ) : null}
          {plan ? <Text soft testID="terms-line" style={{ fontSize: 14, lineHeight: 18, textAlign: 'center' }}>{termsLine(plan)}</Text> : null}
          <Row style={{ justifyContent: 'space-between' }}>
            <Button kind="ghost" testID="ask-parent" label="Ask a parent" onPress={() => void Share.share({ message: 'Can I get Beanstalk? It estimates adult height and tracks growth.' })} />
            <Button kind="ghost" testID="restore" label="Restore purchases" disabled={busy} onPress={() => void restorePurchases()} />
          </Row>
        </>
      }>
      <View style={{ alignItems: 'center' }}>{app.characterOn ? <BuddyView size={136} maxHeight={150} /> : null}</View>
      <Title>{t.headline}</Title>
      {t.ready ? (
        <Card tone="green">
          <Label>Adult height, 9-in-10 range</Label>
          <MaskedRange unit={app.unit} />
          {t.today ? <Text testID="teaser-today" style={{ fontWeight: '700' }}>{t.today}</Text> : null}
          {t.basis ? <Text soft testID="teaser-basis" style={{ fontSize: 15 }}>{t.basis}{t.method ? ` ${t.method}.` : ''}</Text> : null}
        </Card>
      ) : null}
      <Card tone="sun">
        <Text soft>{why.calculator}</Text>
        <Text testID="paywall-contrast" style={{ fontWeight: '700' }}>{why.beanstalk}</Text>
        {setup?.nextMeasure ? <Text soft testID="paywall-next-measure" style={{ fontSize: 15 }}>Next measure day: {niceDay(setup.nextMeasure)}.</Text> : null}
      </Card>
      <Card>{includedLines(subject, setup?.goal ?? null, app.unit, setup?.plan, setup?.age).map((line) => <Text key={line}>✓ {line}</Text>)}</Card>

      {plans.map((x) => (
        <Card key={x.id} tone={x.id === picked ? 'green' : 'plain'} style={{ borderWidth: 2, borderColor: x.id === picked ? c.primary : c.line }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Label>{x.title}</Label>
              <Big style={{ fontSize: 34, lineHeight: 40 }}>{x.price}</Big>
              <Text soft>per {x.period}</Text>
            </View>
            <Button kind="soft" testID={`plan-${x.id}`} label={x.id === picked ? 'Chosen' : 'Choose'} onPress={() => setPicked(x.id)} />
          </Row>
        </Card>
      ))}

      {storeDown ? (
        <Card tone="notice">
          <Text>The store could not be reached.</Text>
          <Button kind="soft" testID="retry-store" label="Try again" onPress={load} />
        </Card>
      ) : null}
      {error ? <Card tone="notice"><Text>{error}</Text></Card> : null}
      <Text soft style={{ fontSize: 14, lineHeight: 19 }}>Payment is charged to your store account. The subscription renews unless you cancel at least 24 hours before the period ends.</Text>
      <Row style={{ justifyContent: 'space-between' }}>
        <Button kind="ghost" testID="terms" label="Terms of Use" onPress={() => void Linking.openURL(TERMS_URL)} />
        <Button kind="ghost" testID="privacy" label="Privacy Policy" onPress={() => void Linking.openURL(PRIVACY_URL)} />
      </Row>
      <View style={{ height: space.s }} />
    </Screen>
  );
}
