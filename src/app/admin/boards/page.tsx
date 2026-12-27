"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { boardStatus, useAdminBoards, type AdminBoard } from "@/components/admin/AdminShell";
import { SUBJECTS } from "@/data/topics/registry";
import { authorizedFetch } from "@/lib/adminFetch";
import { DEFAULT_BOARD, boardPath } from "@/lib/boardTopics";

const fieldClass = "mt-1 w-full rounded-xl border-2 border-ink bg-card p-2.5 font-normal outline-none focus:border-orange";
const alertClass = "mt-4 rounded-xl border-2 border-ink bg-orange-soft p-3 text-sm font-semibold text-orange-dark";
/** Topics with fewer published questions than this are pointed out. */
const FEW_QUESTIONS = 10;

async function send(url: string, method: string, body: unknown): Promise<string> {
  try {
    const response = await authorizedFetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (response.ok) return "";
    return (await response.json()).error || "That could not be saved.";
  } catch (caught) {
    return caught instanceof Error ? caught.message : "That could not be saved.";
  }
}

export default function ExamBoardsPage() {
  const { boards, board, setBoardId, reload } = useAdminBoards();
  const [adding, setAdding] = useState(false);
  return (
    <main className="min-h-screen bg-cream px-4 py-8 text-ink sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-bold">Exam boards</h1>
            <p className="mt-2 max-w-2xl text-ink-soft">Each question is kept once and can be on several boards. Students see a board only when one of its courses is shown.</p>
          </div>
          <button type="button" aria-expanded={adding} onClick={() => setAdding((value) => !value)} className="sm-btn bg-orange px-5 py-3 text-ink">{adding ? "Close" : "Add exam board"}</button>
        </div>
        {adding && <AddBoard onAdded={async (id) => { setAdding(false); await reload(); setBoardId(id); }} />}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {boards.map((item) => (
            <button key={item.id} type="button" aria-pressed={item.id === board?.id} onClick={() => setBoardId(item.id)} className={`sm-panel-sm p-4 text-left ${item.id === board?.id ? "!bg-yellow-soft" : ""}`}>
              <span className="flex items-center justify-between gap-2"><span className="font-display text-xl font-bold">{item.name}</span><span className={`rounded-md border-2 border-ink px-2 py-0.5 text-xs font-bold ${item.combinedPublished || item.triplePublished ? "bg-moss-soft text-moss-dark" : "bg-cream-soft"}`}>{boardStatus(item)}</span></span>
              <span className="mt-2 block text-sm text-ink-soft">{item.topics.length} topics, {item.topics.reduce((total, topic) => total + topic.triple, 0)} published questions</span>
            </button>
          ))}
        </div>
        {board && <BoardDetails key={board.id} board={board} reload={reload} />}
      </div>
    </main>
  );
}

function AddBoard({ onAdded }: { onAdded: (id: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await authorizedFetch("/api/admin/boards", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, code }) });
      const body = await response.json();
      if (response.ok) await onAdded(body.id);
      else setError(body.error || "The exam board could not be added.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The exam board could not be added.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <form onSubmit={(event) => void save(event)} className="sm-panel mt-6 p-5">
      <h2 className="font-display text-xl font-bold">Add an exam board</h2>
      <p className="mt-1 text-sm text-ink-soft">It starts empty and hidden from students. Next, you upload its topics.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-bold">Name<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="OCR Gateway" maxLength={60} className={fieldClass} /></label>
        <label className="text-sm font-bold">Short code<input required value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="OCR" maxLength={6} className={fieldClass} />
          <span className="mt-1 block text-xs font-normal text-ink-soft">2 to 6 letters. It goes at the front of this board&apos;s own question IDs, such as {code || "OCR"}-BIO-T01-Q001, and can&apos;t be changed later.</span>
        </label>
      </div>
      {error && <p role="alert" className={alertClass}>{error}</p>}
      <button disabled={saving} className="sm-btn mt-4 bg-orange px-5 py-2.5 text-ink disabled:opacity-40">{saving ? "Adding…" : "Add exam board"}</button>
    </form>
  );
}

