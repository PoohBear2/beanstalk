import type { Routine, SleepClass, SleepRange } from '@beanstalk/habits';
import { View } from 'react-native';
import { RoundButton } from '@/design/food-ui';
import { Button, Card, Label, Row, Segmented, Text } from '@/design/ui';
import { shiftClock } from '@/features/habits/plan';

/**
 * The Today tab's cards. The tab passes the handlers that save; the quiz's preview passes none and so
 * shows the very same cards, filled with what was just chosen, with nothing to press.
 */
export function TimeStepper({ label, value, onChange, testID }: { label: string; value: string; onChange?: (v: string) => void; testID: string }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <Text style={{ fontWeight: '700' }}>{label}</Text>
      <Row>
        {onChange ? <RoundButton testID={`${testID}-earlier`} glyph="−" label={`${label} earlier`} onPress={() => onChange(shiftClock(value, -1))} /> : null}
        <Text testID={`${testID}-value`} style={{ fontWeight: '800', fontSize: 22, minWidth: 74, textAlign: 'center' }}>{value}</Text>
        {onChange ? <RoundButton testID={`${testID}-later`} glyph="+" label={`${label} later`} onPress={() => onChange(shiftClock(value, 1))} /> : null}
      </Row>
    </Row>
  );
}

export function SleepCard({ range, hours, sleepClass, bed, wake, onBed, onWake, onSave, onOpenWeek }: {
  range: SleepRange | null; hours?: number; sleepClass?: SleepClass | null; bed: string; wake: string;
  onBed?: (v: string) => void; onWake?: (v: string) => void; onSave?: () => void; onOpenWeek?: () => void;
}) {
  return (
    <Card tone={sleepClass === 'in_range' ? 'green' : 'plain'}>
      <Label>Last night's sleep{range ? ` · goal ${range.minHours}–${range.maxHours ?? '+'} h` : ''}</Label>
      {hours !== undefined ? <Text testID="sleep-hours" style={{ fontWeight: '800', fontSize: 22 }}>{hours.toFixed(1)} hours{sleepClass === 'short' ? ' · a bit short' : sleepClass === 'long' ? ' · long' : ''}</Text> : null}
      <TimeStepper testID="bedtime" label="Bedtime" value={bed} onChange={onBed} />
      <TimeStepper testID="wake" label="Woke up" value={wake} onChange={onWake} />
      {onSave ? <Button kind="soft" testID="save-sleep" label={hours !== undefined ? 'Update sleep' : 'Log sleep'} onPress={onSave} /> : null}
      {onOpenWeek ? <Button kind="ghost" testID="open-sleep" label="Sleep this week" onPress={onOpenWeek} /> : null}
    </Card>
  );
}

export const ACTIVE_MINUTES = [0, 15, 30, 45, 60, 90];

export function ActivityCard({ goalMinutes, minutes, onPick }: { goalMinutes: number; minutes?: number; onPick?: (minutes: number) => void }) {
  return (
    <Card tone={(minutes ?? 0) >= goalMinutes ? 'green' : 'plain'}>
      <Label>Active minutes · goal {goalMinutes}</Label>
      <Segmented options={ACTIVE_MINUTES.map((m) => ({ value: String(m), label: String(m) }))} value={String(minutes ?? '')} onChange={(v) => onPick?.(Number(v))} />
      <Text soft>Anything that gets you breathing hard.</Text>
    </Card>
  );
}

export function RoutinesCard({ routines, done = [], onStart }: { routines: readonly Routine[]; done?: readonly string[]; onStart?: (id: string) => void }) {
  return (
    <Card>
      <Label>Routines</Label>
      {routines.map((r) => (
        <Row key={r.id} style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}><Text style={{ fontWeight: '700' }}>{done.includes(r.id) ? '✓ ' : ''}{r.title}</Text><Text soft style={{ fontSize: 14 }}>{r.totalMinutes} min</Text></View>
          {onStart ? <Button kind="soft" testID={`routine-${r.id}`} label={done.includes(r.id) ? 'Again' : 'Start'} onPress={() => onStart(r.id)} /> : null}
        </Row>
      ))}
    </Card>
  );
}
