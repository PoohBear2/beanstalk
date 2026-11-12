import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { extractTextFromImage, isSupported } from 'expo-text-extractor';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { LineField, Stepper } from '@/design/food-ui';
import { radius } from '@/design/theme';
import { Button, Card, Label, Row, Screen, Text, Title } from '@/design/ui';
import { COPY } from '@/features/food/copy';
import { useLogFood } from '@/features/food/hooks';
import { EMPTY_LABEL_FORM, foodFromLabelForm, formFromFacts, type LabelForm, type LabelFormField } from '@/features/food/labelForm';
import { parseNutritionLabel, type LabelFacts } from '@/features/food/labelParser';
import { buildEntry } from '@/features/food/logEntry';
import { pickMeal } from '@/features/food/mealSlot';
import { amountText, formatGrams, formatQuantity, stepQuantity } from '@/features/food/portions';

type Phase = 'camera' | 'reading' | 'form';
const FIELDS: readonly { field: Exclude<LabelFormField, 'name'>; label: string; suffix: string }[] = [
  { field: 'serving', label: 'Serving size', suffix: 'g' },
  { field: 'protein', label: 'Protein', suffix: 'g' },
  { field: 'calcium', label: 'Calcium', suffix: 'mg' },
  { field: 'iron', label: 'Iron', suffix: 'mg' },
  { field: 'vitd', label: 'Vitamin D', suffix: 'mcg' },
];

export default function LabelScan() {
  const params = useLocalSearchParams<{ meal?: string }>();
  const [meal] = useState(() => pickMeal(params.meal, new Date()));
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [phase, setPhase] = useState<Phase>(isSupported ? 'camera' : 'form');
  const [facts, setFacts] = useState<LabelFacts | null>(null);
  const [form, setForm] = useState<LabelForm>(EMPTY_LABEL_FORM);
  const [servings, setServings] = useState(1);
  const log = useLogFood();

  const take = async () => {
    setPhase('reading');
    let read: LabelFacts | null = null;
    try {
      const photo = await camera.current?.takePictureAsync({ quality: 0.9 });
      if (photo) read = parseNutritionLabel(await extractTextFromImage(photo.uri));
    } catch {
      read = null; // the form opens empty and says so
    }
    const usable = read !== null && Object.keys(read.values).length > 0 ? read : null;
    setFacts(usable);
    setForm((f) => (usable ? formFromFacts(usable, f.name) : f));
    setPhase('form');
  };

  const ready = foodFromLabelForm(form, facts);
  const save = async () => {
    if (!ready) return;
    const portion = { description: `1 serving (${formatGrams(ready.servingGrams)})`, grams: ready.servingGrams };
    await log(buildEntry({ food: ready.food, portion, quantity: servings, amount: amountText(servings, portion, null), meal, source: 'label', ref: null, now: new Date() }), 'label');
    router.back();
  };

  return (
    <Screen footer={<>
      {phase === 'camera' && permission?.granted ? <Button testID="label-take-photo" label={COPY.takePhoto} onPress={() => void take()} /> : null}
      {phase === 'form' ? <Button testID="label-save" label={COPY.save} disabled={!ready} onPress={() => void save()} /> : null}
      <Button testID="label-cancel" kind="ghost" label={COPY.cancel} onPress={() => router.back()} />
    </>}>
      <Title>{COPY.labelTitle}</Title>

      {phase === 'camera' && permission?.granted ? (
        <>
          <View style={{ height: 380, borderRadius: radius.m, overflow: 'hidden' }}>
            <CameraView ref={camera} testID="label-camera" style={{ flex: 1 }} facing="back" />
          </View>
          <Text soft>{COPY.labelHint}</Text>
        </>
      ) : null}
      {phase === 'camera' && permission && !permission.granted ? (
        <Card>
          <Text>{COPY.cameraNeeded}</Text>
          {permission.canAskAgain ? <Button testID="label-allow-camera" kind="soft" label={COPY.allowCamera} onPress={() => void requestPermission()} /> : null}
        </Card>
      ) : null}
      {phase === 'camera' ? <Button testID="label-type-instead" kind="ghost" label={COPY.typeInstead} onPress={() => setPhase('form')} /> : null}

      {phase === 'reading' ? <Text testID="label-reading">{COPY.reading}</Text> : null}

      {phase === 'form' ? (
        <>
          <Text soft testID="label-status">{facts ? COPY.labelCheck : COPY.labelNothing}</Text>
          {facts && facts.fromPercent.length > 0 ? <Text soft style={{ fontSize: 15 }}>{COPY.labelFromPercent}</Text> : null}
          <LineField testID="label-name" value={form.name} onChange={(name) => setForm({ ...form, name })} placeholder={COPY.foodName} />
          <Label>{COPY.perServing}</Label>
          {FIELDS.map((f) => <LineField key={f.field} testID={`label-${f.field}`} numeric label={f.label} suffix={f.suffix} value={form[f.field]} onChange={(v) => setForm({ ...form, [f.field]: v })} />)}
          <Row style={{ justifyContent: 'space-between' }}>
            <Label>{COPY.servings}</Label>
            <Stepper testID="label-servings" value={formatQuantity(servings)} onMinus={() => setServings(stepQuantity(servings, -1))} onPlus={() => setServings(stepQuantity(servings, 1))} />
          </Row>
          {isSupported ? <Button testID="label-retake" kind="ghost" label={COPY.retake} onPress={() => setPhase('camera')} /> : null}
        </>
      ) : null}
    </Screen>
  );
}
