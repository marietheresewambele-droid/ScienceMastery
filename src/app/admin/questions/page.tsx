"use client";

/* Client-side admin catalog data is fetched only after the session gate resolves. */
/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAdminBoards } from "@/components/admin/AdminShell";
import QuestionEditor, { SUBJECTS, type BankQuestion, type TaxonomyTopic } from "@/components/admin/QuestionEditor";
import Flashcard from "@/components/flashcard/Flashcard";
import { listNames } from "@/lib/boardTopics";
import { authorizedFetch } from "@/lib/adminFetch";
import {
  COMBINATIONS,
  COVERAGE_LABEL,
  COVERAGE_VALUES,
  LEGACY_TIER,
  TIER_LABEL,
  TIER_VALUES,
  reviewReasons,
  type Combination,
} from "@/lib/courseVisibility";
import type { MasteryQuestion } from "@/types/questions";

interface ListResponse {
  rows: BankQuestion[];
  total: number;
  page: number;
  pageSize: number;
  totals: { all: number; active: number; inactive: number };
}

interface CoverageRow extends Combination {
  total: number;
  subjects: Record<string, number>;
}

const NO_CHANGES = { qualification: "", tier: "", subtopic: "", active: "" };
const TIER_VALUE_MAP: Record<string, NonNullable<MasteryQuestion["tier"]>> = {
  "Foundation and Higher": "Both",
  "Foundation only": "Foundation",
  "Higher only": "Higher",
};

/** Adapts a catalog row to the shape the student flashcard expects, so previews match the live deck. */
function toFlashcardQuestion(row: BankQuestion): MasteryQuestion {
  return {
    id: row.id,
    subject: row.subject,
    topicSlug: row.topic_slug,
    topic: row.topic,
    topicNumber: row.topic_number,
    subtopic: row.subtopic,
    question: row.question,
    questionType: row.question_type || undefined,
    marks: row.marks,
    assessmentObjective: row.assessment_objective,
    modelAnswer: row.model_answer,
    markingPoints: row.model_answer.split(/\n+/).map((point) => point.trim()).filter(Boolean),
    tier: TIER_VALUE_MAP[row.tier],
    keyTerms: row.key_terms?.length ? row.key_terms : undefined,
  };
}

const fieldClass = "mt-1 w-full rounded-xl border-2 border-ink bg-card p-2.5 font-normal outline-none focus:border-orange";

