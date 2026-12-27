"use client";

import { useEffect, useState } from "react";
import { topicRegistry } from "@/data/topics/registry";
import { AQA, DEFAULT_BOARD, topicFromRow, type ExamBoard, type TopicRow } from "@/lib/boardTopics";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import type { TopicDefinition } from "@/types/questions";

export interface BoardCatalogue {
  /** Boards students can use now, in display order. AQA is always first. */
  boards: ExamBoard[];
  /** Every topic of those boards. */
  topics: TopicDefinition[];
}

const AQA_ONLY: BoardCatalogue = { boards: [AQA], topics: topicRegistry };

async function fetchCatalogue(): Promise<BoardCatalogue> {
  const client = getSupabaseBrowserClient();
  const { data: rows, error } = await client
    .from("exam_boards")
    .select("id,code,name,combined_published,triple_published")
    .order("sort_order")
    .order("name");
  if (error) throw new Error(error.message);
  if (!(rows ?? []).some((row) => row.id !== DEFAULT_BOARD)) return AQA_ONLY;
  // Admins can choose unpublished courses too, to check a board before students see it.
  const { data: isAdmin } = await client.rpc("is_site_admin");
  const boards = (rows ?? []).map((row): ExamBoard => ({
    id: row.id,
    code: row.code,
    name: row.name,
    combined: row.combined_published || isAdmin === true,
    triple: row.triple_published || isAdmin === true,
  }));
  const others = boards.filter((board) => board.id !== DEFAULT_BOARD);
  const { data: topics, error: topicsError } = await client
    .from("topics")
    .select("id,board_id,subject_id,number,name,slug,description,separate_only")
    .in("board_id", others.map((board) => board.id))
    .order("number");
  if (topicsError) throw new Error(topicsError.message);
  return {
    boards: [boards.find((board) => board.id === DEFAULT_BOARD) ?? AQA, ...others],
    topics: [...topicRegistry, ...((topics ?? []) as TopicRow[]).map(topicFromRow)],
  };
}

let cache: Promise<BoardCatalogue> | null = null;

/** Loaded once per page session. If boards can't be read, the site carries on as AQA only. */
export function loadBoards(): Promise<BoardCatalogue> {
  cache ??= fetchCatalogue().catch(() => {
    cache = null; // let the next caller retry
    return AQA_ONLY;
  });
  return cache;
}

export function useBoards(): BoardCatalogue & { ready: boolean } {
  const [state, setState] = useState<BoardCatalogue & { ready: boolean }>({ ...AQA_ONLY, ready: false });
  useEffect(() => {
    let cancelled = false;
    void loadBoards().then((catalogue) => { if (!cancelled) setState({ ...catalogue, ready: true }); });
    return () => { cancelled = true; };
  }, []);
  return state;
}
