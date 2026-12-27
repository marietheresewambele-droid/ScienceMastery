"use client";

import { useState } from "react";
import RichText, { splitRichText } from "@/components/flashcard/RichText";
import { authorizedFetch } from "@/lib/adminFetch";
import { COMBINATIONS, COVERAGE_VALUES, LEGACY_TIER, TIER_VALUES, toggleCombination, visibleTo } from "@/lib/courseVisibility";
import { imageFiles, pastedImage, prepareImageForUpload } from "@/lib/pastedImage";
import type { Subject } from "@/types/questions";

type AssessmentObjective = "AO1" | "AO2" | "AO3";

export interface QuestionPlacement {
  board_id: string;
  topic_id: string;
  subtopic: string;
  qualification: string;
  tier: string;
  specification_reference: string | null;
  active: boolean;
}

/** A row of the public.board_question_bank view: a question as it appears on one board. */
export interface BankQuestion extends QuestionPlacement {
  id: string;
  legacy_id: string | null;
  subject: Subject;
  topic_number: number;
  topic: string;
  topic_slug: string;
  question: string;
  model_answer: string;
  marks: number;
  assessment_objective: AssessmentObjective;
  grade: string | null;
  question_type: string | null;
  key_terms: string[];
  source_notes: string | null;
  created_at: string;
  /** Every board this question is on, this one included. */
  placements: QuestionPlacement[];
}

export interface TaxonomyTopic {
  id: string;
  boardId: string;
  subject: string;
  number: number;
  name: string;
  slug: string;
  subtopics: string[];
  nextNumber: number;
}

interface QuestionForm {
  question: string;
  modelAnswer: string;
  marks: number;
  assessmentObjective: AssessmentObjective;
  grade: string;
  questionType: string;
  keyTerms: string;
  legacyId: string;
  sourceNotes: string;
}

interface PlacementForm {
  boardId: string;
  subject: string;
  topicId: string;
  subtopic: string;
  qualification: string;
  tier: string;
  specificationReference: string;
  active: boolean;
}

export const SUBJECTS: Subject[] = ["biology", "chemistry", "physics"];
const NEW_SUBTOPIC = "__new__";
const OBJECTIVES: AssessmentObjective[] = ["AO1", "AO2", "AO3"];
const fieldClass = "mt-1 w-full rounded-xl border-2 border-ink bg-card p-2.5 font-normal outline-none focus:border-orange";

const emptyPlacement = (boardId: string, subject = ""): PlacementForm => ({
  boardId, subject, topicId: "", subtopic: "", qualification: COVERAGE_VALUES[0], tier: TIER_VALUES[0], specificationReference: "", active: false,
});

