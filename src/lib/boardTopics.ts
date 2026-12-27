import type { MasteryQuestion, Subject, TopicDefinition } from "@/types/questions";

export const DEFAULT_BOARD = "aqa";

export interface ExamBoard {
  /** Used in web addresses, e.g. "edexcel". */
  id: string;
  /** Prefix of the board's own IDs, e.g. "EDX". AQA has none. */
  code: string | null;
  name: string;
  /** Whether students can choose Combined / Triple on this board. */
  combined: boolean;
  triple: boolean;
}

export const AQA: ExamBoard = { id: DEFAULT_BOARD, code: null, name: "AQA", combined: true, triple: true };

export interface TopicRow {
  id: string;
  board_id: string;
  subject_id: Subject;
  number: number;
  name: string;
  slug: string;
  description: string;
  separate_only: boolean;
}

/** AQA addresses have no prefix, so links made before other boards existed still work. */
export const boardPath = (boardId: string, path: string) => (boardId === DEFAULT_BOARD ? path : `/${boardId}${path}`);

export const topicKey = (boardId: string | undefined, subject: string, slug: string) =>
  !boardId || boardId === DEFAULT_BOARD ? `${subject}:${slug}` : `${boardId}:${subject}:${slug}`;

export const topicKeyOf = (question: Pick<MasteryQuestion, "boardId" | "subject" | "topicSlug">) =>
  topicKey(question.boardId, question.subject, question.topicSlug);

export function topicFromRow(row: TopicRow): TopicDefinition {
  return {
    key: topicKey(row.board_id, row.subject_id, row.slug),
    boardId: row.board_id,
    id: row.slug,
    topicId: row.id,
    subject: row.subject_id,
    number: row.number,
    title: row.name,
    description: row.description,
    route: boardPath(row.board_id, `/${row.subject_id}/${row.slug}`),
    topicNumber: `Topic ${row.number}`,
    separateOnly: row.separate_only,
  };
}

/** "AQA", "AQA and Edexcel", "AQA, Edexcel and OCR". */
export function listNames(names: string[]): string {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
