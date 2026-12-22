import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminApiAuth";
import { hasBlockingIssues } from "@/lib/brainsomaWorkbook";
import { publishWorkbookRows } from "@/lib/questionBankAdmin";
import { readWorkbookUpload, uploadWorkbookImages, withImageUrls } from "@/lib/workbookUpload";

/** Re-parses the uploaded workbook server-side (the client's preview is never trusted) and saves it. */
export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if ("error" in auth) return auth.error;

    const upload = await readWorkbookUpload(request);
    if ("error" in upload) return upload.error;
    const { rows, issues, images } = upload.result;
    if (!rows.length || hasBlockingIssues(issues)) {
      return NextResponse.json({ error: "The workbook failed validation and nothing was saved.", issues }, { status: 422 });
    }

    // Pictures go first, so a saved question never points at one that is missing.
    await uploadWorkbookImages(auth.admin, images);
    const summary = await publishWorkbookRows(auth.admin, withImageUrls(auth.admin, rows), upload.formData.get("activateNew") === "true");
    return NextResponse.json({ ...summary, images: images.length });
  } catch (error) {
    console.error("Question import failed:", error);
    return NextResponse.json({ error: "The questions could not be saved. Check the server logs for details." }, { status: 500 });
  }
}