function BoardDetails({ board, reload }: { board: AdminBoard; reload: () => Promise<void> }) {
  const [error, setError] = useState("");
  const isAqa = board.id === DEFAULT_BOARD;
  const courses = [
    { key: "combinedPublished", label: "Combined Science", live: board.combinedPublished, topics: board.topics.filter((topic) => !topic.separateOnly), count: "combined" },
    { key: "triplePublished", label: "Triple Science", live: board.triplePublished, topics: board.topics, count: "triple" },
  ] as const;

  async function toggle(course: (typeof courses)[number]) {
    const empty = course.topics.filter((topic) => !topic[course.count]).length;
    const question = course.live
      ? `Hide ${board.name} ${course.label}? Students who take it will stop seeing its questions. Their progress is kept.`
      : `Show ${board.name} ${course.label} to every student now?${empty ? ` ${empty} topic${empty === 1 ? " has" : "s have"} no published questions.` : ""}`;
    if (!window.confirm(question)) return;
    setError(await send(`/api/admin/boards/${board.id}`, "PATCH", { [course.key]: !course.live }));
    await reload();
  }

  return (
    <>
      <section className="sm-panel mt-6 p-5" aria-labelledby="who-sees">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="who-sees" className="font-display text-xl font-bold">What students can see on {board.name}</h2>
          {board.topics.length > 0 && <p className="text-sm font-bold">Look through it as a student: {SUBJECTS.map((subject, index) => <span key={subject.id}>{index > 0 && ", "}<Link href={boardPath(board.id, `/${subject.id}`)} className="text-orange-dark underline">{subject.name}</Link></span>)}</p>}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {courses.map((course) => (
            <div key={course.key} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-ink bg-card p-4">
              <div>
                <p className="font-display text-lg font-bold">{course.label}</p>
                <p className="text-sm text-ink-soft">{course.live ? "Shown to students" : "Hidden from students"} · {course.topics.reduce((total, topic) => total + topic[course.count], 0)} published questions</p>
              </div>
              {!isAqa && <button type="button" onClick={() => void toggle(course)} className={`sm-btn px-4 py-2 text-sm text-ink ${course.live ? "bg-card" : "bg-moss"}`}>{course.live ? "Hide" : "Show to students"}</button>}
            </div>
          ))}
        </div>
        {error && <p role="alert" className={alertClass}>{error}</p>}
      </section>

      <BoardWorkbook board={board} reload={reload} />

      <section className="sm-panel mt-6 p-5" aria-labelledby="topics">
        <h2 id="topics" className="font-display text-xl font-bold">Topics</h2>
        <p className="mt-1 text-sm text-ink-soft">Published questions in each topic. Topics with fewer than {FEW_QUESTIONS} are marked.</p>
        {!board.topics.length && <p className="mt-4 rounded-xl border-2 border-dashed border-ink/40 bg-cream-soft p-5 text-sm font-semibold">This board has no topics yet. Upload its topic list above.</p>}
        <div className="mt-4 grid gap-6 lg:grid-cols-3">
          {board.topics.length > 0 && SUBJECTS.map((subject) => (
            <div key={subject.id} className="min-w-0">
              <h3 className="font-display text-lg font-bold">{subject.name}</h3>
              <table className="mt-2 w-full text-left text-sm">
                <thead><tr className="border-b-2 border-ink text-xs"><th className="py-1.5 pr-2">Topic</th><th className="px-2 text-right">Combined</th><th className="px-2 text-right">Triple</th><th className="pl-2 text-right">Draft</th></tr></thead>
                <tbody>{board.topics.filter((topic) => topic.subject === subject.id).map((topic) => (
                  <tr key={topic.id} className={`border-b border-ink/10 ${topic.triple < FEW_QUESTIONS ? "bg-orange-soft" : ""}`}>
                    <td className="py-1.5 pr-2 font-semibold">{topic.number}. {topic.name}{topic.triple < FEW_QUESTIONS && <span className="sr-only"> (few questions)</span>}</td>
                    <td className="px-2 text-right tabular-nums">{topic.separateOnly ? <span title="Triple only topic">–</span> : topic.combined}</td>
                    <td className="px-2 text-right tabular-nums">{topic.triple}</td>
                    <td className="pl-2 text-right tabular-nums">{topic.draft}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

interface CheckResult {
  errors: string[];
  summary: { topics: number; newTopics: number; subtopics: number; questions: number; newPlacements: number };
}

/** Topics and placements as one spreadsheet: download, edit, upload. */
function BoardWorkbook({ board, reload }: { board: AdminBoard; reload: () => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null);
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [publishNew, setPublishNew] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const url = `/api/admin/boards/${board.id}/workbook`;

  async function download() {
    setBusy("Making the spreadsheet…");
    setError("");
    try {
      const response = await authorizedFetch(url);
      if (!response.ok) { setError((await response.json()).error || "The spreadsheet could not be made."); return; }
      const address = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = address;
      link.download = `brainsoma-${board.id}-topics-and-questions.xlsx`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(address), 10_000);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The spreadsheet could not be made.");
    } finally {
      setBusy("");
    }
  }

  async function upload(chosen: File, save: boolean) {
    setBusy(save ? "Saving…" : "Checking the spreadsheet…");
    setError("");
    setMessage("");
    try {
      const body = new FormData();
      body.append("file", chosen);
      body.append("save", String(save));
      body.append("publishNew", String(publishNew));
      const response = await authorizedFetch(url, { method: "POST", body });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "The spreadsheet could not be read."); return; }
      if (!save) { setFile(chosen); setCheck(result as CheckResult); return; }
      setMessage(`Saved ${result.summary.topics} topics and ${result.summary.questions} questions on ${board.name}.`);
      setFile(null);
      setCheck(null);
      if (input.current) input.current.value = "";
      await reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The spreadsheet could not be read.");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="sm-panel mt-6 p-5" aria-labelledby="board-workbook">
      <h2 id="board-workbook" className="font-display text-xl font-bold">Topics and shared questions</h2>
      <p className="mt-1 max-w-3xl text-sm text-ink-soft">Download the spreadsheet, change it, then upload it here. The Topics sheet lists this board&apos;s topics and subtopics. The Questions sheet says where questions already in the bank go on {board.name}. To add newly written questions, use <Link href="/admin/questions/upload" className="font-bold text-orange-dark underline">Import</Link>.</p>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <button type="button" disabled={Boolean(busy)} onClick={() => void download()} className="sm-btn bg-card px-5 py-2.5 text-sm text-ink disabled:opacity-40">Download spreadsheet</button>
        <label className="text-sm font-bold">Upload spreadsheet (.xlsx)
          <input ref={input} type="file" accept=".xlsx" disabled={Boolean(busy)} onChange={(event) => { const chosen = event.target.files?.[0]; setCheck(null); if (chosen) void upload(chosen, false); }} className="mt-1 block rounded-xl border-2 border-ink bg-card p-2 text-sm font-normal" />
        </label>
      </div>
      {busy && <p className="mt-4 text-sm font-semibold text-ink-soft">{busy}</p>}
      {error && <p role="alert" className={alertClass}>{error}</p>}
      {message && <p role="status" className="mt-4 rounded-xl border-2 border-ink bg-moss-soft p-3 text-sm font-semibold text-moss-dark">{message}</p>}
      {check && file && (check.errors.length ? (
        <div className={alertClass}>
          <p>{check.errors.length} thing{check.errors.length === 1 ? "" : "s"} to fix in the spreadsheet. Nothing has been saved.</p>
          <ul className="mt-2 max-h-56 list-disc space-y-1 overflow-y-auto pl-5 font-normal">{check.errors.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border-2 border-ink bg-yellow-soft p-4 text-sm">
          <p className="font-bold">Ready to save on {board.name}: {check.summary.topics} topics ({check.summary.newTopics} new) and {check.summary.questions} questions ({check.summary.newPlacements} not on this board yet).</p>
          <p className="mt-1">Questions that are on {board.name} but not in this spreadsheet stay as they are.</p>
          <label className="mt-3 flex items-center gap-2 font-semibold"><input type="checkbox" checked={publishNew} onChange={(event) => setPublishNew(event.target.checked)} className="h-4 w-4" />Publish the added questions, instead of leaving them as drafts</label>
          <button type="button" disabled={Boolean(busy)} onClick={() => void upload(file, true)} className="sm-btn mt-3 bg-orange px-5 py-2.5 text-ink disabled:opacity-40">Save</button>
        </div>
      ))}
    </section>
  );
}
