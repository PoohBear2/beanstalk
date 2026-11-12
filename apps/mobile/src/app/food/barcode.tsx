import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { radius } from '@/design/theme';
import { Button, Card, Screen, Text, Title } from '@/design/ui';
import { AmountPicker } from '@/features/food/AmountPicker';
import { COPY } from '@/features/food/copy';
import { useLogFood } from '@/features/food/hooks';
import { buildEntry } from '@/features/food/logEntry';
import { pickMeal } from '@/features/food/mealSlot';
import { normaliseBarcode } from '@/features/food/off';
import { formatGrams, resolveAmount, type AmountValue } from '@/features/food/portions';
import { lookupBarcode, type BarcodeLookup } from '@/services/openFoodFacts';
import { useApp } from '@/state/store';

type Phase = { step: 'scan' } | { step: 'looking' } | { step: 'done'; code: string; result: BarcodeLookup };

export default function Barcode() {
  const app = useApp();
  const params = useLocalSearchParams<{ meal?: string }>();
  const [meal] = useState(() => pickMeal(params.meal, new Date()));
  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>({ step: 'scan' });
  const [value, setValue] = useState<AmountValue>({ index: 0, quantity: 1, gramsText: '' });
  const busy = useRef(false);
  const log = useLogFood();

  // The camera reports the same code many times a second: only the first one is looked up.
  const onScan = (data: string) => {
    const code = normaliseBarcode(data);
    if (code === null || busy.current) return;
    busy.current = true;
    setPhase({ step: 'looking' });
    void lookupBarcode(app.db, code).then((result) => {
      setValue({ index: 0, quantity: 1, gramsText: '' });
      setPhase({ step: 'done', code, result });
    });
  };
  const scanAgain = () => { busy.current = false; setPhase({ step: 'scan' }); };

  const found = phase.step === 'done' && phase.result.kind === 'found' ? phase.result.product : null;
  const portions = found?.servingGrams ? [{ description: `1 serving (${formatGrams(found.servingGrams)})`, grams: found.servingGrams, isDefault: true }] : [];
  const amount = found ? resolveAmount(portions, value) : null;
  const save = async () => {
    if (phase.step !== 'done' || !found || !amount) return;
    await log(buildEntry({ food: { description: found.name, per100g: found.per100g, foodGroup: null, groupEqPer100g: null }, ...amount, meal, source: 'barcode', ref: phase.code, now: new Date() }), 'barcode');
    router.back();
  };

  return (
    <Screen footer={<>
      {found ? <Button testID="barcode-save" label={COPY.save} disabled={!amount} onPress={() => void save()} /> : null}
      <Button testID="barcode-cancel" kind="ghost" label={COPY.cancel} onPress={() => router.back()} />
    </>}>
      <Title>{COPY.barcodeTitle}</Title>

      {phase.step === 'scan' && permission?.granted ? (
        <>
          <View style={{ height: 300, borderRadius: radius.m, overflow: 'hidden' }}>
            <CameraView testID="barcode-camera" style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['ean13', 'upc_a', 'ean8'] }} onBarcodeScanned={(e) => onScan(e.data)} />
          </View>
          <Text soft>{COPY.barcodeHint}</Text>
        </>
      ) : null}
      {phase.step === 'scan' && permission && !permission.granted ? (
        <Card>
          <Text>{COPY.cameraNeeded}</Text>
          {permission.canAskAgain ? <Button testID="barcode-allow-camera" kind="soft" label={COPY.allowCamera} onPress={() => void requestPermission()} /> : null}
        </Card>
      ) : null}

      {phase.step === 'looking' ? <Text testID="barcode-looking">{COPY.looking}</Text> : null}

      {found ? (
        <>
          <Card>
            <Text testID="barcode-name" style={{ fontWeight: '800', fontSize: 20, lineHeight: 26 }}>{found.name}</Text>
            {found.brand && found.brand !== found.name ? <Text soft>{found.brand}</Text> : null}
            {found.incomplete ? <Text soft testID="barcode-incomplete" style={{ fontSize: 15 }}>{COPY.incomplete}</Text> : null}
          </Card>
          <AmountPicker testID="barcode" portions={portions} value={value} onChange={setValue} quantityLabel={COPY.servings} />
        </>
      ) : null}

      {phase.step === 'done' && phase.result.kind !== 'found' ? (
        <Card>
          <Text testID={`barcode-${phase.result.kind}`}>{phase.result.kind === 'not_found' ? COPY.notFound : phase.result.kind === 'offline' ? COPY.offline : COPY.lookupFailed}</Text>
          {phase.result.kind === 'not_found' ? <Button testID="barcode-use-label" kind="soft" label={COPY.useLabel} onPress={() => router.replace({ pathname: '/food/label', params: { meal } })} /> : null}
        </Card>
      ) : null}
      {phase.step === 'done' ? <Button testID="barcode-scan-again" kind="ghost" label={COPY.scanAgain} onPress={scanAgain} /> : null}

      <Text soft testID="barcode-attribution" style={{ fontSize: 14 }}>{COPY.attribution}</Text>
    </Screen>
  );
}
