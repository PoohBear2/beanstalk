import { ASSUMED, PUBLISHED } from '@beanstalk/engine';
import { router } from 'expo-router';
import { Button, Card, Label, Screen, Text, Title } from '@/design/ui';

/** What the app does with the numbers, and how far to trust it. Required reading for store review (Apple 1.4.1). */
export default function Method() {
  return (
    <Screen footer={<Button testID="method-close" kind="ghost" label="Close" onPress={() => router.back()} />}>
      <Title>How it works</Title>
      <Card>
        <Label>Ages 4 to 17</Label>
        <Text>Khamis-Roche: age, sex, height, weight, parents' heights. Pediatrics 1994;94:504–7.</Text>
        <Text soft>9 in 10 end within {PUBLISHED.krHalfWidth90Cm.male} cm (boys) or {PUBLISHED.krHalfWidth90Cm.female} cm (girls) of it.</Text>
      </Card>
      <Card>
        <Label>Without parents or weight</Label>
        <Text>We follow today's spot on the CDC chart to age 20. Wider range.</Text>
      </Card>
      <Card>
        <Label>Puberty and periods</Label>
        <Text>Puberty widens the range, never the estimate.</Text>
        <Text>Girls grow about {PUBLISHED.postMenarche.typical.mean} cm after a first period (Gaete 2025), so the top comes down.</Text>
      </Card>
      <Card>
        <Label>Limits</Label>
        <Text>Built on white US children. Not checked in other groups.</Text>
        <Text>A doctor's bone-age X-ray is more accurate.</Text>
        <Text>The puberty (×{ASSUMED.pubertyWidening}) and from-memory (×{ASSUMED.reportedParentWidening}) widenings are our own settings.</Text>
      </Card>
      <Card>
        <Label>What habits do</Label>
        <Text>Sleep, food and activity support health. Nothing adds height beyond your genes.</Text>
      </Card>
      <Card tone="sun"><Text>Not medical advice. Worried about growth? See a doctor.</Text></Card>
    </Screen>
  );
}
