import type { ReactNode } from "react";
import { AVATAR_COLOURS, type AvatarCharacter, type AvatarChoice } from "@/lib/avatarOptions";

const INK = "var(--color-ink)";
const CARD = "var(--color-card)";

/** Two eyes and a smile, centred on (x, y), so every character shares the same friendly face. */
function Face({ x = 32, y, gap = 6 }: { x?: number; y: number; gap?: number }) {
  return (
    <g>
      {[x - gap, x + gap].map((cx) => (
        <g key={cx} stroke="none">
          <circle cx={cx} cy={y} r="2.6" fill={INK} />
          <circle cx={cx + 0.9} cy={y - 0.9} r="0.9" fill={CARD} />
        </g>
      ))}
      <path d={`M${x - 3.5} ${y + 4}q3.5 4 7 0`} fill="none" />
    </g>
  );
}

/** Characters are drawn on a 64×64 grid with the site's thick ink outline. */
const CHARACTERS: Record<AvatarCharacter, ReactNode> = {
  brain: (
    <>
      <path d="M32 16c-3-4-10-4-12 1-5 0-8 5-6 9-4 3-4 9 0 12 0 5 5 8 9 7 2 4 7 4 9 1 2 3 7 3 9-1 4 1 9-2 9-7 4-3 4-9 0-12 2-4-1-9-6-9-2-5-9-5-12-1Z" fill="#f2a3a0" />
      <path d="M32 16v7M20 17c0 3 2 5 5 5M44 17c0 3-2 5-5 5M14 26c2 2 4 2 6 1M50 26c-2 2-4 2-6 1M23 45c0-2 1-4 3-4M41 45c0-2-1-4-3-4" fill="none" />
      <Face y={31} />
    </>
  ),
  flask: (
    <>
      <path d="M26 11v13L14 45c-2 4 0 8 5 8h26c5 0 7-4 5-8L38 24V11Z" fill={CARD} />
      <path d="M20.5 34 14 45c-2 4 0 8 5 8h26c5 0 7-4 5-8l-6.5-11c-4 3-8-2-11.5 0s-8 2-11.5 0Z" fill="#8fd0c4" />
      <path d="M23 11h18" />
      <circle cx="30" cy="28" r="1.8" fill={CARD} />
      <circle cx="35" cy="23" r="1.4" fill={CARD} />
      <Face y={42} />
    </>
  ),
  atom: (
    <>
      <g fill="none">
        <ellipse cx="32" cy="32" rx="25" ry="9" transform="rotate(30 32 32)" />
        <ellipse cx="32" cy="32" rx="25" ry="9" transform="rotate(-30 32 32)" />
        <ellipse cx="32" cy="32" rx="25" ry="9" transform="rotate(90 32 32)" />
      </g>
      <circle cx="32" cy="32" r="12.5" fill="#f6d97a" />
      <circle cx="32" cy="7.5" r="3" fill="#e2643c" />
      <circle cx="53" cy="44" r="3" fill="#e2643c" />
      <circle cx="11" cy="44" r="3" fill="#e2643c" />
      <Face y={30} gap={5} />
    </>
  ),
  microbe: (
    <>
      <path d="M32 14V8M45 19l4-5M51 31h6M46 44l5 4M32 49v6M18 44l-5 4M13 31H7M19 19l-4-5" />
      <path d="M32 13c9-1 19 7 19 18s-8 19-19 19-19-8-19-18 9-18 19-19Z" fill="#b9cf7a" />
      <circle cx="42" cy="22" r="2.5" fill="#8a9a4e" />
      <circle cx="21" cy="40" r="2" fill="#8a9a4e" />
      <circle cx="43" cy="41" r="3" fill="#8a9a4e" />
      <Face y={30} />
    </>
  ),
  sprout: (
    <>
      <path d="M32 33V20" />
      <path d="M32 22c0-8 6-12 15-12 0 8-6 13-15 12Z" fill="#b9cf7a" />
      <path d="M32 26c0-7-5-11-14-11 0 8 5 12 14 11Z" fill="#8a9a4e" />
      <path d="M18 38h28l-3 14c0 2-2 3-4 3H25c-2 0-4-1-4-3Z" fill="#dd8a5e" />
      <rect x="15" y="32" width="34" height="7" rx="2.5" fill="#c9713f" />
      <Face y={45} />
    </>
  ),
  magnet: (
    <>
      <path d="M12 14h12v18a8 8 0 0 0 16 0V14h12v18a20 20 0 0 1-40 0Z" fill="#d9503f" />
      <path d="M12 14h12v8H12ZM40 14h12v8H40Z" fill={CARD} />
      <path d="M29 12l3 4-2 2 4 5" fill="none" />
      <Face y={43} gap={5.5} />
    </>
  ),
  rocket: (
    <>
      <path d="M26 46c0 6 3 8 6 12 3-4 6-6 6-12Z" fill="#f0c43d" />
      <path d="M21 32 12 43l1 7 10-5ZM43 32l9 11-1 7-10-5Z" fill="#4b93a6" />
      <path d="M32 6c9 6 13 15 13 25 0 6-2 11-4 15H23c-2-4-4-9-4-15 0-10 4-19 13-25Z" fill={CARD} />
      <path d="M32 6c5 3.5 8.5 8 10.5 13h-21C23.5 14 27 9.5 32 6Z" fill="#e2643c" />
      <Face y={30} />
    </>
  ),
  bulb: (
    <>
      <path d="M32 8c-10 0-17 7-17 16 0 7 4 10 7 14 1 2 2 3 2 5h16c0-2 1-3 2-5 3-4 7-7 7-14 0-9-7-16-17-16Z" fill="#fbe79a" />
      <path d="M24 43h16v7c0 3-2 5-5 5h-6c-3 0-5-2-5-5Z" fill="#b9b3a4" />
      <path d="M24 48h16" />
      <path d="M21 22c1-4 4-7 8-7" fill="none" stroke={CARD} />
      <Face y={28} />
    </>
  ),
  planet: (
    <>
      <circle cx="32" cy="32" r="17" fill="#8cc3d1" />
      <path d="M18 23c5 2 9-2 14-1s8 0 11-3M22 46c5-3 14 0 19-3" fill="none" stroke="#4b93a6" />
      <circle cx="32" cy="32" r="17" fill="none" />
      <path d="M16.5 25C8 30 4 36 6 39c3 5 18 2 31-4s23-14 21-19c-1-3-8-3-16 0" fill="none" stroke={INK} strokeWidth="6.5" />
      <path d="M16.5 25C8 30 4 36 6 39c3 5 18 2 31-4s23-14 21-19c-1-3-8-3-16 0" fill="none" stroke="#f6d97a" strokeWidth="2.5" />
      <Face y={28} x={30} />
    </>
  ),
  droplet: (
    <>
      <path d="M32 7c8 11 17 20 17 30a17 17 0 0 1-34 0C15 27 24 18 32 7Z" fill="#8cc3d1" />
      <path d="M21 36c0-4 2-8 5-12" fill="none" stroke={CARD} />
      <Face y={37} x={33} />
    </>
  ),
  flame: (
    <>
      <path d="M33 6c2 8 15 15 15 31a16 17 0 0 1-32 1c0-7 3-11 6-15 1 3 2 5 4 6 0-9 2-17 7-23Z" fill="#e2643c" />
      <path d="M33 25c1 5 9 9 9 17a10 11 0 0 1-20 0c0-4 2-6 4-8 1 2 2 3 3 3 0-5 1-9 4-12Z" fill="#fbe79a" stroke="none" />
      <Face y={42} gap={5} />
    </>
  ),
  robot: (
    <>
      <path d="M32 18v-7" />
      <circle cx="32" cy="9.5" r="3" fill="#e2643c" />
      <path d="M9 30h6v10H9ZM49 30h6v10h-6Z" fill="#4b93a6" />
      <rect x="14" y="18" width="36" height="34" rx="8" fill="#c9d3d2" />
      <rect x="19" y="24" width="26" height="18" rx="5" fill={CARD} />
      <path d="M26 47h12" />
      <Face y={30} />
    </>
  ),
};

/** One of the ready-made avatars in a round frame. Decorative: label the control or text beside it instead. */
export default function Avatar({ choice, className = "" }: { choice: AvatarChoice; className?: string }) {
  const background = AVATAR_COLOURS.find((colour) => colour.id === choice.colour)?.value;
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <circle cx="32" cy="32" r="30.4" fill={background} stroke={INK} strokeWidth="2.4" />
      <g transform="translate(32 32) scale(.9) translate(-32 -32)" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        {CHARACTERS[choice.character]}
      </g>
    </svg>
  );
}
