"use client";

/* The chosen board is read from localStorage, and boards are fetched, after mount. */
/* eslint-disable react-hooks/set-state-in-effect */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_BOARD } from "@/lib/boardTopics";
import { authorizedFetch } from "@/lib/adminFetch";
import type { Subject } from "@/types/questions";

export interface AdminTopic {
  id: string;
  subject: Subject;
  number: number;
  name: string;
  slug: string;
  separateOnly: boolean;
  /** Published questions a Combined / Triple Higher student gets, and drafts. */
  combined: number;
  triple: number;
  draft: number;
}
export interface AdminBoard {
  id: string;
  code: string | null;
  name: string;
  combinedPublished: boolean;
  triplePublished: boolean;
  topics: AdminTopic[];
}
interface AdminBoards {
  boards: AdminBoard[];
  board: AdminBoard | undefined;
  boardId: string;
  setBoardId: (id: string) => void;
  reload: () => Promise<void>;
  error: string;
}

const Context = createContext<AdminBoards | null>(null);
const STORAGE_KEY = "brainsoma_admin_board";
const LINKS = [
  { href: "/admin/questions", label: "Questions" },
  { href: "/admin/boards", label: "Exam boards" },
  { href: "/admin/questions/upload", label: "Import" },
  { href: "/admin/analytics", label: "Students" },
];

/** The exam board the admin is working on, shared by every admin page. */
export function useAdminBoards(): AdminBoards {
  const value = useContext(Context);
  if (!value) throw new Error("useAdminBoards must be used inside the admin layout.");
  return value;
}

export const boardStatus = (board: AdminBoard) =>
  board.combinedPublished && board.triplePublished ? "Live" : board.combinedPublished ? "Combined live" : board.triplePublished ? "Triple live" : "Hidden";

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [boards, setBoards] = useState<AdminBoard[]>([]);
  const [boardId, setBoard] = useState(DEFAULT_BOARD);
  const [error, setError] = useState("");

  useEffect(() => {
    try { setBoard(localStorage.getItem(STORAGE_KEY) || DEFAULT_BOARD); } catch { /* storage unavailable */ }
  }, []);
  const setBoardId = useCallback((id: string) => {
    setBoard(id);
    try { localStorage.setItem(STORAGE_KEY, id); } catch { /* storage unavailable */ }
  }, []);

  const reload = useCallback(async () => {
    try {
      const response = await authorizedFetch("/api/admin/boards");
      const body = await response.json();
      if (!response.ok) { setError(body.error || "Exam boards could not be loaded."); return; }
      setError("");
      setBoards(body.boards as AdminBoard[]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Exam boards could not be loaded.");
    }
  }, []);
  useEffect(() => { void reload(); }, [reload]);

  const value = useMemo(() => {
    // A board remembered from an earlier visit may have gone.
    const board = boards.find((item) => item.id === boardId) ?? boards[0];
    return { boards, board, boardId: board?.id ?? boardId, setBoardId, reload, error };
  }, [boards, boardId, setBoardId, reload, error]);

  return (
    <Context.Provider value={value}>
      <header className="border-b-2 border-ink bg-card text-ink">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <Link href="/admin" className="font-display text-lg font-bold">Brain<span className="text-orange">Soma</span> <span className="text-sm text-ink-soft">admin</span></Link>
          <nav aria-label="Admin" className="flex flex-wrap gap-1">
            {LINKS.map((link) => (
              <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined} className={`rounded-lg px-3 py-1.5 text-sm font-bold ${pathname === link.href ? "bg-ink text-cream" : "hover:bg-yellow-soft"}`}>{link.label}</Link>
            ))}
          </nav>
          {/* Only these pages show one board at a time. */}
          {(pathname === "/admin/questions" || pathname === "/admin/boards") && boards.length > 0 && (
            <label className="ml-auto flex items-center gap-2 text-sm font-bold">Exam board
              <select value={value.boardId} onChange={(event) => setBoardId(event.target.value)} className="rounded-xl border-2 border-ink bg-yellow-soft px-3 py-1.5 font-bold outline-none focus:border-orange">
                {boards.map((board) => <option key={board.id} value={board.id}>{board.name} ({boardStatus(board).toLowerCase()})</option>)}
              </select>
            </label>
          )}
        </div>
      </header>
      {error && <p role="alert" className="border-b-2 border-ink bg-orange-soft px-4 py-3 text-center text-sm font-semibold text-orange-dark">{error}</p>}
      {children}
    </Context.Provider>
  );
}
