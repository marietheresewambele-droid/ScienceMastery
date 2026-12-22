"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Avatar from "@/components/avatar/Avatar";
import { saveAvatar } from "@/lib/avatar";
import { AVATAR_CHARACTERS, AVATAR_COLOURS, type AvatarChoice } from "@/lib/avatarOptions";

/** Dialog for choosing a ready-made character and a background colour. */
export default function AvatarPicker({ current, onClose }: { current: AvatarChoice; onClose: () => void }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(current);
  const name = AVATAR_CHARACTERS.find((option) => option.id === draft.character)?.name;

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  // Closing the dialog itself (rather than unmounting it) returns focus to the avatar button.
  const close = () => dialog.current?.close();

  // Rendered on <body> so focusing a choice never scrolls the clipped panel the button may sit in.
  return createPortal(
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      aria-labelledby={`${id}-title`}
      className="sm-panel m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto p-0 text-left font-sans text-base font-normal text-ink backdrop:bg-ink/50"
    >
      <form onSubmit={(event) => { event.preventDefault(); saveAvatar(draft); close(); }}>
        <div className="flex items-center gap-4 border-b-2 border-ink bg-yellow-soft p-5">
          <Avatar choice={draft} className="h-20 w-20 shrink-0" />
          <div className="min-w-0 flex-1">
            <h2 id={`${id}-title`} className="font-display text-2xl font-bold">Choose your avatar</h2>
            <p className="text-sm font-semibold text-ink-soft" aria-live="polite">Say hi to {name}!</p>
          </div>
          <button type="button" onClick={close} aria-label="Close" className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center self-start rounded-full border-2 border-ink bg-card text-sm font-bold hover:bg-cream-soft">✕</button>
        </div>

        <div className="space-y-5 p-5">
          <fieldset>
            <legend className="font-display font-semibold">Character</legend>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {AVATAR_CHARACTERS.map((option) => (
                <label key={option.id} className="relative cursor-pointer rounded-xl border-2 border-ink p-1 text-center hover:bg-cream-soft has-checked:bg-yellow-soft has-focus-visible:outline-3 has-focus-visible:outline-teal-dark">
                  <input type="radio" name={`${id}-character`} value={option.id} checked={draft.character === option.id} onChange={() => setDraft({ ...draft, character: option.id })} className="sr-only" />
                  <Avatar choice={{ character: option.id, colour: draft.colour }} className="mx-auto w-full max-w-16" />
                  <span className="mt-1 block text-xs font-bold leading-tight">{option.name}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-display font-semibold">Background</legend>
            <div className="mt-2 flex flex-wrap gap-2 sm:gap-3">
              {AVATAR_COLOURS.map((option) => (
                <label key={option.id} title={option.name} className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 border-ink has-checked:ring-3 has-checked:ring-ink has-checked:ring-offset-2 has-checked:ring-offset-card has-focus-visible:outline-3 has-focus-visible:outline-offset-6 has-focus-visible:outline-teal-dark" style={{ background: option.value }}>
                  <input type="radio" name={`${id}-colour`} value={option.id} checked={draft.colour === option.id} onChange={() => setDraft({ ...draft, colour: option.id })} className="sr-only" />
                  <span className="sr-only">{option.name}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-wrap justify-end gap-3 pb-1 pr-1">
            <button type="button" onClick={close} className="sm-btn cursor-pointer bg-card px-5 py-2.5 text-sm text-ink">Cancel</button>
            <button type="submit" className="sm-btn cursor-pointer bg-orange px-5 py-2.5 text-sm text-white">Save avatar</button>
          </div>
        </div>
      </form>
    </dialog>,
    document.body,
  );
}
