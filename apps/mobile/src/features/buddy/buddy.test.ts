import { describe, expect, it } from 'vitest';
import { BEANS, buddyArt, buddySvg, LEAVES, MAX_STAGE, WEARS, type BeanId, type LeafId, type Shape, type WearId } from './art';
import { DEFAULT_LOOK, growth, lookKey, moodFor, NAME_MAX, nextLine, parseLook, stageFor, STAGES, tidyName } from './buddy';

describe('growth stages', () => {
  it('has one stage per drawing, starting at day 0 and always later', () => {
    expect(STAGES.length).toBe(MAX_STAGE + 1);
    expect(STAGES[0].days).toBe(0);
    for (let i = 1; i < STAGES.length; i++) expect(STAGES[i]!.days).toBeGreaterThan(STAGES[i - 1]!.days);
  });
  it('moves up exactly on each threshold', () => {
    STAGES.forEach((s, i) => {
      expect(stageFor(s.days)).toBe(i);
      if (i > 0) expect(stageFor(s.days - 1)).toBe(i - 1);
    });
  });
  it('never goes down as days go up, and survives odd input', () => {
    let last = 0;
    for (let d = 0; d <= 400; d++) { const s = stageFor(d); expect(s).toBeGreaterThanOrEqual(last); last = s; }
    expect(last).toBe(MAX_STAGE);
    expect(stageFor(-5)).toBe(0);
    expect(stageFor(Number.NaN)).toBe(0);
    expect(stageFor(2.9)).toBe(1);
  });
  it('says what is next and how far along', () => {
    expect(growth(0)).toEqual({ stage: 0, name: 'Seed', days: 0, next: { name: 'Sprout', daysLeft: 1 }, fraction: 0 });
    const g = growth(5);
    expect(g.name).toBe('Seedling');
    expect(g.next).toEqual({ name: 'Young vine', daysLeft: 2 });
    expect(g.fraction).toBeCloseTo(0.5);
    expect(growth(1000)).toMatchObject({ stage: MAX_STAGE, next: null, fraction: 1 });
    for (let d = 0; d < 80; d++) { const f = growth(d).fraction; expect(f).toBeGreaterThanOrEqual(0); expect(f).toBeLessThanOrEqual(1); }
  });
  it('words the next step for one day, many days and the end', () => {
    expect(nextLine(growth(0), 'Jack')).toBe('1 more check-in day until Jack is a Sprout.');
    expect(nextLine(growth(4), 'Jack')).toBe('3 more check-in days until Jack is a Young vine.');
    expect(nextLine(growth(60), 'Jack')).toBe('Jack is fully grown. Sky high.');
  });
  it('picks the mood from today', () => {
    expect(moodFor({ checkedInToday: true, atRisk: false })).toBe('cheer');
    expect(moodFor({ checkedInToday: false, atRisk: true })).toBe('calm');
    expect(moodFor({ checkedInToday: false, atRisk: false })).toBe('happy');
  });
});

describe('saved look', () => {
  it('defaults when nothing or nonsense is saved', () => {
    for (const raw of [null, undefined, '', 'not json', '[]', '42', 'null', '{"bean":"purple","leaf":7,"wear":"hat","name":"   ","seen":"3"}']) expect(parseLook(raw)).toEqual(DEFAULT_LOOK);
  });
  it('reads back what was saved', () => {
    const look = { name: 'Jack', bean: 'lilac', leaf: 'teal', wear: 'glasses', seen: 3 } as const;
    expect(parseLook(JSON.stringify(look))).toEqual(look);
  });
  it('keeps the good parts and clamps the rest', () => {
    expect(parseLook('{"bean":"cocoa","seen":99,"name":"A very long name indeed"}')).toEqual({ ...DEFAULT_LOOK, bean: 'cocoa', seen: MAX_STAGE, name: 'A very long na' });
    expect(parseLook('{"seen":-2}').seen).toBe(0);
    expect(parseLook('{"bean":"constructor","wear":"toString"}')).toEqual(DEFAULT_LOOK);
  });
  it('tidies names without eating a space being typed', () => {
    expect(tidyName('  Jack ')).toBe('Jack ');
    expect(tidyName('Bean\n\nStalk')).toBe('Bean Stalk');
    expect(Array.from(tidyName('🌱'.repeat(40))).length).toBe(NAME_MAX);
    expect(tidyName('   ')).toBe('');
  });
  it('has a default name that is not a stage name', () => {
    expect(STAGES.map((s) => s.name.toLowerCase())).not.toContain(DEFAULT_LOOK.name.toLowerCase());
  });
  it('keys each profile apart', () => {
    expect(lookKey(1)).not.toBe(lookKey(11));
  });
});

