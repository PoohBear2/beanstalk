/** One honest line per routine: what it is for, and never a height promise. */
export const EVIDENCE_TEXT: Record<string, string> = {
  posture_full_measured_height: 'Helps you stand at your full measured height. It does not add height.',
  jumps_build_bone: 'Jumping builds stronger bones.',
  strength_safe_supervised: 'Strength work is safe for teens with good form.',
};
export const evidenceText = (code: string): string => EVIDENCE_TEXT[code] ?? 'Good for health.';
