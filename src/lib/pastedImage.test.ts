import assert from "node:assert/strict";
import test from "node:test";
import { pastedImage, shouldPasteAsImage } from "@/lib/pastedImage";

test("a screenshot with no text pastes as an image", () => {
  assert.equal(shouldPasteAsImage({ hasImage: true, text: "", html: "" }), true);
});

test("text copied from Excel or Word stays text even though a picture of it is on the clipboard", () => {
  assert.equal(shouldPasteAsImage({ hasImage: true, text: "Mitochondria", html: "<table><tr><td>Mitochondria</td></tr></table>" }), false);
});

test("an image copied from a document with HTML holding an <img> pastes as an image", () => {
  assert.equal(shouldPasteAsImage({ hasImage: true, text: "caption", html: '<p>caption</p><img src="x.png">' }), true);
});

test("no image means a normal paste", () => {
  assert.equal(shouldPasteAsImage({ hasImage: false, text: "", html: "" }), false);
});

test("pastedImage reads image files from clipboard items when files is empty", () => {
  const file = { type: "image/png", name: "a.png" } as unknown as File;
  const data = {
    getData: () => "",
    files: [],
    items: [{ kind: "file", type: "image/png", getAsFile: () => file }] as unknown as DataTransferItem[],
  };
  assert.equal(pastedImage(data), file);
});
