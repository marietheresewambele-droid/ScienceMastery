import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { parseBrainsomaWorkbook, type WorkbookParseResult, type WorkbookQuestionRow } from "@/lib/brainsomaWorkbook";
import { resolveImageUrls, type WorkbookImage } from "@/lib/workbookImages";
import { MAX_WORKBOOK_BYTES, WORKBOOK_TOO_LARGE } from "@/lib/workbookLimits";

const BUCKET = "question-images";
const UPLOADS_AT_ONCE = 8;
const MAX_PREVIEW_IMAGE_BYTES = 2 * 1024 * 1024;

/** Reads the .xlsx from a multipart request; returns a NextResponse on bad input. */
export async function readWorkbookUpload(request: Request): Promise<{ result: WorkbookParseResult; formData: FormData } | { error: NextResponse }> {
  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) return { error: NextResponse.json({ error: "Attach a workbook to upload." }, { status: 400 }) };
  if (!file.name.toLowerCase().endsWith(".xlsx")) return { error: NextResponse.json({ error: "Only .xlsx files are accepted." }, { status: 400 }) };
  if (file.size > MAX_WORKBOOK_BYTES) return { error: NextResponse.json({ error: WORKBOOK_TOO_LARGE }, { status: 413 }) };
  return { result: parseBrainsomaWorkbook(Buffer.from(await file.arrayBuffer())), formData };
}

/** Points each row at the public address its pictures have (or will have) in storage. Uploads nothing. */
export function withImageUrls(admin: SupabaseClient, rows: WorkbookQuestionRow[]): WorkbookQuestionRow[] {
  const urlFor = (path: string) => admin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  return rows.map((row) => ({ ...row, question: resolveImageUrls(row.question, urlFor), modelAnswer: resolveImageUrls(row.modelAnswer, urlFor) }));
}

export async function uploadWorkbookImages(admin: SupabaseClient, images: WorkbookImage[]) {
  for (let start = 0; start < images.length; start += UPLOADS_AT_ONCE) {
    await Promise.all(images.slice(start, start + UPLOADS_AT_ONCE).map(async (image) => {
      // The path comes from the contents, so replacing an earlier upload never changes a picture.
      const { error } = await admin.storage.from(BUCKET).upload(image.path, image.data, { contentType: image.contentType, upsert: true });
      if (error) throw error;
    }));
  }
}

/** Data URLs for the pictures in the preview rows, since nothing is in storage until the import. */
export function previewImages(admin: SupabaseClient, rows: WorkbookQuestionRow[], images: WorkbookImage[]): Record<string, string> {
  const previews: Record<string, string> = {};
  let bytes = 0;
  for (const image of images) {
    const url = admin.storage.from(BUCKET).getPublicUrl(image.path).data.publicUrl;
    if (!rows.some((row) => row.question.includes(url) || row.modelAnswer.includes(url))) continue;
    bytes += image.data.length;
    if (bytes > MAX_PREVIEW_IMAGE_BYTES) break;
    previews[url] = `data:${image.contentType};base64,${image.data.toString("base64")}`;
  }
  return previews;
}