/** Add or edit one question: its shared content, then where it appears on each exam board. */
export default function QuestionEditor({ question, boardId, boards, taxonomy, onClose, onSaved }: {
  /** The question to edit, or null for a new one. */
  question: BankQuestion | null;
  /** The board the admin is working on. */
  boardId: string;
  boards: { id: string; name: string }[];
  taxonomy: TaxonomyTopic[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [editor, setEditor] = useState<QuestionForm>(() => ({
    question: question?.question ?? "",
    modelAnswer: question?.model_answer ?? "",
    marks: question?.marks ?? 1,
    assessmentObjective: question?.assessment_objective ?? "AO1",
    grade: question?.grade ?? "",
    questionType: question?.question_type ?? "",
    keyTerms: (question?.key_terms ?? []).join("; "),
    legacyId: question?.legacy_id ?? "",
    sourceNotes: question?.source_notes ?? "",
  }));
  const [placements, setPlacements] = useState<PlacementForm[]>(() => question
    ? question.placements.map((item) => ({
        boardId: item.board_id,
        subject: taxonomy.find((topic) => topic.id === item.topic_id)?.subject ?? question.subject,
        topicId: item.topic_id,
        subtopic: item.subtopic,
        qualification: item.qualification,
        tier: item.tier,
        specificationReference: item.specification_reference ?? "",
        active: item.active,
      }))
    : [emptyPlacement(boardId)]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [uploading, setUploading] = useState(false);
  const boardName = (id: string) => boards.find((board) => board.id === id)?.name ?? id;
  const unused = boards.filter((board) => !placements.some((item) => item.boardId === board.id));

  // A new question's ID comes from the first board's topic and never changes afterwards.
  const homeTopic = taxonomy.find((topic) => topic.id === placements[0]?.topicId);
  const id = question?.id ?? (homeTopic ? `${homeTopic.id}-Q${String(homeTopic.nextNumber).padStart(3, "0")}` : "");

  const updatePlacement = (index: number, patch: Partial<PlacementForm>) =>
    setPlacements((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));

  /** Uploads a pasted, dropped or chosen image and inserts it into the text field as ![image](url) at the cursor. */
  async function insertImage(file: File, field: "question" | "modelAnswer", textarea: HTMLTextAreaElement | null) {
    const at = textarea?.selectionStart ?? null;
    const to = textarea?.selectionEnd ?? null;
    setUploading(true);
    setSaveError("");
    try {
      const body = new FormData();
      body.append("file", await prepareImageForUpload(file));
      const response = await authorizedFetch("/api/admin/images", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) { setSaveError(result.error || "The image could not be uploaded."); return; }
      const markdown = `![image](${result.url})`;
      setEditor((current) => {
        const text = current[field];
        const start = Math.min(at ?? text.length, text.length);
        const end = Math.min(to ?? start, text.length);
        const before = text.slice(0, start);
        return { ...current, [field]: `${before}${start > 0 && !before.endsWith("\n") ? "\n" : ""}${markdown}\n${text.slice(end)}` };
      });
    } catch (caught) {
      setSaveError(caught instanceof Error ? caught.message : "The image could not be uploaded.");
    } finally {
      setUploading(false);
    }
  }

  function pasteImage(event: React.ClipboardEvent<HTMLTextAreaElement>, field: "question" | "modelAnswer") {
    const file = pastedImage(event.clipboardData);
    if (!file) return;
    event.preventDefault();
    void insertImage(file, field, event.currentTarget);
  }

  async function dropImages(event: React.DragEvent<HTMLTextAreaElement>, field: "question" | "modelAnswer") {
    const files = imageFiles(event.dataTransfer);
    if (!files.length) return;
    event.preventDefault();
    const textarea = event.currentTarget;
    for (const file of files) await insertImage(file, field, textarea);
  }

  const imageFieldProps = (field: "question" | "modelAnswer") => ({
    onPaste: (event: React.ClipboardEvent<HTMLTextAreaElement>) => pasteImage(event, field),
    onDrop: (event: React.DragEvent<HTMLTextAreaElement>) => void dropImages(event, field),
    onDragOver: (event: React.DragEvent<HTMLTextAreaElement>) => { if (Array.from(event.dataTransfer.items).some((item) => item.kind === "file")) event.preventDefault(); },
  });

  const imageControls = (field: "question" | "modelAnswer") => (
    <>
      <span className="mt-1 flex flex-wrap items-center gap-3 text-xs font-normal text-ink-soft">
        Paste (Ctrl/Cmd+V) or drag an image into the box, or
        <input type="file" accept="image/*" disabled={uploading} onChange={(event) => { const file = event.target.files?.[0]; if (file) void insertImage(file, field, null); event.target.value = ""; }} className="max-w-[16rem] text-xs" />
        {uploading && <strong>Uploading…</strong>}
      </span>
      {splitRichText(editor[field]).some((part) => part.type === "image") && (
        <span className="mt-2 block rounded-xl border-2 border-dashed border-ink/40 bg-cream-soft p-3 font-normal">
          <span className="block text-xs font-bold uppercase tracking-wide text-ink-soft">Preview</span>
          <RichText text={editor[field]} />
        </span>
      )}
    </>
  );

  async function save() {
    setSaving(true);
    setSaveError("");
    try {
      const response = await authorizedFetch(question ? `/api/admin/questions/${encodeURIComponent(question.id)}` : "/api/admin/questions", {
        method: question ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // Same convention as the workbook "Key Terms" column: semicolon separated.
          question: { ...editor, id, keyTerms: editor.keyTerms.split(";").map((term) => term.trim()).filter(Boolean) },
          placements,
        }),
      });
      const body = await response.json();
      if (response.ok) onSaved();
      else setSaveError(body.error || "The question could not be saved.");
    } catch (caught) {
      setSaveError(caught instanceof Error ? caught.message : "The question could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/50 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="question-editor-title" className="sm-panel max-h-[92vh] w-full max-w-3xl overflow-y-auto p-6">
        <h2 id="question-editor-title" className="font-display text-2xl font-bold">{question ? `Edit ${question.id}` : "Add question"}</h2>
        {!question && <p className="mt-1 text-sm text-ink-soft">{id ? `It will be saved as ${id}.` : "It gets an ID when you choose its topic below."}</p>}
        {question && question.placements.length > 1 && <p className="mt-1 text-sm font-semibold text-ink-soft">Changes to the wording, answer or marks show on every exam board this question is on.</p>}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-bold sm:col-span-2">Question<textarea rows={4} value={editor.question} {...imageFieldProps("question")} onChange={(event) => setEditor({ ...editor, question: event.target.value })} className={fieldClass} />{imageControls("question")}</label>
          <label className="text-sm font-bold sm:col-span-2">Model answer (one marking point per line)<textarea rows={5} value={editor.modelAnswer} {...imageFieldProps("modelAnswer")} onChange={(event) => setEditor({ ...editor, modelAnswer: event.target.value })} className={fieldClass} />{imageControls("modelAnswer")}</label>
          <label className="text-sm font-bold sm:col-span-2">Key terms, separated by semicolons (hidden from the model answer in hints)<input value={editor.keyTerms} onChange={(event) => setEditor({ ...editor, keyTerms: event.target.value })} className={fieldClass} /></label>
          <label className="text-sm font-bold">Marks<input type="number" min={1} max={6} value={editor.marks} onChange={(event) => setEditor({ ...editor, marks: Number(event.target.value) })} className={fieldClass} /></label>
          <label className="text-sm font-bold">Assessment objective<select value={editor.assessmentObjective} onChange={(event) => setEditor({ ...editor, assessmentObjective: event.target.value as AssessmentObjective })} className={fieldClass}>{OBJECTIVES.map((value) => <option key={value}>{value}</option>)}</select></label>
        </div>

        <h3 className="mt-6 font-display text-xl font-bold">Where it appears</h3>
        <div className="mt-3 space-y-4">
          {placements.map((placement, index) => (
            <PlacementFields
              key={placement.boardId}
              name={boardName(placement.boardId)}
              placement={placement}
              topics={taxonomy.filter((topic) => topic.boardId === placement.boardId)}
              onChange={(patch) => updatePlacement(index, patch)}
              onRemove={placements.length > 1 ? () => setPlacements((current) => current.filter((_, itemIndex) => itemIndex !== index)) : undefined}
            />
          ))}
        </div>
        {unused.length > 0 && <div className="mt-3 flex flex-wrap gap-2">
          {unused.map((board) => (
            <button key={board.id} type="button" onClick={() => setPlacements((current) => [...current, emptyPlacement(board.id, current[0]?.subject)])} className="rounded-xl border-2 border-dashed border-ink bg-card px-4 py-2 text-sm font-bold hover:bg-yellow-soft">+ Add to {board.name}</button>
          ))}
        </div>}

        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-bold text-orange-dark">More details (grade, question type, notes)</summary>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold">Grade<input value={editor.grade} onChange={(event) => setEditor({ ...editor, grade: event.target.value })} className={fieldClass} placeholder="Grades 5–7" /></label>
            <label className="text-sm font-bold">Question type<input value={editor.questionType} onChange={(event) => setEditor({ ...editor, questionType: event.target.value })} className={fieldClass} placeholder="Explain" /></label>
            <label className="text-sm font-bold">Old ID<input value={editor.legacyId} onChange={(event) => setEditor({ ...editor, legacyId: event.target.value })} className={fieldClass} /></label>
            <label className="text-sm font-bold">Source or notes<input value={editor.sourceNotes} onChange={(event) => setEditor({ ...editor, sourceNotes: event.target.value })} className={fieldClass} /></label>
          </div>
        </details>

        {saveError && <p role="alert" className="mt-4 rounded-xl border-2 border-ink bg-orange-soft p-3 text-sm text-orange-dark">{saveError}</p>}
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={() => void save()} disabled={saving || uploading} className="sm-btn bg-orange px-5 py-2.5 text-ink disabled:opacity-40">{saving ? "Saving…" : question ? "Save changes" : "Add question"}</button>
          <button type="button" onClick={onClose} className="rounded-xl border-2 border-ink bg-card px-5 py-2.5 font-bold">Cancel</button>
        </div>
      </section>
    </div>
  );
}

const COVERAGE_OPTIONS = [["Combined and Separate Science", "Shared", "Combined and Triple"], ["Separate Science only", "Triple only", "Not in Combined"]] as const;
const TIER_OPTIONS = [["Foundation and Higher", "Both tiers", "Foundation and Higher"], ["Higher only", "Higher only", "Not in Foundation"]] as const;
const choiceClass = (active: boolean) => `rounded-xl border-2 border-ink px-4 py-2 text-left text-sm font-bold transition ${active ? "bg-ink text-cream" : "bg-card hover:bg-yellow-soft"}`;

/** One exam board's topic, subtopic, courses and published state for the question. */
function PlacementFields({ name, placement, topics, onChange, onRemove }: {
  name: string;
  placement: PlacementForm;
  topics: TaxonomyTopic[];
  onChange: (patch: Partial<PlacementForm>) => void;
  onRemove?: () => void;
}) {
  const [newSubtopic, setNewSubtopic] = useState(false);
  const [chipNote, setChipNote] = useState("");
  const topic = topics.find((item) => item.id === placement.topicId);
  const subtopics = topic?.subtopics ?? [];
  const tiers = [...TIER_OPTIONS, ...(placement.tier === LEGACY_TIER ? [[LEGACY_TIER, "Foundation only", "Old tag: choose another"] as const] : [])];

  return (
    <fieldset className="rounded-xl border-2 border-ink bg-cream-soft p-4">
      <legend className="px-2 font-display text-lg font-bold">{name}</legend>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm font-bold">Subject
          <select value={placement.subject} onChange={(event) => { setNewSubtopic(false); onChange({ subject: event.target.value, topicId: "", subtopic: "" }); }} className={fieldClass}>
            <option value="">Choose…</option>
            {SUBJECTS.map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
          </select>
        </label>
        <label className="text-sm font-bold">Topic
          <select value={placement.topicId} disabled={!placement.subject} onChange={(event) => { setNewSubtopic(false); onChange({ topicId: event.target.value, subtopic: "" }); }} className={`${fieldClass} disabled:opacity-40`}>
            <option value="">Choose…</option>
            {topics.filter((item) => item.subject === placement.subject).map((item) => <option key={item.id} value={item.id}>{item.number} {item.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-bold">Subtopic
          <select value={newSubtopic ? NEW_SUBTOPIC : placement.subtopic} disabled={!placement.topicId} onChange={(event) => { const isNew = event.target.value === NEW_SUBTOPIC; setNewSubtopic(isNew); onChange({ subtopic: isNew ? "" : event.target.value }); }} className={`${fieldClass} disabled:opacity-40`}>
            <option value="">Choose…</option>
            {subtopics.map((value) => <option key={value} value={value}>{value}</option>)}
            <option value={NEW_SUBTOPIC}>+ New subtopic…</option>
          </select>
          {newSubtopic && <input aria-label={`New ${name} subtopic name`} value={placement.subtopic} onChange={(event) => onChange({ subtopic: event.target.value })} placeholder="New subtopic name" className={fieldClass} />}
        </label>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {([["Courses", "qualification", COVERAGE_OPTIONS], ["Tier", "tier", tiers]] as const).map(([label, field, options]) => (
          <div key={field} role="group" aria-label={`${name} ${label}`}>
            <p className="text-sm font-bold">{label}</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {options.map(([value, title, hint]) => (
                <button key={value} type="button" aria-pressed={placement[field] === value} onClick={() => { setChipNote(""); onChange({ [field]: value }); }} className={choiceClass(placement[field] === value)}>
                  {title}<span className="block text-xs font-semibold opacity-70">{hint}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold">
        <span className="font-semibold text-ink-soft">Shown on:</span>
        {COMBINATIONS.map((combination) => {
          const shown = visibleTo(placement, combination.pathway, combination.tier);
          const change = toggleCombination(placement, combination);
          return <button key={combination.label} type="button" aria-pressed={shown} disabled={!change} title={change ? (shown ? "Remove from this course" : "Add to this course") : "Triple · Higher always shows every question"} onClick={() => {
            if (!change) return;
            onChange({ qualification: change.qualification, tier: change.tier });
            setChipNote(change.alsoChanged.length ? `${change.alsoChanged.join(" and ")} changed too, because ${change.alsoChanged.length === 1 ? "it shares" : "they share"} the same setting.` : "");
          }} className={`rounded-md border-2 border-ink px-2 py-1 transition ${shown ? "bg-moss-soft text-moss-dark" : "bg-card text-ink-soft line-through"} ${change ? "hover:-translate-y-0.5" : "cursor-not-allowed opacity-80"}`}>{shown ? "✓" : "✕"} {combination.label}</button>;
        })}
      </div>
      {chipNote && <p role="status" className="mt-2 text-xs font-semibold text-orange-dark">{chipNote}</p>}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <label className="text-sm font-bold">Specification reference<input value={placement.specificationReference} onChange={(event) => onChange({ specificationReference: event.target.value })} className={fieldClass} /></label>
        <label className="flex items-center gap-2 pb-3 text-sm font-bold"><input type="checkbox" checked={placement.active} onChange={(event) => onChange({ active: event.target.checked })} className="h-4 w-4 accent-[color:var(--color-moss)]" />Published on {name}</label>
        {onRemove && <button type="button" onClick={onRemove} className="rounded-xl border-2 border-ink bg-card px-4 py-2 text-sm font-bold text-orange-dark hover:bg-orange-soft">Remove from {name}</button>}
      </div>
    </fieldset>
  );
}
