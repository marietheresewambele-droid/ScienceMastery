"use client";

import { useState } from "react";
import Avatar from "@/components/avatar/Avatar";
import AvatarPicker from "@/components/avatar/AvatarPicker";
import { useAvatar } from "@/lib/avatar";

/** The student's avatar; pressing it opens the picker. Size it with `className`. */
export default function AvatarButton({ className = "", showEdit = false }: { className?: string; showEdit?: boolean }) {
  const { avatar, chosen } = useAvatar();
  const [open, setOpen] = useState(false);
  const label = chosen ? "Change your avatar" : "Choose your avatar";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label}
        aria-haspopup="dialog"
        title={label}
        className={`relative shrink-0 cursor-pointer rounded-full transition-transform hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-dark ${className}`}
      >
        <Avatar choice={avatar} className="h-full w-full" />
        {showEdit && (
          <span aria-hidden="true" className="absolute -bottom-0.5 -right-0.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink bg-card text-ink">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19ZM13.5 7l3.5 3.5" />
            </svg>
          </span>
        )}
      </button>
      {open && <AvatarPicker current={avatar} onClose={() => setOpen(false)} />}
    </>
  );
}
