import type { Subject } from "@/types/questions";

export interface SubjectStyle {
  /** CSS colour, for SVG strokes. */
  fill: string;
  /** Solid background, for buttons and progress bars. */
  bar: string;
  /** Pale background, for heroes and card headers. */
  soft: string;
  /** Pale background as a CSS colour: `.sm-panel` sets its own background, so a class cannot tint it. */
  softFill: string;
  text: string;
  /** LineIcon id. */
  icon: string;
}

/** Colours and icon for each science, matching the landing page (biology moss, chemistry teal, physics orange). */
export const SUBJECT_STYLE: Record<Subject, SubjectStyle> = {
  biology: { fill: "var(--color-moss)", bar: "bg-moss", soft: "bg-moss-soft", softFill: "var(--color-moss-soft)", text: "text-moss-dark", icon: "biologist" },
  chemistry: { fill: "var(--color-teal)", bar: "bg-teal", soft: "bg-teal-soft", softFill: "var(--color-teal-soft)", text: "text-teal-dark", icon: "chemist" },
  physics: { fill: "var(--color-orange)", bar: "bg-orange", soft: "bg-orange-soft", softFill: "var(--color-orange-soft)", text: "text-orange-dark", icon: "physicist" },
};
