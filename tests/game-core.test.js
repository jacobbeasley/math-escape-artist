import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { GAME_CONFIG } from "../src/config.js";
import { LEVELS, generateMathQuestion } from "../src/data/math-levels.js";
import { generateLevelMaze, findPath } from "../src/maze-gen.js";
import { createProfile, loadState, setResumeScene, addHallOfFameEntry, STORAGE_KEY } from "../src/storage.js";
import { computeMathRaceState, WRONG_ANSWER_PENALTY_PCT } from "../src/screens/math-chase-screen.js";

function makeMemStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

test("same-origin isolation guard: unique storageKey, cachePrefix, and manifest id", () => {
  assert.equal(GAME_CONFIG.storageKey, "mea_game_state_v1");
  assert.equal(STORAGE_KEY, "mea_game_state_v1");
  assert.equal(GAME_CONFIG.cachePrefix, "mea-pwa-");
  const manifest = JSON.parse(fs.readFileSync(path.resolve("manifest.webmanifest"), "utf8"));
  assert.equal(manifest.id, "/math-escape-artist/");
  const sw = fs.readFileSync(path.resolve("sw.js"), "utf8");
  assert.ok(sw.includes('const CACHE_PREFIX = "mea-pwa-"'));
});

test("all 7 Math worlds have valid mazes, BFS reachability, 10+ quips, and valid questions", () => {
  assert.equal(LEVELS.length, 7);
  for (const lvl of LEVELS) {
    const maze = generateLevelMaze(lvl, 9988);
    const p = findPath(maze.grid, maze.w, maze.h, maze.start.x, maze.start.y, maze.exit.x, maze.exit.y);
    assert.ok(p && p.length > 0, `Exit unreachable in ${lvl.id}`);
    for (const m of [...lvl.monsters, lvl.boss]) {
      assert.ok(m.quips.length >= 10);
      assert.ok(m.defeatQuips.length >= 4);
      assert.ok(fs.existsSync(path.resolve(m.sprite)), `Missing monster sprite: ${m.sprite}`);
    }
    for (let i = 0; i < 10; i++) {
      const q = generateMathQuestion(lvl.id);
      assert.ok(q.prompt && q.answer);
      assert.ok(q.choices.includes(q.answer), `Answer ${q.answer} missing in ${lvl.id}`);
      assert.equal(new Set(q.choices).size, q.choices.length);
    }
  }
});

test("profile creation, resumeScene persistence, and Hall of Fame sorting", () => {
  const mem = makeMemStorage();
  const { profile } = createProfile("William", "william", mem, 1010);
  setResumeScene({ screen: "maze", profileId: profile.id, levelId: "counting" }, mem);
  assert.equal(loadState(mem).resumeScene.screen, "maze");
  addHallOfFameEntry({ name: "William", heroId: "william", stars: 19, levelReached: 7, levelName: "Algebra Dragon's Vault", outcome: "victory" }, mem);
  assert.equal(loadState(mem).hallOfFame[0].stars, 19);
});

test("wrong answers advance the monster closer and can catch the player", () => {
  const base = computeMathRaceState({ solved: 0, needed: 5, elapsedSec: 2, paceSec: 60, penaltyPct: 0 });
  const after1 = computeMathRaceState({ solved: 0, needed: 5, elapsedSec: 2, paceSec: 60, penaltyPct: WRONG_ANSWER_PENALTY_PCT });
  const after3 = computeMathRaceState({ solved: 0, needed: 5, elapsedSec: 2, paceSec: 60, penaltyPct: WRONG_ANSWER_PENALTY_PCT * 3 });
  assert.ok(after1.rawChaser > base.rawChaser, "1 wrong answer must move monster closer");
  assert.equal(after1.caught, false, "1 wrong answer should not immediately catch player");
  assert.equal(after3.caught, true, "3 wrong answers at start should let the monster catch up");
});

test("level 5 register making-change choices are all multiples of 5 cents", () => {
  let checked = 0;
  for (let i = 0; i < 80; i++) {
    const q = generateMathQuestion("register");
    if (q.answer.endsWith("¢")) {
      checked++;
      assert.equal(q.choices.length, 4);
      for (const ch of q.choices) {
        const val = Number.parseInt(ch, 10);
        assert.equal(val % 5, 0, `Choice ${ch} should be a multiple of 5¢`);
      }
    }
  }
  assert.ok(checked >= 10, "Expected at least 10 making-change questions");
});
