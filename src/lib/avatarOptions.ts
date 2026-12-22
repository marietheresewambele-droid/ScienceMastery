/** The ready-made avatars a student can choose from. Artwork lives in components/avatar/Avatar.tsx. */
export const AVATAR_CHARACTERS = [
  { id: "brain", name: "Brainy" },
  { id: "flask", name: "Fizz" },
  { id: "atom", name: "Atom" },
  { id: "microbe", name: "Mike Robe" },
  { id: "sprout", name: "Sprout" },
  { id: "magnet", name: "Magnus" },
  { id: "rocket", name: "Blast" },
  { id: "bulb", name: "Watt" },
  { id: "planet", name: "Orbit" },
  { id: "droplet", name: "Drip" },
  { id: "flame", name: "Bunsen" },
  { id: "robot", name: "Robo" },
] as const;

export const AVATAR_COLOURS = [
  { id: "yellow", name: "Yellow", value: "var(--color-yellow)" },
  { id: "orange", name: "Orange", value: "var(--color-orange)" },
  { id: "teal", name: "Teal", value: "var(--color-teal)" },
  { id: "moss", name: "Green", value: "var(--color-moss)" },
  { id: "pink", name: "Pink", value: "#eeb4ba" },
  { id: "cream", name: "Cream", value: "var(--color-cream-soft)" },
] as const;

export type AvatarCharacter = (typeof AVATAR_CHARACTERS)[number]["id"];
export type AvatarColour = (typeof AVATAR_COLOURS)[number]["id"];
export interface AvatarChoice { character: AvatarCharacter; colour: AvatarColour }

export const DEFAULT_AVATAR: AvatarChoice = { character: "brain", colour: "yellow" };

/** Stored as one "character:colour" string so it compares cleanly when synced between devices. */
export const encodeAvatar = (choice: AvatarChoice) => `${choice.character}:${choice.colour}`;

/** Reads a stored avatar, or null when nothing valid has been chosen. */
export function decodeAvatar(value: unknown): AvatarChoice | null {
  if (typeof value !== "string") return null;
  const [characterId, colourId] = value.split(":");
  const character = AVATAR_CHARACTERS.find((option) => option.id === characterId);
  const colour = AVATAR_COLOURS.find((option) => option.id === colourId);
  return character && colour ? { character: character.id, colour: colour.id } : null;
}
