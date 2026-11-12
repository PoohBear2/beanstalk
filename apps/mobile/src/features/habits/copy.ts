/** One honest line per routine: what it is for, and never a height promise. */
export const EVIDENCE_TEXT: Record<string, string> = {
  posture_full_measured_height: "For standing at your full height. It doesn't add any.",
  jumps_build_bone: 'Jumping builds stronger bones.',
  strength_safe_supervised: 'Safe for teens with good form.',
};
export const evidenceText = (code: string): string => EVIDENCE_TEXT[code] ?? 'Good for health.';
