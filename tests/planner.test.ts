import { it, expect } from "vitest";
import { Board, plan, reason, seed, skills } from "../src/planner";
it("covers the three launch cases and restores the original", () => {
  for (const [step, covered, bundles, sum, first] of [
    [0, 4, 2, 28, 3],
    [1, 3, 2, 19, 3],
    [2, 4, 3, 22, 4],
    [0, 4, 2, 28, 3],
  ]) {
    expect(plan(seed(step))).toMatchObject({ covered, bundles, sum });
    expect(plan(seed(step), true).covered).toBe(first);
  }
});
it("rejects overlaps and excludes declines", () => {
  const b = seed();
  b.questions[2].declined = ["Sam"];
  expect(plan(b).covered).toBe(3);
  b.windows.push(b.windows[0]);
  expect(() => plan(b)).toThrow(/already/);
});
it("matches declines to mixed-case account ids exactly", () => {
  const b = seed();
  b.windows[0].reviewer = "ivAgxDQb";
  b.questions[2].declined = ["ivAgxDQb"];
  expect(plan(b).covered).toBe(3);
  expect(reason(b.questions[2], b.windows)).toMatch(/declined/);
  b.questions[2].declined = ["ivagxdqb"];
  expect(plan(b).covered).toBe(4);
});
// Independent brute force: try every placement in concrete minute slots, including skipping.
function oracle(b: Board) {
  const slots = b.windows.flatMap((o, j) =>
    Array.from({ length: o.end - o.start }, (_, k) => ({
      j,
      finish: o.start + 1 + k,
    })),
  );
  let best = Infinity;
  function visit(i: number, used: number, open: Set<number>, cost: number) {
    if (i === b.questions.length) {
      best = Math.min(best, cost + open.size * 100);
      return;
    }
    const q = b.questions[i];
    visit(i + 1, used, open, cost + 10000);
    slots.forEach(({ finish, j }, k) => {
      if (
        used & (1 << k) ||
        finish > q.due ||
        !b.windows[j].skills.includes(q.skill)
      )
        return;
      visit(i + 1, used | (1 << k), new Set(open).add(j), cost + finish);
    });
  }
  visit(0, 0, new Set(), 0);
  return best;
}
it("matches the slot oracle in 500 seeded small boards", () => {
  let state = 459;
  const int = (n: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  };
  for (let k = 0; k < 500; k++) {
    const b: Board = {
      done: [],
      questions: Array.from({ length: int(6) }, (_, i) => ({
        id: String(i),
        ask: "OK?",
        skill: skills[int(3)],
        due: int(9) + 1,
      })),
      windows: Array.from({ length: int(4) }, (_, j) => {
        const start = int(6);
        return {
          reviewer: String(j),
          start,
          end: start + 1 + int(3),
          skills: [skills[int(3)], skills[int(3)]],
        };
      }),
    };
    const p = plan(b);
    expect(
      (b.questions.length - p.covered) * 10000 + p.bundles * 100 + p.sum,
    ).toBe(oracle(b));
    expect(new Set(p.groups.flat()).size).toBe(p.covered);
    expect(plan(b)).toEqual(p);
  }
});
it("measures 100 maximum-size boards", () => {
  const b: Board = {
    done: [],
    questions: Array.from({ length: 8 }, (_, i) => ({
      id: String(i),
      ask: "Ready?",
      skill: "Copy",
      due: 10,
    })),
    windows: Array.from({ length: 6 }, (_, i) => ({
      reviewer: String(i),
      start: i,
      end: i + 5,
      skills: ["Copy"],
    })),
  };
  const timings = Array.from({ length: 100 }, () => {
    const start = performance.now();
    const result = plan(b);
    expect(result.covered).toBe(8);
    return performance.now() - start;
  });
  console.log("Node p95 in milliseconds", timings.sort((a, b) => a - b)[94]);
});
