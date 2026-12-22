import assert from "node:assert/strict";
import test from "node:test";
import { AVATAR_CHARACTERS, AVATAR_COLOURS, decodeAvatar, encodeAvatar } from "@/lib/avatarOptions";
import { AVATAR_KEY, classifyKey, mergeValues } from "@/lib/syncMerge";

test("every avatar survives being saved and read back", () => {
  for (const character of AVATAR_CHARACTERS) {
    for (const colour of AVATAR_COLOURS) {
      const choice = { character: character.id, colour: colour.id };
      assert.deepEqual(decodeAvatar(encodeAvatar(choice)), choice);
    }
  }
});

test("unknown or damaged avatars are ignored", () => {
  for (const value of [null, undefined, 3, {}, "", "brain", "dragon:yellow", "brain:tartan"]) assert.equal(decodeAvatar(value), null);
});

test("the avatar follows the student's account, newest choice first", () => {
  assert.equal(classifyKey(AVATAR_KEY), "lww");
  assert.equal(mergeValues("lww", "brain:yellow", 100, "robot:teal", 200), "robot:teal");
  assert.equal(mergeValues("lww", "brain:yellow", 300, "robot:teal", 200), "brain:yellow");
});
