import { strict as assert } from "node:assert";
import { test } from "node:test";
import { boardPath, listNames, topicKey } from "@/lib/boardTopics";
import { buildBoardWorkbook, parseBoardWorkbook, type BoardTopicRow } from "@/lib/boardWorkbook";
import { progressNamespace, savedNamespaces } from "@/lib/progressStore";
import { filterForCourses, questionForBoard } from "@/lib/questionBank";
import { parseQuestionId } from "@/lib/questionId";
import { classifyKey } from "@/lib/syncMerge";
import type { MasteryQuestion } from "@/types/questions";

test("question ids name their board, subject and topic", () => {
  assert.deepEqual(parseQuestionId("CHEM-T10-Q001"), { boardCode: "", subject: "chemistry", topicNumber: 10, topicId: "CHEM-T10" });
  assert.deepEqual(parseQuestionId("EDX-BIO-T03-Q001"), { boardCode: "EDX", subject: "biology", topicNumber: 3, topicId: "EDX-BIO-T03" });
  assert.equal(parseQuestionId("BIO-T1-Q1"), null);
});

test("AQA progress stays where it was, and other boards' progress syncs", () => {
  assert.equal(progressNamespace("BIO-T01-Q001"), "brainsoma_v2_biology_cell_biology");
  assert.equal(progressNamespace("EDX-BIO-T03-Q001"), "brainsoma_v2_biology_edx_t03");
  assert.equal(classifyKey("brainsoma_v2_biology_edx_t03_reviews"), "reviews");
  assert.deepEqual(savedNamespaces(["brainsoma_v2_physics_energy_reviews", "brainsoma_v2_physics_energy_completed", "other"]), ["brainsoma_v2_physics_energy"]);
});

test("AQA addresses have no board in them", () => {
  assert.equal(boardPath("aqa", "/biology"), "/biology");
  assert.equal(boardPath("edexcel", "/biology"), "/edexcel/biology");
  assert.equal(topicKey(undefined, "physics", "energy"), "physics:energy");
  assert.equal(listNames(["AQA", "Edexcel", "OCR"]), "AQA, Edexcel and OCR");
});

test("students get questions from the board of each course they take", () => {
  const question = (id: string, boardId: string, subject: string, qualification = "Combined and Separate Science") =>
    ({ id, boardId, subject, qualification, tier: "Both" }) as unknown as MasteryQuestion;
  const bank = [
    question("a", "aqa", "biology"), question("b", "edexcel", "biology"), question("c", "edexcel", "biology", "Separate Science only"),
    question("d", "aqa", "physics"), question("e", "edexcel", "physics"),
  ];
  const ids = (courses: Parameters<typeof filterForCourses>[1], board?: string) => filterForCourses(bank, courses, board).map((item) => item.id);
  const edexcel = { subject: "biology", board: "edexcel", pathway: "combined", tier: "Higher" } as const;
  assert.deepEqual(ids([]), ["a", "d"], "no saved course means AQA");
  assert.deepEqual(ids([edexcel]), ["b", "e"], "other subjects follow the first course's board");
  assert.deepEqual(ids([edexcel, { ...edexcel, board: "aqa" }]), ["a", "b", "e"]);
  assert.deepEqual(ids([edexcel], "aqa"), ["a", "d"], "a page about one board shows only that board");
});

test("a board workbook can be written, read back and checked", () => {
  const topics: BoardTopicRow[] = [
    { subject: "physics", number: 7, name: "Astronomy", description: "Stars.", separateOnly: true, subtopics: ["7.1 The Solar System", "7.2 Stars"] },
  ];
  const placement = { questionId: "PHYS-T08-Q001", subject: "physics" as const, topicNumber: 7, subtopic: "7.1 The Solar System", qualification: "Separate Science only", tier: "Higher only", specificationReference: "7.2P" };
  const read = parseBoardWorkbook(buildBoardWorkbook(topics, [placement]));
  assert.deepEqual(read.errors, []);
  assert.deepEqual(read.topics, topics);
  assert.deepEqual(read.placements, [{ ...placement, row: 2 }]);

  const bad = parseBoardWorkbook(buildBoardWorkbook([], [placement, { ...placement, tier: "Hard" }]));
  assert.equal(bad.placements.length, 1);
  assert.match(bad.errors[0], /row 3: PHYS-T08-Q001 is listed twice.*Tier must be|row 3: .*Tier must be/);
});

test("another board's reused questions don't mention AQA's equations sheet", () => {
  const question = "A car stops.\nUse the Physics Equations Sheet.\nCalculate the force.";
  assert.equal(questionForBoard(question, "aqa"), question);
  assert.equal(questionForBoard(question, "edexcel"), "A car stops.\nCalculate the force.");
});
