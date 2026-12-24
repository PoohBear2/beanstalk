import Svg, { Ellipse, G, Path } from 'react-native-svg';
import { buddyArt, type BeanId, type LeafId, type Mood, type Shape, type WearId } from '@/features/buddy/art';

function draw(s: Shape, key: number) {
  if (s.t === 'g') return <G key={key} transform={s.tf}>{s.kids.map(draw)}</G>;
  if (s.t === 'ellipse') return <Ellipse key={key} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={s.fill} opacity={s.opacity} transform={s.tf} />;
  return <Path key={key} d={s.d} fill={s.fill ?? 'none'} stroke={s.stroke} strokeWidth={s.sw} strokeLinecap="round" strokeLinejoin="round" opacity={s.opacity} transform={s.tf} />;
}

/**
 * The bean and its stalk. `stage` 0-6 grows the stalk from a seed to a full beanstalk; `mood` changes the mouth.
 * Its colours are its own (it looks the same in light and dark). Up to stage 4 it fills a `size` square; the two
 * tallest stages are taller than wide, and `maxHeight` scales them down to fit a slot.
 */
export function Character({ size = 140, maxHeight, stage = 1, mood = 'happy', bean = 'butter', leaf = 'green', wear = 'none', label = 'Bean sprout' }: {
  size?: number; maxHeight?: number; stage?: number; mood?: Mood; bean?: BeanId; leaf?: LeafId; wear?: WearId; label?: string;
}) {
  const art = buddyArt(stage, { bean, leaf, wear }, mood);
  const ratio = art.height / art.width;
  const width = maxHeight !== undefined && size * ratio > maxHeight ? maxHeight / ratio : size;
  return (
    <Svg width={width} height={width * ratio} viewBox={`${art.minX} ${art.minY} ${art.width} ${art.height}`} accessibilityLabel={label || undefined}>
      {art.shapes.map(draw)}
    </Svg>
  );
}
