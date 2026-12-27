import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminApiAuth";
import { adminFailure } from "@/lib/boardAdmin";
import { DEFAULT_BOARD } from "@/lib/boardTopics";
import { COVERAGE_VALUES, TIER_VALUES } from "@/lib/courseVisibility";
import { applyQuestionFilters } from "@/lib/questionFilters";
import { nextSortOrder, resolveSubtopicId } from "@/lib/questionBankAdmin";

const CHUNK = 200;
const MAX_IDS = 500;
const MAX_MATCHING = 2000;

/**
 * Changes many questions of one board at once: coverage, tier, subtopic and published state, or
 * `addTo` to put them on another board as well.
 */
export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if ("error" in auth) return auth.error;

    const body = await request.json().catch(() => null);
    const board = typeof body?.board === "string" && body.board ? body.board : DEFAULT_BOARD;
    let ids: string[] = Array.isArray(body?.ids) ? [...new Set<string>(body.ids.filter((id: unknown): id is string => typeof id === "string"))] : [];
    // "Select all matching": the admin's current filters stand in for a list of ids.
    if (body?.filters && typeof body.filters === "object") {
      const params = new URLSearchParams(Object.entries(body.filters as Record<string, unknown>).filter(([, value]) => typeof value === "string" && value).map(([key, value]) => [key, value as string]));
      const found: string[] = [];
      for (let from = 0; found.length <= MAX_MATCHING; from += 1000) {
        const { data, error } = await applyQuestionFilters(auth.admin.from("board_question_bank").select("id").eq("board_id", board), params).order("id").range(from, from + 999);
        if (error) throw error;
        found.push(...(data ?? []).map((row) => row.id as string));
        if ((data?.length ?? 0) < 1000) break;
      }
      if (found.length > MAX_MATCHING) return NextResponse.json({ error: `That matches more than ${MAX_MATCHING} questions. Narrow the filters first.` }, { status: 400 });
      ids = found;
    } else if (ids.length > MAX_IDS) {
      return NextResponse.json({ error: `Select at most ${MAX_IDS} questions at a time.` }, { status: 400 });
    }
    if (!ids.length) return NextResponse.json({ error: "Select at least one question." }, { status: 400 });

    if (body.addTo) {
      const added = await addToBoard(auth.admin, ids, board, body.addTo);
      return "error" in added ? NextResponse.json(added, { status: 400 }) : NextResponse.json(added);
    }

    const changes: Record<string, string | boolean> = {};
    if (body.qualification) {
      if (!(COVERAGE_VALUES as readonly string[]).includes(body.qualification)) return NextResponse.json({ error: "Choose a valid coverage." }, { status: 400 });
      changes.qualification = body.qualification;
    }
    if (body.tier) {
      if (!(TIER_VALUES as readonly string[]).includes(body.tier)) return NextResponse.json({ error: "Choose a valid tier." }, { status: 400 });
      changes.tier = body.tier;
    }
    if (typeof body.subtopic === "string" && body.subtopic.trim()) {
      const topics = new Set<string>();
      for (let start = 0; start < ids.length; start += CHUNK) {
        const { data, error } = await auth.admin.from("board_question_bank").select("topic_id").eq("board_id", board).in("id", ids.slice(start, start + CHUNK));
        if (error) throw error;
        for (const row of data ?? []) topics.add(row.topic_id);
      }
      if (topics.size !== 1) return NextResponse.json({ error: "Subtopics belong to a topic, so every selected question must be in the same topic to move them." }, { status: 400 });
      changes.subtopic_id = await resolveSubtopicId(auth.admin, [...topics][0], body.subtopic.trim().replace(/\s+/g, " "));
    }
    if (body.active === "true" || body.active === "false") changes.active = body.active === "true";
    if (!Object.keys(changes).length) return NextResponse.json({ error: "Choose at least one change to make." }, { status: 400 });

    let updated = 0;
    for (let start = 0; start < ids.length; start += CHUNK) {
      const { data, error } = await auth.admin.from("question_placements").update(changes).eq("board_id", board).in("question_id", ids.slice(start, start + CHUNK)).select("question_id");
      if (error) throw error;
      updated += data?.length ?? 0;
    }
    return NextResponse.json({ updated });
  } catch (error) {
    return adminFailure(error, "The changes could not be made. Check the Supabase server configuration.");
  }
}

/** Puts questions on another board as drafts, keeping their coverage and tier. Ones already there are left as they are. */
async function addToBoard(admin: SupabaseClient, ids: string[], from: string, target: { topicId?: unknown; subtopic?: unknown }) {
  const topicId = typeof target.topicId === "string" ? target.topicId : "";
  const subtopic = typeof target.subtopic === "string" ? target.subtopic.trim().replace(/\s+/g, " ") : "";
  const { data: topic, error } = await admin.from("topics").select("board_id").eq("id", topicId).maybeSingle();
  if (error) throw error;
  if (!topic || !subtopic) return { error: "Choose the topic and subtopic to put these questions in." };
  if (topic.board_id === from) return { error: "These questions are already on that exam board." };

  const subtopicId = await resolveSubtopicId(admin, topicId, subtopic);
  let sortOrder = await nextSortOrder(admin, topicId);
  let updated = 0;
  for (let start = 0; start < ids.length; start += CHUNK) {
    const { data: rows, error: readError } = await admin.from("question_placements").select("question_id,qualification,tier").eq("board_id", from).in("question_id", ids.slice(start, start + CHUNK)).order("question_id");
    if (readError) throw readError;
    const { data, error: saveError } = await admin.from("question_placements").upsert(
      (rows ?? []).map((row) => ({ ...row, board_id: topic.board_id, subtopic_id: subtopicId, sort_order: sortOrder++, active: false })),
      { onConflict: "question_id,board_id", ignoreDuplicates: true },
    ).select("question_id");
    if (saveError) throw saveError;
    updated += data?.length ?? 0;
  }
  return { updated, skipped: ids.length - updated };
}
