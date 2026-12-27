import * as XLSX from "xlsx";
import { COVERAGE_VALUES, TIER_VALUES } from "@/lib/courseVisibility";
import { QUESTION_ID } from "@/lib/questionId";
import type { Subject } from "@/types/questions";

/**
 * The exam board workbook: a "Topics" sheet with one row per subtopic, and a "Questions" sheet that says
 * where each question already in the bank goes on this board. Either sheet can be left out.
 * New questions are written in the ordinary question workbook (see brainsomaWorkbook.ts).
 */
export const TOPIC_HEADERS = ["Subject", "Topic", "Topic name", "Description", "Triple only", "Subtopic"] as const;
export const PLACEMENT_HEADERS = ["Question ID", "Subject", "Topic", "Subtopic", "Coverage", "Tier", "Specification reference"] as const;

export interface BoardTopicRow {
  subject: Subject;
  number: number;
  name: string;
  description: string;
  separateOnly: boolean;
  subtopics: string[];
}

export interface PlacementRow {
  questionId: string;
  subject: Subject;
  topicNumber: number;
  subtopic: string;
  qualification: string;
  tier: string;
  specificationReference: string;
  row: number;
}

export interface BoardWorkbook {
  topics: BoardTopicRow[];
  placements: PlacementRow[];
  errors: string[];
}

const text = (value: unknown) => String(value ?? "").replace(/\s+/g, " ").trim();
const SUBJECTS: Subject[] = ["biology", "chemistry", "physics"];
const subjectOf = (value: string) => SUBJECTS.find((subject) => subject === value.toLowerCase());
const topicNumberOf = (value: string) => {
  const match = /^T?(\d{1,2})$/i.exec(value);
  return match && Number(match[1]) > 0 ? Number(match[1]) : undefined;
};
const option = (value: string, options: readonly string[]) => options.find((item) => item.toLowerCase() === value.toLowerCase());

function readSheet(book: XLSX.WorkBook, name: string, headers: readonly string[], errors: string[]) {
  const sheetName = book.SheetNames.find((item) => item.trim().toLowerCase() === name.toLowerCase());
  if (!sheetName) return [];
  const grid = XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[sheetName], { header: 1, defval: "", raw: false, blankrows: true });
  const found = (grid[0] ?? []).map((cell) => text(cell).toLowerCase());
  const missing = headers.filter((header) => !found.includes(header.toLowerCase()));
  if (missing.length) {
    errors.push(`${name} sheet: missing column(s) ${missing.join(", ")} in the first row.`);
    return [];
  }
  return grid.slice(1).flatMap((cells, index) => {
    const values = Object.fromEntries(headers.map((header) => [header, text(cells[found.indexOf(header.toLowerCase())])]));
    return Object.values(values).some(Boolean) ? [{ values, row: index + 2 }] : [];
  });
}

export function parseBoardWorkbook(buffer: Buffer): BoardWorkbook {
  const book = XLSX.read(buffer, { type: "buffer" });
  const errors: string[] = [];
  const topics = new Map<string, BoardTopicRow>();
  for (const { values, row } of readSheet(book, "Topics", TOPIC_HEADERS, errors)) {
    const subject = subjectOf(values.Subject);
    const number = topicNumberOf(values.Topic);
    if (!subject || !number || !values["Topic name"]) {
      errors.push(`Topics row ${row}: needs a Subject (Biology, Chemistry or Physics), a Topic number and a Topic name.`);
      continue;
    }
    const key = `${subject}:${number}`;
    const topic = topics.get(key) ?? { subject, number, name: values["Topic name"], description: values.Description, separateOnly: /^y/i.test(values["Triple only"]), subtopics: [] };
    if (topic.name !== values["Topic name"]) errors.push(`Topics row ${row}: ${subject} topic ${number} is called both "${topic.name}" and "${values["Topic name"]}".`);
    if (values.Subtopic && !topic.subtopics.includes(values.Subtopic)) topic.subtopics.push(values.Subtopic);
    topics.set(key, topic);
  }

  const seen = new Set<string>();
  const placements: PlacementRow[] = [];
  for (const { values, row } of readSheet(book, "Questions", PLACEMENT_HEADERS, errors)) {
    const questionId = values["Question ID"];
    const subject = subjectOf(values.Subject);
    const topicNumber = topicNumberOf(values.Topic);
    const qualification = option(values.Coverage, COVERAGE_VALUES);
    const tier = option(values.Tier, TIER_VALUES);
    const problems = [
      !QUESTION_ID.test(questionId) && `"${questionId}" is not a question ID`,
      seen.has(questionId) && `${questionId} is listed twice`,
      !subject && "Subject must be Biology, Chemistry or Physics",
      !topicNumber && "Topic must be a number",
      !values.Subtopic && "Subtopic is empty",
      !qualification && `Coverage must be "${COVERAGE_VALUES.join('" or "')}"`,
      !tier && `Tier must be "${TIER_VALUES.join('" or "')}"`,
    ].filter(Boolean);
    if (problems.length) { errors.push(`Questions row ${row}: ${problems.join("; ")}.`); continue; }
    seen.add(questionId);
    placements.push({ questionId, subject: subject!, topicNumber: topicNumber!, subtopic: values.Subtopic, qualification: qualification!, tier: tier!, specificationReference: values["Specification reference"], row });
  }
  if (!errors.length && !topics.size && !placements.length) errors.push('Nothing was found. The workbook needs a "Topics" sheet, a "Questions" sheet, or both.');
  return { topics: [...topics.values()], placements, errors };
}

const titleCase = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/** Writes a board out in the format parseBoardWorkbook reads, so it can be edited and uploaded again. */
export function buildBoardWorkbook(topics: BoardTopicRow[], placements: (Omit<PlacementRow, "row"> & { question?: string })[]): Buffer {
  const book = XLSX.utils.book_new();
  const topicSheet = XLSX.utils.aoa_to_sheet([
    [...TOPIC_HEADERS],
    ...topics.flatMap((topic) => (topic.subtopics.length ? topic.subtopics : [""]).map((subtopic) =>
      [titleCase(topic.subject), topic.number, topic.name, topic.description, topic.separateOnly ? "Yes" : "No", subtopic])),
  ]);
  topicSheet["!cols"] = [12, 8, 36, 50, 12, 44].map((wch) => ({ wch }));
  const questionSheet = XLSX.utils.aoa_to_sheet([
    [...PLACEMENT_HEADERS, "Question (for reference)"],
    ...placements.map((item) => [item.questionId, titleCase(item.subject), item.topicNumber, item.subtopic, item.qualification, item.tier, item.specificationReference, (item.question ?? "").slice(0, 300)]),
  ]);
  questionSheet["!cols"] = [20, 12, 8, 40, 30, 22, 22, 80].map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(book, topicSheet, "Topics");
  XLSX.utils.book_append_sheet(book, questionSheet, "Questions");
  return XLSX.write(book, { type: "buffer", bookType: "xlsx" }) as Buffer;
}
