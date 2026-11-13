import { deleteProfile, updateProfile, type Puberty } from '@beanstalk/db';
import { router } from 'expo-router';
import { Alert, View } from 'react-native';
import { BuddyView } from '@/features/buddy/BuddyView';
import { useBuddy } from '@/features/buddy/useBuddy';
import { Button, Card, Choice, Label, Row, Screen, Segmented, Text, Title } from '@/design/ui';
import { restore } from '@/services/purchases';
import { useApp } from '@/state/store';

export default function Me() {
  const app = useApp();
  const buddy = useBuddy();
  const p = app.active;

  const remove = () => {
    if (!p) return;
    Alert.alert(`Delete ${p.name}?`, 'All its data leaves this phone for good.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void deleteProfile(app.db, p.id).then(async () => { await app.refresh(); if (app.profiles.length <= 1) router.replace('/onboarding'); }) },
    ]);
  };

  return (
    <Screen>
      <Title>Me</Title>

      <Card>
        <Label>Profile</Label>
        {app.profiles.length > 1 ? (
          <Segmented options={app.profiles.map((x) => ({ value: String(x.id), label: x.name }))} value={String(p?.id ?? '')} onChange={(id) => void app.setActive(Number(id))} />
        ) : <Text style={{ fontWeight: '800' }}>{p?.name}</Text>}
        <Button kind="soft" testID="add-profile" label="Add a child" onPress={() => router.push('/onboarding')} />
      </Card>

      {p && app.characterOn ? (
        <Card>
          <Label>{app.profiles.length > 1 ? `${p.name}'s beanstalk` : 'Your beanstalk'}</Label>
          <Row>
            <BuddyView size={84} maxHeight={96} />
            <View style={{ flex: 1 }}>
              <Text testID="me-buddy-name" style={{ fontWeight: '800' }}>{buddy.look.name}</Text>
              <Text soft style={{ fontSize: 15 }}>{buddy.growth.name} · {buddy.growth.days} check-in {buddy.growth.days === 1 ? 'day' : 'days'}</Text>
            </View>
          </Row>
          <Button kind="soft" testID="open-buddy" label="Name and dress it" onPress={() => router.push('/buddy')} />
        </Card>
      ) : null}

      {p ? (
        <Card>
          <Label>Puberty</Label>
          <Choice<Puberty>
            options={[{ value: 'not_started', label: 'Not started' }, { value: 'in_progress', label: 'Started' }, { value: 'mostly_done', label: 'Mostly done' }]}
            value={p.puberty ?? undefined}
            onChange={(puberty) => void updateProfile(app.db, p.id, { puberty }).then(app.refresh)} />
        </Card>
      ) : null}

      <Card>
        <Label>Units</Label>
        <Segmented options={[{ value: 'cm', label: 'cm' }, { value: 'in', label: 'ft / in' }]} value={app.unit} onChange={(u) => void app.setUnit(u)} />
        <Label>Beanstalk character</Label>
        <Segmented options={[{ value: 'on', label: 'Show' }, { value: 'off', label: 'Hide' }]} value={app.characterOn ? 'on' : 'off'} onChange={(v) => void app.setCharacterOn(v === 'on')} />
      </Card>

      <Card>
        <Button kind="soft" testID="open-method" label="How it works" onPress={() => router.push('/method')} />
        <Button kind="soft" testID="open-reminders" label="Reminders" onPress={() => router.push('/reminders')} />
        {!app.unlocked ? <Button testID="open-paywall" label="Unlock everything" onPress={() => router.push('/paywall')} /> : null}
        <Button kind="ghost" testID="restore-purchases" label="Restore purchases" onPress={() => void restore().then(() => app.refreshUnlock())} />
      </Card>

      <Card>
        <Label>Your data</Label>
        <Text soft>Stays on this phone. No account.</Text>
        <Row><View style={{ flex: 1 }}><Button kind="ghost" testID="delete-profile" label="Delete this profile" onPress={remove} /></View></Row>
      </Card>
    </Screen>
  );
}
