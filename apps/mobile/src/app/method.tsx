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
        <Text>The Khamis-Roche method: age, sex, height, weight and both parents' heights. Khamis &amp; Roche, Pediatrics 1994;94:504–7.</Text>
        <Text soft>9 in 10 children end within about {PUBLISHED.krHalfWidth90Cm.male} cm (boys) or {PUBLISHED.krHalfWidth90Cm.female} cm (girls) of the estimate.</Text>
      </Card>
      <Card>
        <Label>Without parents' heights or weight</Label>
        <Text>We follow today's place on the CDC 2000 growth chart to age 20. The range is wider.</Text>
      </Card>
      <Card>
        <Label>Puberty and periods</Label>
        <Text>Puberty widens the range. It never moves the estimate.</Text>
        <Text>After a first period girls grow about {PUBLISHED.postMenarche.typical.mean} cm more on average (Gaete 2025), so the top of the range comes down.</Text>
      </Card>
      <Card>
        <Label>Limits</Label>
        <Text>The method was built on white children in the United States. It has not been checked against adult height in other groups.</Text>
        <Text>A bone-age X-ray read by a doctor is more accurate.</Text>
        <Text>How much the range widens in puberty (×{ASSUMED.pubertyWidening}) and for remembered parent heights (×{ASSUMED.reportedParentWidening}) are our own settings, not published figures.</Text>
      </Card>
      <Card>
        <Label>What habits do</Label>
        <Text>Sleep, food and activity support health and normal growth. Nothing here makes anyone taller than their genes allow.</Text>
      </Card>
      <Card tone="sun"><Text>This is not medical advice. If growth worries you, see a doctor.</Text></Card>
    </Screen>
  );
}
