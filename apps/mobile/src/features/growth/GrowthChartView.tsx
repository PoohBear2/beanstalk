import type { Sex } from '@beanstalk/engine';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { useColors } from '@/design/theme';
import { chartFor } from './chartSvg';

/** CDC percentile bands with the profile's measurements and, when given, the adult-height range at age 20. */
export function GrowthChartView({ sex, points, unit, prediction, height = 260 }: { sex: Sex; points: readonly { ageYears: number; heightCm: number }[]; unit: 'cm' | 'in'; prediction?: { lowCm: number; pointCm: number; highCm: number }; height?: number }) {
  const c = useColors();
  const [width, setWidth] = useState(0);
  const chart = width > 0 ? chartFor(sex, points, unit, width, height, prediction) : null;
  return (
    <View testID="growth-chart" style={{ height }} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))} accessibilityLabel="Growth chart with CDC percentile bands">
      {chart ? (
        <Svg width={chart.width} height={chart.height}>
          {chart.bands.map((b, i) => <Path key={`b${b.fromPercentile}`} d={b.path} fill={c.primary} fillOpacity={0.1 + 0.08 * Math.min(i, chart.bands.length - 1 - i)} />)}
          {chart.curves.map((k) => <Path key={`c${k.percentile}`} d={k.path} fill="none" stroke={c.primary} strokeOpacity={k.percentile === 50 ? 1 : 0.45} strokeWidth={k.percentile === 50 ? 2 : 1} />)}
          {chart.curves.filter((k) => [3, 50, 97].includes(k.percentile)).map((k) => <SvgText key={`l${k.percentile}`} x={k.label.x} y={k.label.y + 3} fontSize={10} fill={c.inkSoft}>{k.label.text}</SvgText>)}
          {chart.xTicks.map((t) => <SvgText key={`x${t.value}`} x={t.x} y={t.y + 16} fontSize={11} textAnchor="middle" fill={c.inkSoft}>{t.label}</SvgText>)}
          {chart.yTicks.map((t) => <SvgText key={`y${t.valueCm}`} x={t.x - 6} y={t.y + 4} fontSize={11} textAnchor="end" fill={c.inkSoft}>{t.label}</SvgText>)}
          {chart.measurementPath ? <Path d={chart.measurementPath} fill="none" stroke={c.notice} strokeWidth={2.5} /> : null}
          {chart.points.map((p, i) => <Circle key={`p${i}`} cx={p.x} cy={p.y} r={5} fill={c.notice} stroke={c.card} strokeWidth={2} />)}
          {chart.prediction ? (
            <>
              <Path d={chart.prediction.barPath} fill="none" stroke={c.sun} strokeWidth={7} strokeLinecap="round" />
              <Circle cx={chart.prediction.point.x} cy={chart.prediction.point.y} r={5} fill={c.ink} />
            </>
          ) : null}
        </Svg>
      ) : null}
    </View>
  );
}
