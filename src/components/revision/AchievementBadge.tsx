import type { ReactNode } from "react";

/** Outline shape of a badge; each achievement group gets its own silhouette. */
export type BadgeShape = "medal" | "hexagon" | "shield" | "square" | "star";
export type BadgeColour = "orange" | "moss" | "yellow" | "teal";

const FILL: Record<BadgeColour, string> = {
  orange: "var(--color-orange)",
  moss: "var(--color-moss)",
  yellow: "var(--color-yellow)",
  teal: "var(--color-teal, #3f8f8a)",
};

const SHAPES: Record<BadgeShape, ReactNode> = {
  medal: <circle cx="32" cy="32" r="27" />,
  hexagon: <path d="M32 4 56 18v28L32 60 8 46V18Z" />,
  shield: <path d="M32 4 55 12v18c0 15-10 25-23 30C19 55 9 45 9 30V12Z" />,
  square: <rect x="6" y="6" width="52" height="52" rx="12" />,
  star: <path d="M32 3l7.6 9.4 11.8-2.6 1.7 12 10.4 6.1-6 10.5 3.4 11.6-11.9 2.1L45 63l-13-5.3L19 63l-4.9-10.9L2.2 50l3.4-11.6-6-10.5L10 21.8l1.7-12 11.8 2.6Z" transform="translate(32 32) scale(.86) translate(-32 -33)" />,
};

/**
 * Line icons drawn on a 24×24 grid with `currentColor` strokes, one per
 * achievement id. Kept in one place so every badge shares the same stroke
 * weight and style.
 */
const ICONS: Record<string, ReactNode> = {
  // Questions answered
  "first-steps": (
    <>
      <path d="M8 3c-2 0-3 2.5-3 5s1 4 3 4 3-1.5 3-4-1-5-3-5Z" />
      <path d="M5.5 15h5v2a2.5 2.5 0 0 1-5 0Z" />
      <path d="M16 7c2 0 3 2.5 3 5s-1 4-3 4-3-1.5-3-4 1-5 3-5Z" />
      <path d="M13.5 19h5v.5a2.5 2.5 0 0 1-5 0Z" />
    </>
  ),
  ten: (
    <>
      <path d="M3 18h18" />
      <path d="M7 18a5 5 0 0 1 10 0" />
      <path d="M12 4v3M4.9 9.9l2 2M19.1 9.9l-2 2M2 14h2M20 14h2" />
    </>
  ),
  "quarter-century": <path d="M13 2 4 14h7l-1 8 9-12h-7Z" />,
  fifty: (
    <>
      <path d="M8 2h8l-2 6h-4Z" />
      <circle cx="12" cy="15" r="6" />
      <path d="m12 12 1 2h2l-1.6 1.3.6 2.2-2-1.3-2 1.3.6-2.2L9 14h2Z" />
    </>
  ),
  "century-club": (
    <>
      <path d="M7 4h10v5a5 5 0 0 1-10 0Z" />
      <path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" />
      <path d="M12 14v4M8 21h8M9 18h6v3H9Z" />
    </>
  ),
  "two-fifty": (
    <>
      <path d="M6 4h12l4 5-10 12L2 9Z" />
      <path d="M2 9h20M9 4l3 5 3-5M12 9v12" />
    </>
  ),
  "deep-diver": (
    <>
      <path d="M2 7c2 0 2-1.5 4-1.5S8 7 10 7s2-1.5 4-1.5S16 7 18 7s2-1.5 4-1.5" />
      <path d="M12 10v10M8 16l4 4 4-4" />
    </>
  ),
  "five-hundred": (
    <>
      <path d="M12 2c3 2 5 6 5 10l-2 4H9l-2-4c0-4 2-8 5-10Z" />
      <circle cx="12" cy="10" r="1.8" />
      <path d="M7 12l-3 3 3 1M17 12l3 3-3 1M10 19l2 3 2-3" />
    </>
  ),
  thousand: (
    <>
      <path d="M3 8l4 4 5-7 5 7 4-4-2 11H5Z" />
      <path d="M5 19h14" />
    </>
  ),

  // Topics and subjects
  explorer: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5Z" />
    </>
  ),
  globetrotter: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9Z" />
    </>
  ),
  "topic-champion": (
    <>
      <path d="M2 21 10 8l4 6 2-3 6 10Z" />
      <path d="M10 8V2l5 2-5 2" />
    </>
  ),
  "topic-trio": (
    <>
      <path d="M9 9h6v12H9ZM3 13h6v8H3ZM15 15h6v6h-6Z" />
      <path d="M12 3v3M11 4l1-1" />
    </>
  ),
  "topic-collector": (
    <path d="M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4h-4a2 2 0 1 0-4 0H4v-4a2 2 0 1 0 0-4Z" />
  ),
  halfway: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3v18a9 9 0 0 0 0-18Z" fill="currentColor" />
    </>
  ),
  "subject-specialist": (
    <>
      <path d="m2 9 10-5 10 5-10 5Z" />
      <path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6" />
    </>
  ),
  "all-rounder": (
    <>
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
      <ellipse cx="12" cy="12" rx="10" ry="4" />
      <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)" />
    </>
  ),
  biologist: (
    <>
      <path d="M7 2c0 6 10 6 10 10S7 16 7 22M17 2c0 6-10 6-10 10s10 4 10 10" />
      <path d="M8.5 5h7M9 9h6M9 15h6M8.5 19h7" />
    </>
  ),
  chemist: (
    <>
      <path d="M9 2h6M10 2v6L4 19a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3L14 8V2" />
      <path d="M6.5 15h11" />
      <circle cx="10" cy="18" r=".8" fill="currentColor" />
      <circle cx="14" cy="17.5" r=".8" fill="currentColor" />
    </>
  ),
  physicist: (
    <>
      <path d="M5 3h4v9a3 3 0 0 0 6 0V3h4v9a7 7 0 0 1-14 0Z" />
      <path d="M5 7h4M15 7h4" />
    </>
  ),

  // Mastery
  "secure-25": (
    <>
      <path d="M12 21v-9" />
      <path d="M12 13c0-4-3-6-7-6 0 4 3 6 7 6ZM12 11c0-3 2-5 6-5 0 3-2 5-6 5Z" />
      <path d="M7 21h10" />
    </>
  ),
  "secure-50": (
    <>
      <path d="M12 22v-7" />
      <path d="M12 2 6 11h3l-4 5h14l-4-5h3Z" />
    </>
  ),
  "secure-75": (
    <>
      <path d="M12 4a3.5 3.5 0 0 0-6.5 1.5A3.5 3.5 0 0 0 4 11a3.5 3.5 0 0 0 2 6 3.5 3.5 0 0 0 6 2Z" />
      <path d="M12 4a3.5 3.5 0 0 1 6.5 1.5A3.5 3.5 0 0 1 20 11a3.5 3.5 0 0 1-2 6 3.5 3.5 0 0 1-6 2Z" />
      <path d="M12 4v15M8 9h2M14 13h2" />
    </>
  ),

  // Bookmarks and courses
  "first-bookmark": <path d="M6 3h12v18l-6-4-6 4Z" />,
  curator: (
    <>
      <path d="M2 5c3-1 7-1 10 1 3-2 7-2 10-1v14c-3-1-7-1-10 1-3-2-7-2-10-1Z" />
      <path d="M12 6v14" />
      <path d="m17 8 .8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2Z" />
    </>
  ),
  archivist: (
    <>
      <path d="M3 4h18v4H3Z" />
      <path d="M5 8v12h14V8" />
      <path d="M10 12h4" />
    </>
  ),
  "first-course": (
    <>
      <path d="M12 22V3" />
      <path d="M12 5h7l2 2.5-2 2.5h-7M12 12H5l-2 2.5L5 17h7" />
    </>
  ),
  "course-collector": (
    <>
      <path d="m12 3 10 5-10 5L2 8Z" />
      <path d="m2 12 10 5 10-5M2 16l10 5 10-5" />
    </>
  ),

  // Streaks and goals
  "streak-3": (
    <path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.5-5 3-6 0 2 1 3.5 2.5 3.5C11.5 8 10 6 12 2Z" />
  ),
  "streak-7": (
    <>
      <path d="M14.5 3H21v6.5L10 20.5 3.5 14Z" />
      <path d="m6 17-3 3 1 1 3-3M11 9l4 4" />
    </>
  ),
  "streak-14": (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  "streak-30": (
    <>
      <path d="M12 2 20 5v7c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V5Z" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  "goal-1": (
    <>
      <circle cx="11" cy="13" r="8" />
      <circle cx="11" cy="13" r="4" />
      <path d="m11 13 9-9M17 4h3v3" />
    </>
  ),
  "goal-7": (
    <>
      <path d="M3 5h18v14H3Z" />
      <path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19" />
    </>
  ),
  completionist: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m7.5 12 3 3 6-6" />
    </>
  ),
};

