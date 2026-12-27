import type { Subject } from "@/types/questions";

/** CHEM-T01-Q001 for AQA; other boards put their code in front, e.g. EDX-BIO-T03-Q001. */
export const QUESTION_ID = /^(?:([A-Z]{2,6})-)?(BIO|CHEM|PHYS)-T(\d{2})-Q(\d{3,})$/;

const SUBJECT_FOR_CODE: Record<string, Subject> = { BIO: "biology", CHEM: "chemistry", PHYS: "physics" };

export interface QuestionIdParts {
  /** The board code, or "" for AQA. */
  boardCode: string;
  subject: Subject;
  topicNumber: number;
  /** The topic's database id: CHEM-T01 or EDX-BIO-T03. */
  topicId: string;
}

export function parseQuestionId(id: string): QuestionIdParts | null {
  const match = QUESTION_ID.exec(id);
  if (!match) return null;
  const [, boardCode = "", subjectCode, topic] = match;
  return { boardCode, subject: SUBJECT_FOR_CODE[subjectCode], topicNumber: Number(topic), topicId: id.slice(0, id.lastIndexOf("-Q")) };
}
