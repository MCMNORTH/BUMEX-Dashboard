import { describe, expect, it } from "vitest";

import { nextDeadlines, UPCOMING_LIMIT } from "../upcoming";

const item = (kind: "project" | "ticket" | "invoice" | "payment", date: string) => ({ key: `${kind}-${date}`, kind, date });

describe("the next deadlines", () => {
  it("sorts them soonest first and keeps eight", () => {
    const items = Array.from({ length: 12 }, (_, i) => item("ticket", `2026-12-${String(12 - i).padStart(2, "0")}`));
    const next = nextDeadlines(items);
    expect(next).toHaveLength(UPCOMING_LIMIT);
    expect(next[0].date).toBe("2026-12-01");
    expect(next[7].date).toBe("2026-12-08");
  });

  it("leaves out the kinds a screen does not show before cutting (My day: missions and tickets only)", () => {
    // the finance deadlines come first by date: cut first, My day would have kept 2 of its 10
    const items = [
      ...Array.from({ length: 6 }, (_, i) => item("invoice", `2026-12-0${i + 1}`)),
      ...Array.from({ length: 10 }, (_, i) => item(i % 2 ? "project" : "ticket", `2026-12-${String(i + 10)}`)),
    ];
    const next = nextDeadlines(items, ["project", "ticket"]);
    expect(next).toHaveLength(8);
    expect(next.every((x) => x.kind === "project" || x.kind === "ticket")).toBe(true);
    expect(next[0].date).toBe("2026-12-10");
  });
});
