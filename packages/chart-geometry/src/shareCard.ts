import { ASSUMED } from './assumptions';
import { round2 } from './scale';
import type { Point, Rect } from './types';

export interface TextSlot {
  /** The box the text must stay inside. */
  rect: Rect;
  /** Centre of the box: draw the text centred on it, horizontally and vertically. */
  anchor: Point;
  align: 'center';
  /** Starting font size; a renderer shrinks it if its font runs wider than the box. */
  fontSize: number;
}

export interface ShareCardLayout {
  width: number;
  height: number;
  /** Nothing is placed outside this. */
  safe: Rect;
  title: TextSlot;
  /** The big height range, e.g. 5′8″–6′0″. */
  range: TextSlot;
  percentile: TextSlot;
  method: TextSlot;
  /** Brand line. */
  footer: TextSlot;
}

export const SHARE_CARD_SIZE = { width: ASSUMED.shareCard.width, height: ASSUMED.shareCard.height } as const;

/** Where everything sits on the share card. Positions only: the app writes the words. Scales from 1080 x 1920. */
export function shareCardLayout(size: { width: number; height: number } = SHARE_CARD_SIZE): ShareCardLayout {
  const ref = ASSUMED.shareCard;
  if (!(size.width > 0) || !(size.height > 0) || !Number.isFinite(size.width) || !Number.isFinite(size.height)) {
    throw new RangeError(`Not a card size: ${size.width} x ${size.height}`);
  }
  const sx = size.width / ref.width;
  const sy = size.height / ref.height;
  const sf = Math.min(sx, sy);
  const x = round2(ref.marginX * sx);
  const width = round2((ref.width - 2 * ref.marginX) * sx);
  const slot = (s: { top: number; height: number; fontSize: number }): TextSlot => {
    const rect: Rect = { x, y: round2(s.top * sy), width, height: round2(s.height * sy) };
    return { rect, anchor: { x: round2(size.width / 2), y: round2(rect.y + rect.height / 2) }, align: 'center', fontSize: round2(s.fontSize * sf) };
  };
  return {
    width: size.width,
    height: size.height,
    safe: { x, y: round2(ref.marginY * sy), width, height: round2((ref.height - 2 * ref.marginY) * sy) },
    title: slot(ref.title),
    range: slot(ref.range),
    percentile: slot(ref.percentile),
    method: slot(ref.method),
    footer: slot(ref.footer),
  };
}
