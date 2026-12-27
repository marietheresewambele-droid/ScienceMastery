import { topicRegistry } from "@/data/topics/registry";
import { parseQuestionId } from "@/lib/questionId";

/**
 * Where a question's progress is kept. It depends only on the question's ID, never on the board it is
 * being studied for, so an answer given on one exam board counts on every board that uses the question.
 */
export function progressNamespace(questionId: string): string | null {
  const parts = parseQuestionId(questionId);
  if (!parts) return null;
  if (parts.boardCode) return `brainsoma_v2_${parts.subject}_${parts.boardCode.toLowerCase()}_t${String(parts.topicNumber).padStart(2, "0")}`;
  return topicRegistry.find((topic) => topic.topicId === parts.topicId)?.storageNamespace ?? null;
}

export const PROGRESS_KEY = /^(brainsoma_v2_(?:biology|chemistry|physics)_.+)_(reviews|completed|bookmarks|needspractice)$/;

/** The namespaces that have something saved, given every key in storage. */
export const savedNamespaces = (keys: string[]) =>
  [...new Set(keys.map((key) => PROGRESS_KEY.exec(key)?.[1]).filter((name): name is string => Boolean(name)))].sort();
