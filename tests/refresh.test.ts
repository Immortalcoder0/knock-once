import { describe, expect, it } from "vitest";
import { refreshDelay } from "../src/team/refresh";

const minutes = (n: number) => n * 60_000;
const delay = (hidden: boolean, idle: number, reminders = false) =>
  refreshDelay({ hidden, idle, reminders });

describe("refresh pace", () => {
  it("keeps a workspace in use current", () => {
    expect(delay(false, 0)).toBe(5_000);
    expect(delay(false, minutes(2) - 1)).toBe(5_000);
  });
  it("slows down when nobody is using it", () => {
    expect(delay(false, minutes(2))).toBe(30_000);
  });
  it("stops when hidden or abandoned, so the backend can sleep", () => {
    expect(delay(true, 0)).toBeNull();
    expect(delay(false, minutes(10))).toBeNull();
  });
  it("keeps checking once a minute for people who asked for reminders", () => {
    expect(delay(true, 0, true)).toBe(minutes(1));
    expect(delay(false, minutes(30), true)).toBe(minutes(1));
  });
});
