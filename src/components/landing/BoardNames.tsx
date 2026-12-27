"use client";

import { useBoards } from "@/lib/boards";
import { listNames } from "@/lib/boardTopics";

/** The exam boards students can use now, e.g. "AQA and Edexcel". */
export function BoardNames() {
  return <>{listNames(useBoards().boards.map((board) => board.name))}</>;
}
