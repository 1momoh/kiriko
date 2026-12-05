import { test } from "node:test";
import assert from "node:assert/strict";
import { musicStartsOn, sfxStartsOn, shouldPlayMusic } from "../src/game/audioPrefs.ts";

test("?music=off starts with music off, even if it was saved on", () => {
  assert.equal(musicStartsOn("?music=off", "on"), false);
  assert.equal(musicStartsOn("music=off", "on"), false);
});

test("?music=on starts with music on, even if it was saved off", () => {
  assert.equal(musicStartsOn("?music=on", "off"), true);
});

test("with no URL flag, the saved preference is used (default on)", () => {
  assert.equal(musicStartsOn("", null), true);
  assert.equal(musicStartsOn("", "on"), true);
  assert.equal(musicStartsOn("?foo=1", "off"), false);
  assert.equal(sfxStartsOn(null), true);
  assert.equal(sfxStartsOn("on"), true);
  assert.equal(sfxStartsOn("off"), false);
});

test("music does not start itself when it is off, paused, or before the first click", () => {
  assert.equal(shouldPlayMusic({ interacted: true, musicOn: true, paused: false }), true);
  assert.equal(shouldPlayMusic({ interacted: true, musicOn: false, paused: false }), false);
  assert.equal(shouldPlayMusic({ interacted: true, musicOn: true, paused: true }), false);
  assert.equal(shouldPlayMusic({ interacted: false, musicOn: true, paused: false }), false);
});