const LOCK = (
  <>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </>
);

interface AchievementBadgeProps {
  id: string;
  shape: BadgeShape;
  colour: BadgeColour;
  unlocked: boolean;
  /** Short tier label such as "100" or "7d", shown on a ribbon under the icon. */
  tier?: string;
  size?: number;
}

export default function AchievementBadge({ id, shape, colour, unlocked, tier, size = 64 }: AchievementBadgeProps) {
  const ink = unlocked ? "var(--color-ink)" : "rgb(32 26 19 / 0.3)";
  return (
    <svg width={size} height={size} viewBox="-4 -4 72 72" aria-hidden="true" className="shrink-0 overflow-visible">
      {/* Flat offset shadow to match the notebook panels. */}
      {unlocked && (
        <g transform="translate(3 3)" fill="var(--color-ink)" stroke="none">
          {SHAPES[shape]}
        </g>
      )}
      <g fill={unlocked ? FILL[colour] : "var(--color-cream)"} stroke={ink} strokeWidth="2.5" strokeLinejoin="round" strokeDasharray={unlocked ? undefined : "5 4"}>
        {SHAPES[shape]}
      </g>
      {unlocked && <circle cx="32" cy="32" r="17" fill="rgb(255 255 255 / 0.22)" />}
      <svg
        x="18"
        y={tier ? 13 : 18}
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        stroke={unlocked ? (colour === "yellow" ? "var(--color-ink)" : "#fff") : ink}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        overflow="visible"
      >
        {ICONS[id] ?? ICONS.completionist}
      </svg>
      {!unlocked && (
        <g>
          <circle cx="54" cy="10" r="9" fill="var(--color-cream-soft)" stroke={ink} strokeWidth="2" />
          <svg x="47" y="3" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            {LOCK}
          </svg>
        </g>
      )}
      {tier && (
        <g>
          <rect
            x={32 - Math.max(14, tier.length * 4 + 8)}
            y="43"
            width={Math.max(28, tier.length * 8 + 16)}
            height="14"
            rx="4"
            fill={unlocked ? "var(--color-card, #fffaf0)" : "var(--color-cream-soft)"}
            stroke={ink}
            strokeWidth="2"
          />
          <text
            x="32"
            y="53.5"
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="800"
            fill={unlocked ? "var(--color-ink)" : ink}
            style={{ fontFamily: "var(--font-display, inherit)" }}
          >
            {tier}
          </text>
        </g>
      )}
    </svg>
  );
}
