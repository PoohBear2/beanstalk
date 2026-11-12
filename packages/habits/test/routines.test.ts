import { describe, expect, it } from 'vitest';
import { ROUTINES, routineById, routineProgress } from '../src/routines';

describe('routines', () => {
  it('are posture, jumps and strength, each with its evidence note', () => {
    expect(ROUTINES.map((r) => [r.id, r.evidenceNote])).toEqual([
      ['posture', 'posture_full_measured_height'],
      ['jumps', 'jumps_build_bone'],
      ['strength', 'strength_safe_supervised'],
    ]);
  });

  it('hold the named exercises', () => {
    const ids = (id: 'posture' | 'jumps' | 'strength') => routineById(id).exercises.map((e) => e.id);
    expect(ids('posture')).toEqual(['chin_tuck', 'wall_angel', 'thoracic_extension', 'cat_cow', 'dead_hang']);
    expect(ids('jumps')).toEqual(['jumping_jack', 'squat_jump', 'skipping']);
    expect(ids('strength')).toEqual(['bodyweight_squat', 'push_up', 'plank', 'glute_bridge']);
  });

  it('give every exercise a name, one cue sentence, and seconds or reps but not both', () => {
    const seen = new Set<string>();
    for (const r of ROUTINES) {
      expect(r.title.length).toBeGreaterThan(0);
      for (const e of r.exercises) {
        expect(seen.has(e.id)).toBe(false);
        seen.add(e.id);
        expect(e.name.length).toBeGreaterThan(0);
        expect(e.cue.endsWith('.')).toBe(true);
        expect(e.cue.slice(0, -1)).not.toMatch(/[.!?]/);
        const timed = 'seconds' in e, counted = 'reps' in e;
        expect(timed !== counted).toBe(true);
        const amount = 'seconds' in e ? e.seconds : e.reps;
        expect(Number.isInteger(amount) && amount > 0).toBe(true);
      }
    }
  });

  it('never promise growth', () => {
    expect(JSON.stringify(ROUTINES)).not.toMatch(/grow|taller|increase your height|lengthen/i);
  });

  it('are short, and the timed work fits inside the stated minutes', () => {
    for (const r of ROUTINES) {
      expect(r.totalMinutes).toBeGreaterThan(0);
      expect(r.totalMinutes).toBeLessThanOrEqual(10);
      const timed = r.exercises.reduce((s, e) => s + ('seconds' in e ? e.seconds : 0), 0);
      expect(timed).toBeLessThanOrEqual(r.totalMinutes * 60);
    }
  });

  it('mark only the dead hang as optional', () => {
    const optional = ROUTINES.flatMap((r) => r.exercises).filter((e) => e.optional).map((e) => e.id);
    expect(optional).toEqual(['dead_hang']);
  });
});

describe('routineProgress', () => {
  const posture = routineById('posture');
  it('starts at nothing with the first exercise next', () => {
    expect(routineProgress(posture, [])).toEqual({ done: 0, total: 4, fraction: 0, complete: false, nextExerciseId: 'chin_tuck' });
  });
  it('counts required exercises done, in any order, once each', () => {
    expect(routineProgress(posture, ['cat_cow', 'chin_tuck', 'chin_tuck'])).toEqual({
      done: 2, total: 4, fraction: 0.5, complete: false, nextExerciseId: 'wall_angel',
    });
  });
  it('is complete without the optional exercise', () => {
    const p = routineProgress(posture, ['chin_tuck', 'wall_angel', 'thoracic_extension', 'cat_cow']);
    expect(p).toEqual({ done: 4, total: 4, fraction: 1, complete: true, nextExerciseId: null });
  });
  it('does not count the optional exercise or ids from elsewhere', () => {
    expect(routineProgress(posture, ['dead_hang', 'push_up', 'nonsense'])).toMatchObject({ done: 0, fraction: 0, complete: false });
  });
  it('works for the other routines', () => {
    expect(routineProgress(routineById('jumps'), ['jumping_jack'])).toMatchObject({ done: 1, total: 3, nextExerciseId: 'squat_jump' });
    expect(routineProgress(routineById('strength'), ['plank', 'push_up', 'glute_bridge', 'bodyweight_squat']).complete).toBe(true);
  });
});