export default function ManageQuestionsPage() {
  const { boards, boardId, board, reload: reloadBoards } = useAdminBoards();
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<BankQuestion | "new" | null>(null);
  const [actionError, setActionError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<BankQuestion | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [allTopics, setAllTopics] = useState<TaxonomyTopic[]>([]);
  const boardTopics = useMemo(() => allTopics.filter((topic) => topic.boardId === boardId), [allTopics, boardId]);
  const [coverage, setCoverage] = useState<CoverageRow[] | null>(null);
  const [coverageError, setCoverageError] = useState("");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [previewFlipped, setPreviewFlipped] = useState(false);
  const [studentView, setStudentView] = useState<Combination | null>(null);
  // A "deck" preview loads every matching question (all pages), so it can be browsed across subjects and topics.
  const [deckMode, setDeckMode] = useState<{ base: Record<string, string>; subject: string; topic: string } | null>(null);
  const [deck, setDeck] = useState<BankQuestion[] | null>(null);
  const [deckVersion, setDeckVersion] = useState(0);
  const [selected, setSelected] = useState<Map<string, BankQuestion>>(new Map());
  const [bulk, setBulk] = useState(NO_CHANGES);
  const [bulkMessage, setBulkMessage] = useState("");
  const [addTo, setAddTo] = useState({ topicId: "", subtopic: "" });
  // Topics and selections belong to one board, so switching board starts afresh.
  const [shownBoard, setShownBoard] = useState(boardId);
  if (shownBoard !== boardId) {
    setShownBoard(boardId);
    setFilters({});
    setPage(1);
    setData(null);
    setCoverage(null);
    setSelected(new Map());
    setStudentView(null);
    setDeckMode(null);
    setPreviewId(null);
  }
  // "Select all matching": bulk tagging applies to every question the current filters match, across all pages.
  const [allMatching, setAllMatching] = useState(false);
  useEffect(() => { setAllMatching(false); }, [filters, search]);

  const setFilter = (patch: Record<string, string>) => {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ board: boardId, page: String(page), pageSize: "50" });
      Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
      if (search.trim()) params.set("search", search.trim());
      const response = await authorizedFetch(`/api/admin/questions?${params.toString()}`);
      const body = await response.json();
      if (!response.ok) {
        setError(body.error || "Questions could not be loaded.");
        return;
      }
      setData(body as ListResponse);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Questions could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [filters, search, page, boardId]);

  useEffect(() => { void load(); }, [load]);

  const loadTaxonomy = useCallback(async () => {
    try {
      const response = await authorizedFetch("/api/admin/questions/taxonomy");
      if (response.ok) setAllTopics((await response.json()).topics as TaxonomyTopic[]);
    } catch { /* the editor falls back to typing a subtopic */ }
  }, []);
  useEffect(() => { void loadTaxonomy(); }, [loadTaxonomy]);

  const loadCoverage = useCallback(async () => {
    setCoverageError("");
    try {
      const response = await authorizedFetch(`/api/admin/questions/course-counts?board=${boardId}`);
      const body = await response.json();
      if (!response.ok) { setCoverageError(body.error || "Question counts could not be loaded."); return; }
      setCoverage(body.combinations as CoverageRow[]);
    } catch (caught) {
      setCoverageError(caught instanceof Error ? caught.message : "Question counts could not be loaded.");
    }
  }, [boardId]);
  useEffect(() => { void loadCoverage(); }, [loadCoverage]);

  const refreshAll = () => { void load(); void loadCoverage(); void loadTaxonomy(); void reloadBoards(); setDeckVersion((value) => value + 1); };

  useEffect(() => {
    if (!deckMode) { setDeck(null); return; }
    let cancelled = false;
    (async () => {
      const rows: BankQuestion[] = [];
      for (let pageNumber = 1; ; pageNumber += 1) {
        const params = new URLSearchParams({ board: boardId, page: String(pageNumber), pageSize: "100", ...deckMode.base });
        if (deckMode.subject) params.set("subject", deckMode.subject);
        if (deckMode.topic) params.set("topic", deckMode.topic);
        const response = await authorizedFetch(`/api/admin/questions?${params.toString()}`);
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "The preview could not be loaded.");
        rows.push(...(body.rows as BankQuestion[]));
        if (rows.length >= body.total || !body.rows.length) break;
      }
      if (!cancelled) {
        setDeck(rows);
        setPreviewFlipped(false);
        setPreviewId((current) => (current && rows.some((row) => row.id === current) ? current : rows[0]?.id ?? null));
      }
    })().catch((caught) => { if (!cancelled) { setDeck([]); setActionError(caught instanceof Error ? caught.message : "The preview could not be loaded."); } });
    return () => { cancelled = true; };
  }, [deckMode, deckVersion, boardId]);

  const filterTopic = boardTopics.find((topic) => topic.slug === filters.topic && (!filters.subject || topic.subject === filters.subject));

  async function toggleActive(row: BankQuestion) {
    setActionError("");
    try {
      const response = await authorizedFetch(`/api/admin/questions/${encodeURIComponent(row.id)}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !row.active, board: boardId }),
      });
      const body = await response.json();
      if (!response.ok) {
        setActionError(body.error || "The question status could not be changed.");
        return;
      }
      // If the change drops this card from the deck being previewed (e.g. unpublishing inside a
      // published-only view), step back to the previous card instead of restarting at card 1.
      const activeFilter = deckMode ? deckMode.base.active : filters.active;
      if (row.id === previewId && activeFilter === String(row.active)) {
        const neighbour = previewRows[previewIndex - 1] ?? previewRows[previewIndex + 1];
        setPreviewFlipped(false);
        setPreviewId(neighbour?.id ?? null);
      }
      refreshAll();
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "The question status could not be changed.");
    }
  }

  async function deleteQuestion(row: BankQuestion) {
    setDeleting(true);
    setDeleteError("");
    try {
      const response = await authorizedFetch(`/api/admin/questions/${encodeURIComponent(row.id)}`, { method: "DELETE" });
      const body = await response.json();
      if (!response.ok) {
        setDeleteError(body.error || "The flashcard could not be deleted.");
        return;
      }
      // Step the preview to a neighbouring card so deleting from the deck keeps the admin's place.
      if (row.id === previewId) {
        const neighbour = previewRows[previewIndex + 1] ?? previewRows[previewIndex - 1];
        setPreviewFlipped(false);
        setPreviewId(neighbour?.id ?? null);
      }
      setSelected((current) => {
        if (!current.has(row.id)) return current;
        const next = new Map(current);
        next.delete(row.id);
        return next;
      });
      setDeleteTarget(null);
      refreshAll();
    } catch (caught) {
      setDeleteError(caught instanceof Error ? caught.message : "The flashcard could not be deleted.");
    } finally {
      setDeleting(false);
    }
  }
  const askDelete = (row: BankQuestion) => { setDeleteError(""); setDeleteTarget(row); };

  const toggleSelected = (row: BankQuestion) => {
    setAllMatching(false);
    setSelected((current) => {
      const next = new Map(current);
      if (next.has(row.id)) next.delete(row.id); else next.set(row.id, row);
      return next;
    });
  };
  const pageSelected = !!data?.rows.length && data.rows.every((row) => selected.has(row.id));
  const togglePage = () => {
    setAllMatching(false);
    setSelected((current) => {
      const next = new Map(current);
      for (const row of data?.rows ?? []) { if (pageSelected) next.delete(row.id); else next.set(row.id, row); }
      return next;
    });
  };

  // Subtopics can only be reassigned within one topic.
  const selectedTopics = [...new Set([...selected.values()].map((row) => row.topic_id))];
  const bulkTopic = allMatching
    ? filterTopic
    : selectedTopics.length === 1 ? boardTopics.find((topic) => topic.id === selectedTopics[0]) : undefined;
  const targetTopic = allTopics.find((topic) => topic.id === addTo.topicId);
  const targetBoard = boards.find((item) => item.id === targetTopic?.boardId);
  const bulkCount = allMatching ? data?.total ?? 0 : selected.size;

  async function applyBulk() {
    if (allMatching && !window.confirm(`Change all ${bulkCount} matching questions, including those on other pages?`)) return;
    setBulkMessage("");
    setActionError("");
    try {
      const response = await authorizedFetch("/api/admin/questions/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ board: boardId, ...(allMatching ? { filters: { ...filters, ...(search.trim() ? { search: search.trim() } : {}) } } : { ids: [...selected.keys()] }), ...(addTo.topicId ? { addTo } : Object.fromEntries(Object.entries(bulk).filter(([, value]) => value))) }),
      });
      const body = await response.json();
      if (!response.ok) { setActionError(body.error || "The changes could not be made."); return; }
      setBulkMessage(addTo.topicId
        ? `Added ${body.updated} question${body.updated === 1 ? "" : "s"} to ${targetBoard?.name} as drafts.${body.skipped ? ` ${body.skipped} were already on it.` : ""}`
        : `Updated ${body.updated} question${body.updated === 1 ? "" : "s"}.`);
      setSelected(new Map());
      setAllMatching(false);
      setBulk(NO_CHANGES);
      setAddTo({ topicId: "", subtopic: "" });
      refreshAll();
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "The changes could not be made.");
    }
  }

  /** Student preview: what one course combination sees (published only), across every subject and topic. */
  function previewAsStudent(combination: Combination) {
    setStudentView(combination);
    setSearch("");
    setFilters({ course: combination.pathway, level: combination.tier, active: "true" });
    setPage(1);
    setPreviewFlipped(false);
    setDeckMode({ base: { course: combination.pathway, level: combination.tier, active: "true" }, subject: "", topic: "" });
  }
  function clearStudentView() {
    setStudentView(null);
    setFilters({});
    setPage(1);
  }
  function openFilteredDeck() {
    setStudentView(null);
    setPreviewFlipped(false);
    setDeckMode({
      base: Object.fromEntries(Object.entries({ ...filters, ...(search.trim() ? { search: search.trim() } : {}) }).filter(([key, value]) => value && key !== "subject" && key !== "topic")),
      subject: filters.subject || "",
      topic: filters.topic || "",
    });
  }
  function closePreview() {
    setPreviewId(null);
    setDeckMode(null);
  }

  const previewRows = deckMode ? deck ?? [] : data?.rows ?? [];
  const previewIndex = previewId ? previewRows.findIndex((row) => row.id === previewId) : -1;
  const previewRow = previewIndex >= 0 ? previewRows[previewIndex] : undefined;
  function stepPreview(direction: 1 | -1) {
    const next = previewRows[previewIndex + direction];
    if (next) { setPreviewFlipped(false); setPreviewId(next.id); }
  }
  const deckTopic = deckMode ? boardTopics.find((topic) => topic.slug === deckMode.topic && (!deckMode.subject || topic.subject === deckMode.subject)) : undefined;

  const moreFilters = Boolean(filters.subtopic || filters.course || filters.level || filters.needsReview);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <main className="min-h-screen bg-cream px-4 py-8 text-ink sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-bold">{board ? `${board.name} questions` : "Questions"}</h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={openFilteredDeck} disabled={!data?.rows.length} className="sm-btn bg-card px-5 py-3 text-ink disabled:opacity-40">Preview flashcards</button>
            <button onClick={() => setEditing("new")} className="sm-btn bg-orange px-5 py-3 text-ink">Add question</button>
          </div>
        </div>

        <details className="sm-panel mt-4 p-5">
          <summary className="cursor-pointer font-display text-lg font-bold">How many questions each course has</summary>
          <p className="mt-2 text-xs font-semibold text-ink-soft">Published questions only. Higher students also get everything Foundation students get.</p>
          {coverageError && <p role="alert" className="mt-3 text-sm font-semibold text-orange-dark">{coverageError}</p>}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead><tr className="border-b-2 border-ink">{["Course", "Published", "Biology", "Chemistry", "Physics", ""].map((label) => <th key={label} className="px-3 py-2 font-bold">{label}</th>)}</tr></thead>
              <tbody>
                {COMBINATIONS.map((combination) => {
                  const row = coverage?.find((entry) => entry.label === combination.label);
                  const active = studentView?.label === combination.label;
                  return <tr key={combination.label} className={`border-b border-ink/10 ${active ? "bg-yellow-soft" : ""}`}>
                    <td className="px-3 py-2 font-bold">{combination.label}</td>
                    <td className="px-3 py-2 font-display text-lg font-bold">{row ? row.total : "…"}</td>
                    {SUBJECTS.map((subject) => <td key={subject} className="px-3 py-2">{row ? row.subjects[subject] : "…"}</td>)}
                    <td className="px-3 py-2 text-right"><button onClick={() => previewAsStudent(combination)} className="rounded-md border-2 border-ink bg-card px-3 py-1 text-xs font-bold hover:bg-yellow-soft">Preview as student</button></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
          {studentView && <p className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border-2 border-ink bg-yellow-soft p-3 text-sm font-semibold">
            Showing what a {studentView.label} student sees (published only).
            <button onClick={clearStudentView} className="rounded-md border-2 border-ink bg-card px-3 py-1 text-xs font-bold">Exit student preview</button>
          </p>}
        </details>

        <section className="sm-panel mt-6 p-5" aria-label="Filters">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="text-sm font-bold sm:col-span-2">Search
              <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search the bank" className={fieldClass} />
            </label>
            <label className="text-sm font-bold">Subject
              <select value={filters.subject || ""} onChange={(event) => setFilter({ subject: event.target.value, topic: "", subtopic: "" })} className={fieldClass}>
                <option value="">All</option>
                {SUBJECTS.map((subject) => <option key={subject} value={subject}>{subject[0].toUpperCase() + subject.slice(1)}</option>)}
              </select>
            </label>
            <label className="text-sm font-bold">Topic
              <select value={filters.topic || ""} onChange={(event) => setFilter({ topic: event.target.value, subtopic: "" })} className={fieldClass}>
                <option value="">All</option>
                {boardTopics.filter((topic) => !filters.subject || topic.subject === filters.subject).map((topic) => <option key={topic.id} value={topic.slug}>{filters.subject ? "" : `${topic.subject[0].toUpperCase()}${topic.subject.slice(1, 4)} · `}T{topic.number} {topic.name}</option>)}
              </select>
            </label>
            <label className="text-sm font-bold">Status
              <select value={filters.active || ""} onChange={(event) => { setStudentView(null); setFilter({ active: event.target.value }); }} className={fieldClass}>
                <option value="">All</option>
                <option value="true">Published</option>
                <option value="false">Draft</option>
              </select>
            </label>
          </div>
          <details className="mt-3" open={moreFilters || undefined}>
            <summary className="cursor-pointer text-sm font-bold text-orange-dark">More filters</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <label className="text-sm font-bold">Subtopic
                <select value={filters.subtopic || ""} disabled={!filterTopic} onChange={(event) => setFilter({ subtopic: event.target.value })} className={`${fieldClass} disabled:opacity-40`}>
                  <option value="">All</option>
                  {(filterTopic?.subtopics ?? []).map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </label>
              <label className="text-sm font-bold">Course
                <select value={filters.course || ""} onChange={(event) => { setStudentView(null); setFilter({ course: event.target.value }); }} className={fieldClass}>
                  <option value="">All</option>
                  <option value="combined">Combined Science</option>
                  <option value="triple">Separate Science (Triple)</option>
                </select>
              </label>
              <label className="text-sm font-bold">Tier
                <select value={filters.level || ""} onChange={(event) => { setStudentView(null); setFilter({ level: event.target.value }); }} className={fieldClass}>
                  <option value="">All</option>
                  <option value="Foundation">Foundation</option>
                  <option value="Higher">Higher</option>
                </select>
              </label>
              <label className="flex items-end gap-2 pb-3 text-sm font-bold sm:col-span-2">
                <input type="checkbox" checked={filters.needsReview === "true"} onChange={(event) => setFilter({ needsReview: event.target.checked ? "true" : "" })} className="h-4 w-4 accent-[color:var(--color-orange)]" />
                Needs review (course or tier tag missing or invalid)
              </label>
            </div>
            <p className="mt-3 text-xs text-ink-soft">Course and Tier filter by what students on that course see: Triple sees every question, Combined skips &ldquo;Separate only&rdquo;, and Foundation skips &ldquo;Higher only&rdquo;.</p>
          </details>
        </section>

        {data && <div className="mt-5 flex flex-wrap gap-3 text-sm font-bold">
          {([["", "total", data.totals.all, "bg-card"], ["true", "published", data.totals.active, "bg-moss-soft text-moss-dark"], ["false", "draft", data.totals.inactive, "bg-cream-soft text-ink-soft"]] as const).map(([value, label, number, tone]) => (
            <button key={label} type="button" aria-pressed={(filters.active || "") === value} onClick={() => { setStudentView(null); setFilter({ active: value }); }} className={`rounded-md border-2 border-ink px-3 py-1 ${tone} ${(filters.active || "") === value ? "ring-2 ring-orange" : ""}`}>{number} {label}</button>
          ))}
        </div>}

        {data && data.total > 0 && !allMatching && (
          <p className="mt-3 text-sm font-semibold text-ink-soft">
            Tick rows to change them together, or{" "}
            <button type="button" onClick={() => { setSelected(new Map()); setAllMatching(true); }} className="font-bold text-orange-dark underline">select all {data.total} matching the filters</button>
            {" "}(every page) to change them in one go.
          </p>
        )}

        {(selected.size > 0 || allMatching) && <section className="sticky top-2 z-30 mt-4 rounded-2xl border-2 border-ink bg-yellow-soft p-4 shadow-[4px_4px_0_0_var(--color-ink)]" aria-label="Change selected questions">
          <div className="flex flex-wrap items-end gap-3">
            <p className="font-display text-lg font-bold">{allMatching ? `All ${bulkCount} matching` : `${selected.size} selected`}</p>
            <label className="text-xs font-bold">Coverage
              <select value={bulk.qualification} onChange={(event) => setBulk({ ...bulk, qualification: event.target.value })} className={`${fieldClass} !mt-0.5 !p-2`}>
                <option value="">No change</option>
                {COVERAGE_VALUES.map((value) => <option key={value} value={value}>{COVERAGE_LABEL[value]}</option>)}
              </select>
            </label>
            <label className="text-xs font-bold">Tier
              <select value={bulk.tier} onChange={(event) => setBulk({ ...bulk, tier: event.target.value })} className={`${fieldClass} !mt-0.5 !p-2`}>
                <option value="">No change</option>
                {TIER_VALUES.map((value) => <option key={value} value={value}>{TIER_LABEL[value]}</option>)}
              </select>
            </label>
            <label className="text-xs font-bold">Subtopic
              <select value={bulk.subtopic} disabled={!bulkTopic} onChange={(event) => setBulk({ ...bulk, subtopic: event.target.value })} title={bulkTopic ? "" : "Select questions from a single topic to move subtopic"} className={`${fieldClass} !mt-0.5 !p-2 disabled:opacity-40`}>
                <option value="">No change</option>
                {(bulkTopic?.subtopics ?? []).map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            <label className="text-xs font-bold">Status
              <select value={bulk.active} onChange={(event) => setBulk({ ...bulk, active: event.target.value })} className={`${fieldClass} !mt-0.5 !p-2`}>
                <option value="">No change</option>
                <option value="true">Published</option>
                <option value="false">Draft</option>
              </select>
            </label>
            {boards.length > 1 && <label className="text-xs font-bold">Or add to another board
              <select value={addTo.topicId} onChange={(event) => { setAddTo({ topicId: event.target.value, subtopic: "" }); setBulk(NO_CHANGES); }} className={`${fieldClass} !mt-0.5 !p-2`}>
                <option value="">No</option>
                {boards.filter((item) => item.id !== boardId).map((item) => <optgroup key={item.id} label={item.name}>
                  {allTopics.filter((topic) => topic.boardId === item.id).map((topic) => <option key={topic.id} value={topic.id}>{topic.subject[0].toUpperCase()}{topic.subject.slice(1, 4)} · {topic.number} {topic.name}</option>)}
                </optgroup>)}
              </select>
            </label>}
            {targetTopic && <label className="text-xs font-bold">{targetBoard?.name} subtopic
              <select value={addTo.subtopic} onChange={(event) => setAddTo({ ...addTo, subtopic: event.target.value })} className={`${fieldClass} !mt-0.5 !p-2`}>
                <option value="">Choose…</option>
                {targetTopic.subtopics.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>}
            <button onClick={() => void applyBulk()} disabled={addTo.topicId ? !addTo.subtopic : !Object.values(bulk).some(Boolean)} className="sm-btn bg-orange px-5 py-2 text-sm text-ink disabled:opacity-40">Apply to {bulkCount}</button>
            <button onClick={() => { setSelected(new Map()); setAllMatching(false); }} className="rounded-xl border-2 border-ink bg-card px-4 py-2 text-sm font-bold">Clear selection</button>
          </div>
          {!bulkTopic && <p className="mt-2 text-xs font-semibold text-ink-soft">Subtopic can be changed only when every selected question is in the same topic.</p>}
        </section>}
        {bulkMessage && <p role="status" className="mt-4 rounded-xl border-2 border-ink bg-moss-soft p-3 text-sm font-semibold text-moss-dark">{bulkMessage}</p>}

        {loading && <p className="mt-6 text-sm font-semibold text-ink-soft">Loading questions…</p>}
        {error && <p role="alert" className="mt-6 rounded-xl border-2 border-ink bg-orange-soft p-3 text-sm font-semibold text-orange-dark">{error}</p>}
        {actionError && <p role="alert" className="mt-4 rounded-xl border-2 border-ink bg-orange-soft p-3 text-sm font-semibold text-orange-dark">{actionError}</p>}

        {data && !loading && <>
          <div className="mt-6 overflow-x-auto rounded-xl border-2 border-ink">
            <table className="w-full min-w-[1020px] text-left text-sm">
              <thead className="bg-ink text-cream"><tr>
                <th className="px-3 py-2"><input type="checkbox" aria-label="Select all on this page" checked={pageSelected} onChange={togglePage} className="h-4 w-4" /></th>
                {["ID", "Question", "Topic", "Coverage", "Tier", "Status", "Actions"].map((label) => <th key={label} className="px-3 py-2">{label}</th>)}
              </tr></thead>
              <tbody>
                {data.rows.map((row) => {
                  const reasons = reviewReasons(row);
                  const legacy = row.tier === LEGACY_TIER;
                  return <tr key={row.id} className={`border-t-2 border-ink/10 align-top ${selected.has(row.id) ? "bg-yellow-soft/60" : ""}`}>
                    <td className="px-3 py-2"><input type="checkbox" aria-label={`Select ${row.id}`} checked={selected.has(row.id)} onChange={() => toggleSelected(row)} className="h-4 w-4" /></td>
                    <td className="px-3 py-2 font-bold">{row.id}</td>
                    <td className="max-w-sm px-3 py-2">{row.question}</td>
                    <td className="px-3 py-2 text-xs"><span className="font-bold capitalize">{row.subject}</span> · {row.topic_number} {row.topic}<br />{row.subtopic}{row.placements.length > 1 && <span className="mt-1 block text-ink-soft">Also on {listNames(row.placements.filter((item) => item.board_id !== boardId).map((item) => boards.find((entry) => entry.id === item.board_id)?.name ?? item.board_id))}</span>}</td>
                    <td className="px-3 py-2">{COVERAGE_LABEL[row.qualification] ?? <Flag text={row.qualification || "Missing"} />}</td>
                    <td className="px-3 py-2">{TIER_LABEL[row.tier] ?? <Flag text={row.tier || "Missing"} />}{legacy && <Flag text="Needs review" />}</td>
                    <td className="px-3 py-2"><span className={`rounded-md border-2 border-ink px-2 py-0.5 text-xs font-bold ${row.active ? "bg-moss-soft text-moss-dark" : "bg-cream-soft text-ink-soft"}`}>{row.active ? "Published" : "Draft"}</span>{reasons.length > 0 && <Flag text="Needs review" />}</td>
                    <td className="px-3 py-2"><div className="flex gap-2">
                      <button onClick={() => { setPreviewFlipped(false); setPreviewId(row.id); }} className="rounded-md border-2 border-ink bg-card px-2 py-1 text-xs font-bold">Preview</button>
                      <button onClick={() => setEditing(row)} className="rounded-md border-2 border-ink bg-card px-2 py-1 text-xs font-bold">Edit</button>
                      <button onClick={() => void toggleActive(row)} className="rounded-md border-2 border-ink bg-card px-2 py-1 text-xs font-bold">{row.active ? "Unpublish" : "Publish"}</button>
                      <button onClick={() => askDelete(row)} className="rounded-md border-2 border-ink bg-card px-2 py-1 text-xs font-bold text-orange-dark hover:bg-orange-soft">Delete</button>
                    </div></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
          {!data.rows.length && <p className="mt-5 rounded-xl border-2 border-ink bg-card p-5 text-sm text-ink-soft">No questions match these filters.</p>}
          <div className="mt-4 flex items-center justify-between text-sm font-bold">
            <button onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1} className="rounded-md border-2 border-ink bg-card px-3 py-1.5 disabled:opacity-40">Previous</button>
            <span>Page {page} of {pages} · {data.total} matching</span>
            <button onClick={() => setPage((value) => Math.min(pages, value + 1))} disabled={page >= pages} className="rounded-md border-2 border-ink bg-card px-3 py-1.5 disabled:opacity-40">Next</button>
          </div>
        </>}

        {(previewRow || deckMode) && <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/60 p-4">
          <section role="dialog" aria-modal="true" aria-label="Flashcard preview" className="w-full max-w-3xl py-6">
            {deckMode && (
              <div className="mb-3 flex flex-wrap items-end gap-3 rounded-2xl border-2 border-ink bg-yellow-soft p-3">
                <label className="text-xs font-bold">Subject
                  <select value={deckMode.subject} onChange={(event) => setDeckMode({ ...deckMode, subject: event.target.value, topic: "" })} className={`${fieldClass} !mt-0.5 !p-2`}>
                    <option value="">All subjects</option>
                    {SUBJECTS.map((subject) => <option key={subject} value={subject}>{subject[0].toUpperCase() + subject.slice(1)}</option>)}
                  </select>
                </label>
                <label className="text-xs font-bold">Topic
                  <select value={deckMode.topic} onChange={(event) => setDeckMode({ ...deckMode, topic: event.target.value })} className={`${fieldClass} !mt-0.5 !p-2`}>
                    <option value="">All topics</option>
                    {boardTopics.filter((topic) => !deckMode.subject || topic.subject === deckMode.subject).map((topic) => <option key={topic.id} value={topic.slug}>{deckMode.subject ? "" : `${topic.subject[0].toUpperCase()}${topic.subject.slice(1, 4)} · `}T{topic.number} {topic.name}</option>)}
                  </select>
                </label>
                <label className="text-xs font-bold">Jump to subtopic
                  <select value="" disabled={!deckTopic} onChange={(event) => { const hit = previewRows.find((row) => row.topic_slug === deckTopic?.slug && row.subtopic === event.target.value); if (hit) { setPreviewFlipped(false); setPreviewId(hit.id); } }} className={`${fieldClass} !mt-0.5 !p-2 disabled:opacity-40`}>
                    <option value="">{deckTopic ? "Choose…" : "Pick a topic first"}</option>
                    {(deckTopic?.subtopics ?? []).filter((name) => previewRows.some((row) => row.topic_slug === deckTopic?.slug && row.subtopic === name)).map((name) => <option key={name} value={name}>{name}</option>)}
                  </select>
                </label>
                <p className="pb-2 text-xs font-semibold text-ink-soft">{deck === null ? "Loading every question…" : `${deck.length} question${deck.length === 1 ? "" : "s"} in this view`}</p>
              </div>
            )}
            {deckMode && !previewRow && (
              <div className="rounded-2xl border-2 border-ink bg-card p-8 text-center font-semibold text-ink-soft">
                {deck === null ? "Loading questions…" : "No questions match this view."}
                <div className="mt-4"><button onClick={closePreview} className="rounded-xl border-2 border-ink bg-card px-4 py-1.5 text-sm font-bold">Close</button></div>
              </div>
            )}
            {previewRow && <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-card p-3">
              <div className="text-sm font-bold">
                {studentView && <span className="mr-2 rounded-md border-2 border-ink bg-yellow px-2 py-0.5 text-xs">Student view: {studentView.label}</span>}
                <span className="capitalize">{previewRow.subject}</span> · {previewRow.id} · card {previewIndex + 1} of {previewRows.length}
                <span className={`ml-2 rounded-md border-2 border-ink px-2 py-0.5 text-xs ${previewRow.active ? "bg-moss-soft text-moss-dark" : "bg-cream-soft text-ink-soft"}`}>{previewRow.active ? "Published · live" : "Draft · hidden from students"}</span>
              </div>
              <button onClick={closePreview} className="rounded-xl border-2 border-ink bg-card px-4 py-1.5 text-sm font-bold">Close</button>
            </div>
            <Flashcard
              key={previewRow.id + previewRow.question + previewRow.model_answer}
              question={toFlashcardQuestion(previewRow)}
              flipped={previewFlipped}
              onFlip={() => setPreviewFlipped((value) => !value)}
              isExam={false}
              bookmarked={false}
              onToggleBookmark={() => {}}
              hintLevel={0}
              onHintLevelChange={() => {}}
              onRate={() => {}}
              readOnly
            />
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink bg-card p-3">
              <button onClick={() => stepPreview(-1)} disabled={previewIndex <= 0} className="rounded-xl border-2 border-ink bg-card px-4 py-2 text-sm font-bold disabled:opacity-40">← Previous</button>
              <button onClick={() => setPreviewFlipped((value) => !value)} className="rounded-xl border-2 border-ink bg-ink px-4 py-2 text-sm font-bold text-cream">{previewFlipped ? "Show question" : "Show answer"}</button>
              <button onClick={() => stepPreview(1)} disabled={previewIndex >= previewRows.length - 1} className="rounded-xl border-2 border-ink bg-card px-4 py-2 text-sm font-bold disabled:opacity-40">Next →</button>
              <span className="mx-1 hidden h-6 border-l-2 border-ink/20 sm:block" />
              <button onClick={() => setEditing(previewRow)} className="rounded-xl border-2 border-ink bg-yellow px-4 py-2 text-sm font-bold">Edit this card</button>
              <button onClick={() => void toggleActive(previewRow)} className="rounded-xl border-2 border-ink bg-orange px-4 py-2 text-sm font-bold text-ink">{previewRow.active ? "Unpublish (make draft)" : "Publish"}</button>
              <button onClick={() => askDelete(previewRow)} className="rounded-xl border-2 border-ink bg-card px-4 py-2 text-sm font-bold text-orange-dark hover:bg-orange-soft">Delete card</button>
            </div>
            {actionError && <p role="alert" className="mt-3 rounded-xl border-2 border-ink bg-orange-soft p-3 text-sm font-semibold text-orange-dark">{actionError}</p>}
            </>}
          </section>
        </div>}

        {deleteTarget && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/50 p-4">
          <section role="alertdialog" aria-modal="true" aria-labelledby="delete-question-title" aria-describedby="delete-question-body" className="sm-panel w-full max-w-md p-6">
            <h2 id="delete-question-title" className="font-display text-2xl font-bold">Delete {deleteTarget.id}?</h2>
            <div id="delete-question-body" className="mt-3 space-y-3 text-sm">
              <p className="rounded-xl border-2 border-ink/20 bg-cream-soft p-3 font-semibold">{deleteTarget.question}</p>
              <p className="font-semibold text-ink-soft">This permanently removes the question{deleteTarget.placements.length > 1 ? ` from every exam board it is on (${listNames(deleteTarget.placements.map((item) => boards.find((entry) => entry.id === item.board_id)?.name ?? item.board_id))})` : ""}. Students who studied it keep their activity history, but their progress and bookmarks for this card are removed. It can&apos;t be undone. To only hide it from students, unpublish it instead.</p>
            </div>
            {deleteError && <p role="alert" className="mt-3 rounded-xl border-2 border-ink bg-orange-soft p-3 text-sm font-semibold text-orange-dark">{deleteError}</p>}
            <div className="mt-5 flex flex-wrap gap-3">
              <button onClick={() => void deleteQuestion(deleteTarget)} disabled={deleting} className="sm-btn bg-orange px-5 py-2.5 text-ink disabled:opacity-40">{deleting ? "Deleting…" : "Delete flashcard"}</button>
              <button onClick={() => setDeleteTarget(null)} disabled={deleting} className="rounded-xl border-2 border-ink bg-card px-5 py-2.5 font-bold disabled:opacity-40">Cancel</button>
            </div>
          </section>
        </div>}

        {editing && <QuestionEditor
          question={editing === "new" ? null : editing}
          boardId={boardId}
          boards={boards}
          taxonomy={allTopics}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); refreshAll(); }}
        />}
      </div>
    </main>
  );
}

function Flag({ text }: { text: string }) {
  return <span className="ml-1 rounded-md border-2 border-ink bg-orange-soft px-1.5 py-0.5 text-[11px] font-bold text-orange-dark">{text}</span>;
}
