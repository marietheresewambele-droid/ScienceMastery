import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { getAdaptiveHints } from "@/lib/adaptive-engine";
import { parseBrainsomaWorkbook } from "@/lib/brainsomaWorkbook";
import { placeImages, resolveImageUrls } from "@/lib/workbookImages";
import type { MasteryQuestion } from "@/types/questions";

/* The fixture holds: Q001 with floating question and answer pictures, Q002 with a picture that starts just above its
   row, Q003 with Excel "Place in Cell" pictures, and Q004 with a picture in the wrong column. */
const result = parseBrainsomaWorkbook(readFileSync(new URL("./__fixtures__/workbook-images.xlsx", import.meta.url)));
const url = (path: string) => `https://example.com/${path}`;
const [first, nudged, inCell, stray] = result.rows.map((row) => ({ question: resolveImageUrls(row.question, url), modelAnswer: resolveImageUrls(row.modelAnswer, url) }));
const RED = /https:\/\/example\.com\/workbook\/[\da-f]{40}\.png/;

test("reads every question and stores each distinct picture once", () => {
  assert.deepEqual(result.issues.filter((issue) => issue.severity === "error"), []);
  assert.equal(result.rows.length, 4);
  assert.equal(result.images.length, 3);
  assert.ok(result.images.every((image) => image.contentType === "image/png" && image.data.length > 0));
});

test("puts a floating picture at the [image] marker, or after the text", () => {
  const lines = first.question.split("\n");
  assert.equal(lines.length, 3);
  assert.match(lines[1], /^!\[Circuit with a lamp\]\(https:/);
  assert.equal(lines[2], "Name part X.");
  assert.match(first.modelAnswer, /^Answer\.\n!\[Question diagram\]\(https:/);
});

test("a picture that starts just above its row still belongs to that row", () => {
  assert.match(nudged.question, /^Nudged picture\.\n!\[/);
});

test("reads Excel pictures placed in cells, replacing the cell's error text", () => {
  assert.match(inCell.question, /^Place in Cell picture\.\n!\[Red square\]/);
  assert.equal(inCell.question.match(RED)![0], first.question.match(RED)![0]);
  assert.match(inCell.modelAnswer, /^Answer\.\n!\[/);
  assert.doesNotMatch(inCell.question, /#VALUE/);
});

test("warns about a picture outside the image columns", () => {
  assert.equal(stray.question, "No picture.");
  assert.deepEqual(result.issues.filter((issue) => /picture here was skipped/.test(issue.message)).map((issue) => issue.row), [8]);
});

test("extra pictures follow the text when there are fewer markers", () => {
  const image = (path: string) => ({ alt: path, image: { path, contentType: "image/png", data: Buffer.alloc(0) } });
  assert.equal(placeImages("A [image] B", [image("1"), image("2")]), "A ![1](workbook-image:1) B\n![2](workbook-image:2)");
});

test("hints leave answer pictures out", () => {
  const question = { question: "Name it.", modelAnswer: "The voltmeter.\n![Circuit](https://example.com/a.png)", markingPoints: [], keyTerms: ["voltmeter"] } as unknown as MasteryQuestion;
  assert.ok(getAdaptiveHints(question).every((hint) => !hint.includes("example.com")));
});
