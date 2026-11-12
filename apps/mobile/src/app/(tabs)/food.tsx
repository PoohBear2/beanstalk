import { getSetting, listDayReviews, listFoodBetween, listMeasurements, setSetting } from '@beanstalk/db';
import { router } from 'expo-router';
import { View } from 'react-native';
import { AmountBar, ListRow, RoundButton } from '@/design/food-ui';
import { Button, Card, Label, Row, Screen, Text, Title } from '@/design/ui';
import { COPY, daysLoggedLine, GROUP_LABEL, GROUP_UNIT, groupLine, MEAL_LABEL, NUTRIENT_LABEL, RATING_LABEL, shortName } from '@/features/food/copy';
import { groupByMeal } from '@/features/food/days';
import { useRemoveFood } from '@/features/food/hooks';
import { MEALS } from '@/features/food/mealSlot';
import { groupLines, weekSummary, weekWindowStart } from '@/features/food/summary';
import { localDay } from '@/state/dates';
import { useApp, useLive } from '@/state/store';

export default function Food() {
  const app = useApp();
  const p = app.active;
  const today = localDay();
  const remove = useRemoveFood();
  const pausedKey = p ? `food_paused_${p.id}` : null;
  const data = useLive(async (db) => {
    if (!p || !pausedKey) return null;
    const [rows, reviews, paused, measurements] = await Promise.all([listFoodBetween(db, p.id, weekWindowStart(today), today), listDayReviews(db, p.id, weekWindowStart(today), today), getSetting(db, pausedKey), listMeasurements(db, p.id)]);
    const weightKg = [...measurements].reverse().find((m) => m.weightKg !== null)?.weightKg ?? null;
    return { rows, reviews, paused: paused === '1', weightKg };
  }, [p?.id, today]);
  if (!p || !pausedKey || !data) return <Screen><Title>{COPY.tabTitle}</Title></Screen>;

  if (!app.unlocked) {
    return (
      <Screen>
        <Title>{COPY.tabTitle}</Title>
        <Card tone="green">
          <Text>{COPY.locked}</Text>
          <Button testID="food-unlock" label={COPY.unlock} onPress={() => router.push('/paywall')} />
        </Card>
      </Screen>
    );
  }

  const setPaused = (on: boolean) => void setSetting(app.db, pausedKey, on ? '1' : '0').then(app.touch);
  if (data.paused) {
    return (
      <Screen>
        <Title>{COPY.tabTitle}</Title>
        <Card>
          <Text testID="food-paused">{COPY.paused}</Text>
          <Button testID="food-resume" kind="soft" label={COPY.resume} onPress={() => setPaused(false)} />
        </Card>
        <Text soft style={{ fontSize: 14 }}>{COPY.support}</Text>
      </Screen>
    );
  }

  const todayRows = data.rows.filter((r) => r.day === today);
  const meals = groupByMeal(todayRows);
  const groups = groupLines(todayRows, p, today);
  const week = weekSummary(data.rows, data.reviews, { sex: p.sex, dob: p.dob, weightKg: data.weightKg }, today);

  return (
    <Screen>
      <Title>{COPY.tabTitle}</Title>

      {MEALS.map((meal) => (
        <Card key={meal}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '800', fontSize: 19 }}>{MEAL_LABEL[meal]}</Text>
            <RoundButton testID={`food-add-${meal}`} glyph="+" label={`Add to ${MEAL_LABEL[meal]}`} onPress={() => router.push({ pathname: '/food/log', params: { meal } })} />
          </Row>
          {meals[meal].map((r) => (
            <ListRow key={r.id} testID={`food-item-${r.id}`} title={shortName(r.description, 48)} sub={r.portion ?? undefined} onLongPress={() => remove(r)} />
          ))}
        </Card>
      ))}
      {todayRows.length > 0 ? <Text soft style={{ fontSize: 14 }}>{COPY.holdToRemove}</Text> : null}

      <Card>
        <Label>{COPY.groupsTitle}</Label>
        {groups.map((g) => (
          <View key={g.group} style={{ gap: 4 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ fontWeight: '700' }}>{GROUP_LABEL[g.group]}</Text>
              <Text soft testID={`food-group-${g.group}`} style={{ fontSize: 15 }}>{groupLine(g.amount, g.target, GROUP_UNIT[g.group])}</Text>
            </Row>
            {g.target !== null ? <AmountBar fraction={g.fraction} /> : null}
          </View>
        ))}
      </Card>

      {week ? (
        <Card>
          <Label>{COPY.weekTitle}</Label>
          {week.lines.length === 0 ? (
            <>
              <Text testID="food-week-days" style={{ fontWeight: '700' }}>{daysLoggedLine(week.daysUsed, week.daysNeeded)}</Text>
              <AmountBar fraction={week.daysUsed / week.daysNeeded} />
              <Text soft style={{ fontSize: 15 }}>{COPY.weekNeedsDays}</Text>
            </>
          ) : (
            <>
              {week.lines.map((l) => (
                <View key={l.key}>
                  <Text testID={`food-week-${l.key}`} style={{ fontWeight: '700' }}>{NUTRIENT_LABEL[l.key]}: {RATING_LABEL[l.rating]}</Text>
                  <Text soft style={{ fontSize: 15 }}>Idea: {l.idea}.</Text>
                </View>
              ))}
              <Text soft style={{ fontSize: 14 }}>{COPY.vitaminDSun}</Text>
              <Text soft testID="food-week-disclaimer" style={{ fontSize: 14 }}>{COPY.weekDisclaimer}</Text>
            </>
          )}
        </Card>
      ) : null}

      <Button testID="food-evening-check" kind="soft" label={COPY.eveningCheck} onPress={() => router.push('/food/review')} />
      <Button testID="food-pause" kind="ghost" label={COPY.pause} onPress={() => setPaused(true)} />
      <Text soft style={{ fontSize: 14 }}>{COPY.support}</Text>
    </Screen>
  );
}
