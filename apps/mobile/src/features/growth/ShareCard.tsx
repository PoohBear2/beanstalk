import { shareCardLayout } from '@beanstalk/chart-geometry';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useRef } from 'react';
import { View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { Button } from '@/design/ui';
import { track } from '@/services/analytics';

const W = 270; // drawn small on screen, exported at 1080 x 1920
const H = 480;

/** A 9:16 picture of the estimate to post or send. Carries the range and the method, nothing else personal. */
export function ShareCard({ range, percentile, method }: { range: string; percentile?: string; method: string }) {
  const ref = useRef<Svg>(null);
  const l = shareCardLayout({ width: W, height: H });
  const slot = (s: typeof l.title, text: string, fill: string, weight: 'bold' | 'normal' = 'bold') => (
    <SvgText x={s.anchor.x} y={s.anchor.y + s.fontSize * 0.35} fontSize={Math.min(s.fontSize, (s.rect.width / Math.max(1, text.length)) * 1.9)} fontWeight={weight} textAnchor="middle" fill={fill}>{text}</SvgText>
  );
  const share = () => {
    (ref.current as unknown as { toDataURL(cb: (b64: string) => void, o: { width: number; height: number }): void } | null)?.toDataURL((b64) => {
      const file = new File(Paths.cache, 'beanstalk-estimate.png');
      file.write(b64, { encoding: 'base64' });
      track('share_card_shared');
      void Sharing.shareAsync(file.uri, { mimeType: 'image/png', UTI: 'public.png' });
    }, { width: 1080, height: 1920 });
  };
  return (
    <View style={{ alignItems: 'center', gap: 12 }}>
      <Svg ref={ref} width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <Rect width={W} height={H} rx={24} fill="#FFF9F0" />
        <Rect x={16} y={16} width={W - 32} height={H - 32} rx={18} fill="#E3F5EA" />
        {slot(l.title, 'My adult height estimate', '#1F2A24')}
        {slot(l.range, range, '#2FA86B')}
        {percentile ? slot(l.percentile, `${percentile} percentile today`, '#1F2A24', 'normal') : null}
        {slot(l.method, method, '#5E6B63', 'normal')}
        {slot(l.footer, 'Beanstalk', '#1F2A24')}
      </Svg>
      <Button kind="soft" testID="share-card" label="Share" onPress={share} />
    </View>
  );
}
