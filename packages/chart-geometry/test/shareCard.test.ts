import { describe, expect, it } from 'vitest';
import { SHARE_CARD_SIZE, shareCardLayout, type TextSlot } from '../src/shareCard';

describe('shareCardLayout', () => {
  const card = shareCardLayout();
  const slots: [string, TextSlot][] = [
    ['title', card.title], ['range', card.range], ['percentile', card.percentile], ['method', card.method], ['footer', card.footer],
  ];

  it('is 1080 x 1920 unless told otherwise', () => {
    expect(SHARE_CARD_SIZE).toEqual({ width: 1080, height: 1920 });
    expect(card.width).toBe(1080);
    expect(card.height).toBe(1920);
  });

  it('keeps every slot inside the safe area', () => {
    const s = card.safe;
    expect(s.x).toBeGreaterThan(0);
    expect(s.x + s.width).toBeLessThan(1080);
    for (const [, slot] of slots) {
      const r = slot.rect;
      expect(r.x).toBeGreaterThanOrEqual(s.x);
      expect(r.y).toBeGreaterThanOrEqual(s.y);
      expect(r.x + r.width).toBeLessThanOrEqual(s.x + s.width);
      expect(r.y + r.height).toBeLessThanOrEqual(s.y + s.height);
    }
  });

  it('stacks title, range, percentile, method and footer top to bottom without overlap', () => {
    for (let i = 1; i < slots.length; i++) {
      const above = slots[i - 1]![1].rect, below = slots[i]![1].rect;
      expect(below.y).toBeGreaterThanOrEqual(above.y + above.height);
    }
  });

  it('anchors each text at the centre of its slot', () => {
    for (const [, slot] of slots) {
      expect(slot.align).toBe('center');
      expect(slot.anchor.x).toBe(540);
      expect(slot.anchor.y).toBe(slot.rect.y + slot.rect.height / 2);
      expect(slot.fontSize).toBeLessThanOrEqual(slot.rect.height);
      expect(slot.fontSize).toBeGreaterThan(0);
    }
  });

  it('makes the range the biggest text', () => {
    for (const [name, slot] of slots) if (name !== 'range') expect(slot.fontSize).toBeLessThan(card.range.fontSize);
  });

  it('scales with the card', () => {
    const half = shareCardLayout({ width: 540, height: 960 });
    expect(half.range.rect).toEqual({
      x: card.range.rect.x / 2, y: card.range.rect.y / 2, width: card.range.rect.width / 2, height: card.range.rect.height / 2,
    });
    expect(half.range.fontSize).toBe(card.range.fontSize / 2);
    expect(half.title.anchor).toEqual({ x: 270, y: card.title.anchor.y / 2 });
  });

  it('matches the snapshot', () => {
    expect(card).toMatchSnapshot();
  });

  it('throws on a card with no size', () => {
    expect(() => shareCardLayout({ width: 0, height: 1920 })).toThrow(RangeError);
  });
});
