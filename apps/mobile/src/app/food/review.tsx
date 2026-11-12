import { listFoodForDay, listSleep, setDayReview } from '@beanstalk/db';
import { eveningReview } from '@beanstalk/nutrition';
import { router } from 'expo-router';
import { useState } from 'react';
import { Chip, ChipRow } from '@/design/food-ui';
import { Button, Card, Label, Row, Screen, Text, Title } from '@/design/ui';
import { COPY, FORGOTTEN_LABEL, gapQuestion } from '@/features/food/copy';
import { reviewTimes } from '@/features/food/days';
import { mealSlotAt } from '@/features/food/mealSlot';
import { FORGOTTEN_SEARCH } from '@/features/food/quickAdds';
import { localDay, localStamp } from '@/state/dates';
import { useApp, useLive } from '@/state/store';

export default function EveningCheck() {
  const app = useApp();
  const p = app.active;
  const [now] = useState(() => new Date());
  const today = localDay(now);
  const data = useLive(async (db) => {
    if (!p) return null;
    const [rows, sleep] = await Promise.all([listFoodForDay(db, p.id, today), listSleep(db, p.id, today, today)]);
    return eveningReview(reviewTimes(rows, sleep[0]?.wake, now));
  }, [p?.id, today]);
  if (!p || !data) return <Screen><Title>{COPY.reviewTitle}</Title></Screen>;

  const answer = async (usual: boolean) => {
    await setDayReview(app.db, p.id, today, usual, localStamp());
    app.touch();
    router.back();
  };

  return (
    <Screen footer={<Button testID="review-close" kind="ghost" label={COPY.cancel} onPress={() => router.back()} />}>
      <Title>{COPY.reviewTitle}</Title>

      <Card>
        {data.gaps.length === 0 ? <Text testID="review-no-gaps">{COPY.reviewNoGaps}</Text> : null}
        {data.gaps.map((g, i) => {
          const middle = Math.floor((g.fromMinute + g.toMinute) / 2);
          return (
            <Row key={`${g.fromMinute}-${g.toMinute}`} style={{ justifyContent: 'space-between' }}>
              <Text style={{ flex: 1 }}>{gapQuestion(g)}</Text>
              <Chip testID={`review-gap-${i}`} label={COPY.add} onPress={() => router.push({ pathname: '/food/log', params: { meal: mealSlotAt(Math.floor(middle / 60) % 24, middle % 60) } })} />
            </Row>
          );
        })}
      </Card>

      <Card>
        <Label>{COPY.reviewForgot}</Label>
        <ChipRow>
          {data.probes.map((f) => <Chip key={f} testID={`review-forgot-${f}`} label={FORGOTTEN_LABEL[f]} onPress={() => router.push({ pathname: '/food/log', params: { meal: 'snack', q: FORGOTTEN_SEARCH[f] } })} />)}
        </ChipRow>
      </Card>

      <Card>
        <Text style={{ fontWeight: '700' }}>{COPY.usualQuestion}</Text>
        <Button testID="review-usual-yes" kind="soft" label={COPY.usualYes} onPress={() => void answer(true)} />
        <Button testID="review-usual-no" kind="soft" label={COPY.usualNo} onPress={() => void answer(false)} />
      </Card>
    </Screen>
  );
}
