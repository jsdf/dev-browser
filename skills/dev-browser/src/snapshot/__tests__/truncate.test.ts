import { describe, test, expect } from "vitest";
import { truncateSnapshot } from "../truncate";

describe("truncateSnapshot", () => {
  test("returns snapshot unchanged when it is within maxLength", () => {
    const snapshot = "- heading: Hello\n- button: Click me";
    expect(truncateSnapshot(snapshot, 1000)).toBe(snapshot);
  });

  test("returns snapshot unchanged when it exactly equals maxLength", () => {
    const snapshot = "- heading: Hello";
    expect(truncateSnapshot(snapshot, snapshot.length)).toBe(snapshot);
  });

  test("truncates at a line boundary and appends a notice", () => {
    // 50-line snapshot is ~490 chars; use maxLength=300 to force truncation
    const lines = Array.from({ length: 50 }, (_, i) => `- item ${i + 1}`);
    const snapshot = lines.join("\n");
    expect(snapshot.length).toBeGreaterThan(300);

    const result = truncateSnapshot(snapshot, 300);

    expect(result).toMatch(/# \.\.\. \d+ more lines? omitted/);
    // Result must not exceed maxLength
    expect(result.length).toBeLessThanOrEqual(300);
    // Kept lines must be a prefix of the original snapshot
    const keptPart = result.split("\n# ")[0];
    expect(snapshot).toContain(keptPart);
  });

  test("truncation notice uses singular 'line' when one line is omitted", () => {
    // Use lines long enough (relative to the notice) that cutting exactly the
    // last line is achievable with a reasonable maxLength.
    const lines = Array.from({ length: 10 }, (_, i) => `- item-${i + 1} ${"x".repeat(60)}`);
    const snapshot = lines.join("\n"); // ~700 chars

    // Scan downward from snapshot.length - 1 to find the first maxLength that
    // omits exactly one line. The scan terminates quickly (within a few steps).
    for (let m = snapshot.length - 1; m >= 1; m--) {
      const result = truncateSnapshot(snapshot, m);
      if (/# \.\.\. 1 more line omitted/.test(result)) {
        expect(result).toContain("1 more line omitted");
        expect(result).not.toContain("1 more lines omitted");
        return;
      }
    }
    throw new Error("Could not find a maxLength that omits exactly 1 line");
  });

  test("truncation notice uses plural 'lines' when multiple lines are omitted", () => {
    const lines = Array.from({ length: 50 }, (_, i) => `- item ${i + 1}`);
    const snapshot = lines.join("\n"); // 490 chars

    const result = truncateSnapshot(snapshot, 200);

    expect(result).toMatch(/\d+ more lines omitted/);
  });

  test("truncation notice includes the maxLength value", () => {
    const lines = Array.from({ length: 50 }, (_, i) => `- item ${i + 1}`);
    const snapshot = lines.join("\n"); // 490 chars

    const maxLength = 200;
    const result = truncateSnapshot(snapshot, maxLength);

    expect(result).toContain(`truncated at ${maxLength} chars`);
  });

  test("result never exceeds maxLength", () => {
    const lines = Array.from({ length: 100 }, (_, i) => `- list item number ${i + 1} with some extra text`);
    const snapshot = lines.join("\n");

    for (const maxLength of [200, 500, 1000, 2000]) {
      const result = truncateSnapshot(snapshot, maxLength);
      expect(result.length).toBeLessThanOrEqual(maxLength);
    }
  });
});
