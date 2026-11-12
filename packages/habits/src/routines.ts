import { ASSUMED } from './assumptions';
import type { Routine, RoutineId, RoutineProgress } from './types';

const d = ASSUMED.routines;

/**
 * Three short routines. What each is for is carried by its evidence note, which the app turns into copy:
 * - posture_full_measured_height: helps you stand at your full measured height. It does not add height.
 * - jumps_build_bone: impact loading builds bone while the skeleton is still growing.
 * - strength_safe_supervised: resistance training is safe for young people with good technique and
 *   supervision (AAP 2020).
 */
export const ROUTINES: readonly Routine[] = [
  {
    id: 'posture',
    title: 'Posture reset',
    totalMinutes: d.posture.totalMinutes,
    evidenceNote: 'posture_full_measured_height',
    exercises: [
      { id: 'chin_tuck', name: 'Chin tucks', reps: d.posture.chinTuckReps, cue: 'Draw your chin straight back as if making a double chin, hold for a breath, then let go.' },
      { id: 'wall_angel', name: 'Wall angels', reps: d.posture.wallAngelReps, cue: 'With your back, head and arms against a wall, slide your arms up and down without letting them lift off.' },
      { id: 'thoracic_extension', name: 'Upper-back extension', seconds: d.posture.thoracicExtensionSeconds, cue: 'Sit tall, hands behind your head, and lean your upper back gently over the top of the chair.' },
      { id: 'cat_cow', name: 'Cat-cow', reps: d.posture.catCowReps, cue: 'On hands and knees, round your back up slowly, then let it sink and look ahead.' },
      { id: 'dead_hang', name: 'Dead hang', seconds: d.posture.deadHangSeconds, optional: true, cue: 'Hang from a sturdy bar with straight arms and relaxed shoulders, feet close to the floor.' },
    ],
  },
  {
    id: 'jumps',
    title: 'Bone-building jumps',
    totalMinutes: d.jumps.totalMinutes,
    evidenceNote: 'jumps_build_bone',
    exercises: [
      { id: 'jumping_jack', name: 'Jumping jacks', seconds: d.jumps.jumpingJackSeconds, cue: 'Jump your feet wide as your arms go overhead, then back together, landing softly.' },
      { id: 'squat_jump', name: 'Squat jumps', reps: d.jumps.squatJumpReps, cue: 'Sink into a squat, jump straight up, and land quietly with bent knees.' },
      { id: 'skipping', name: 'Skipping', seconds: d.jumps.skippingSeconds, cue: 'Skip on the balls of your feet with small, quick jumps, with or without a rope.' },
    ],
  },
  {
    id: 'strength',
    title: 'Strength basics',
    totalMinutes: d.strength.totalMinutes,
    evidenceNote: 'strength_safe_supervised',
    exercises: [
      { id: 'bodyweight_squat', name: 'Bodyweight squats', reps: d.strength.squatReps, cue: 'Feet shoulder-width apart, sit back and down with your chest up, then stand.' },
      { id: 'push_up', name: 'Push-ups', reps: d.strength.pushUpReps, cue: 'Keep a straight line from head to heels, or to knees, as you lower your chest and press back up.' },
      { id: 'plank', name: 'Plank', seconds: d.strength.plankSeconds, cue: 'Rest on forearms and toes with your body in one straight line and keep breathing.' },
      { id: 'glute_bridge', name: 'Glute bridges', reps: d.strength.gluteBridgeReps, cue: 'Lying on your back with knees bent, press through your heels to lift your hips, then lower slowly.' },
    ],
  },
];

export function routineById(id: RoutineId): Routine {
  const routine = ROUTINES.find((r) => r.id === id);
  if (!routine) throw new RangeError(`No such routine: ${id}`);
  return routine;
}

/** How far through a routine someone is. Optional exercises never count for or against being complete. */
export function routineProgress(routine: Routine, completedExerciseIds: readonly string[]): RoutineProgress {
  const completed = new Set(completedExerciseIds);
  const required = routine.exercises.filter((e) => !e.optional);
  const done = required.filter((e) => completed.has(e.id)).length;
  const next = required.find((e) => !completed.has(e.id));
  return {
    done,
    total: required.length,
    fraction: required.length === 0 ? 0 : done / required.length,
    complete: required.length > 0 && done === required.length,
    nextExerciseId: next ? next.id : null,
  };
}