describe('the drawing', () => {
  const flat = (shapes: Shape[]): Shape[] => shapes.flatMap((s) => (s.t === 'g' ? [s, ...flat(s.kids)] : [s]));
  const def = { bean: 'butter', leaf: 'green', wear: 'none' } as const;
  // The bean group is the last shape; with no outfit it must be identical at every stage.
  const beanOf = (stage: number) => JSON.stringify(buddyArt(stage, def, 'happy').shapes.at(-1));

  it('keeps the very same bean at every stage', () => {
    for (let s = 1; s <= MAX_STAGE; s++) expect(beanOf(s)).toBe(beanOf(0));
  });
  it('keeps every bean itself all the way up: same bean, same leaves, same outfit, no other bean colours', () => {
    const others = (mine: string[], all: string[]) => all.filter((c) => !mine.includes(c));
    const beanCols = (id: BeanId) => [BEANS[id].bean, BEANS[id].shade, BEANS[id].line];
    const leafCols = (id: LeafId) => [LEAVES[id].stem, LEAVES[id].stemDark, LEAVES[id].leaf, LEAVES[id].leafDark, LEAVES[id].leafLight];
    const allBean = (Object.keys(BEANS) as BeanId[]).flatMap(beanCols);
    const allLeaf = (Object.keys(LEAVES) as LeafId[]).flatMap(leafCols);
    // No two beans or leaf sets share a colour, so a stray one would be caught below.
    expect(new Set(allBean).size).toBe(allBean.length);
    expect(new Set(allLeaf).size).toBe(allLeaf.length);
    for (const bean of Object.keys(BEANS) as BeanId[]) for (const leaf of Object.keys(LEAVES) as LeafId[]) for (const wear of Object.keys(WEARS) as WearId[]) {
      const face0 = JSON.stringify(buddyArt(0, { bean, leaf, wear }, 'happy').shapes.at(-1));
      for (let stage = 0; stage <= MAX_STAGE; stage++) {
        const art = buddyArt(stage, { bean, leaf, wear }, 'happy');
        expect(JSON.stringify(art.shapes.at(-1))).toBe(face0);
        const svg = buddySvg(art, 100);
        for (const c of [...others(beanCols(bean), allBean), ...others(leafCols(leaf), allLeaf)]) expect(svg).not.toContain(c);
      }
    }
  });
  it('keeps the ids a saved look refers to', () => {
    // Saved looks name these. Renaming or removing one would turn someone's bean into the default.
    expect(Object.keys(BEANS)).toEqual(['butter', 'peach', 'mint', 'sky', 'lilac', 'cocoa']);
    expect(Object.keys(LEAVES)).toEqual(['green', 'teal', 'lime']);
    expect(Object.keys(WEARS)).toEqual(['none', 'glasses', 'bow', 'bowtie']);
  });
  it('gets taller, and never loses a leaf, stage by stage', () => {
    const top = (stage: number) => { const a = buddyArt(stage, def); return a.shapes.filter((s) => s.t === 'path' && s.stroke === LEAVES.green.stemDark).map((s) => (s.t === 'path' ? Number(s.d.trim().split(' ').at(-1)) : 0))[0]!; };
    const leaves = (stage: number) => flat(buddyArt(stage, def).shapes).filter((s) => s.t === 'g' && s.kids.length === 3 && s.kids[0]!.t === 'path' && s.kids[0]!.d.startsWith('M0 0 C 28 -58')).length;
    for (let s = 1; s <= MAX_STAGE; s++) {
      expect(top(s)).toBeLessThan(top(s - 1));
      expect(leaves(s)).toBeGreaterThanOrEqual(leaves(s - 1));
    }
    expect(leaves(MAX_STAGE)).toBeGreaterThan(leaves(4));
  });
  it('is square up to stage 4 and taller after', () => {
    for (let s = 0; s <= 4; s++) { const a = buddyArt(s, def); expect(a.height).toBe(a.width); }
    expect(buddyArt(5, def).height).toBeGreaterThan(buddyArt(4, def).height);
    expect(buddyArt(6, def).height).toBeGreaterThan(buddyArt(5, def).height);
  });
  it('clamps stages outside the range', () => {
    expect(buddyArt(-3, def)).toEqual(buddyArt(0, def));
    expect(buddyArt(99, def)).toEqual(buddyArt(MAX_STAGE, def));
    expect(buddyArt(Number.NaN, def)).toEqual(buddyArt(0, def));
  });
  it('draws every colour, outfit, mood and stage as valid shapes', () => {
    for (const bean of Object.keys(BEANS) as BeanId[]) for (const leaf of Object.keys(LEAVES) as LeafId[]) for (const wear of Object.keys(WEARS) as WearId[]) for (const mood of ['happy', 'calm', 'cheer'] as const) {
      for (let stage = 0; stage <= MAX_STAGE; stage++) {
        const art = buddyArt(stage, { bean, leaf, wear }, mood);
        const svg = buddySvg(art, 200);
        expect(svg).not.toMatch(/NaN|undefined|Infinity/);
        expect(svg).toContain(BEANS[bean].bean);
        expect(svg).toContain(LEAVES[leaf].leaf);
        for (const s of flat(art.shapes)) if (s.t === 'path') expect(s.fill ?? s.stroke).toBeTruthy();
      }
    }
  });
  it('changes the picture for each outfit and mood', () => {
    const pics = new Set((Object.keys(WEARS) as WearId[]).flatMap((wear) => (['happy', 'calm', 'cheer'] as const).map((mood) => JSON.stringify(buddyArt(3, { ...def, wear }, mood)))));
    expect(pics.size).toBe(12);
  });
  it('falls back to the default colours for a look it does not know', () => {
    expect(buddyArt(2, { bean: 'nope' as BeanId, leaf: 'nope' as LeafId, wear: 'nope' as WearId })).toEqual(buddyArt(2, def));
  });
});
