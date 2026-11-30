import { describe, expect, it, vi } from "vitest";

import { when } from "../moment";
import { pressable } from "../press";

// A comment's, a note's or a history line's time in the person's own time, not the database's UTC (audit of
// 2026-11-29, defect 40); the client page's and the contracts' rows opened from the keyboard (defect 11).
const local = (d: Date) => {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
};

describe("a moment as the screens show it", () => {
  it("is the instant in the person's time zone, whatever zone the database wrote", () => {
    expect(when("2026-11-29T09:05:00+00:00")).toBe(local(new Date(Date.UTC(2026, 10, 29, 9, 5))));
    expect(when("2026-11-29T09:05:00.123456+00:00")).toBe(local(new Date(Date.UTC(2026, 10, 29, 9, 5))));
    expect(when("2026-11-29T10:05:00+01:00")).toBe(local(new Date(Date.UTC(2026, 10, 29, 9, 5))));
    expect(when("2026-12-31T23:30:00Z")).toBe(local(new Date(Date.UTC(2026, 11, 31, 23, 30))));
    // a time without a zone is already the person's
    expect(when("2026-11-29T09:05:00")).toBe("2026-11-29 09:05");
  });

  it("keeps a date alone as it is, and nothing as nothing", () => {
    expect(when("2026-11-29")).toBe("2026-11-29");
    expect(when("")).toBe("");
    expect(when(null)).toBe("");
    expect(when(undefined)).toBe("");
  });
});

describe("a row or a word opened from the keyboard", () => {
  const key = (k: string, inner = false) => {
    const el = {};
    return { key: k, target: inner ? {} : el, currentTarget: el, preventDefault: vi.fn() } as never;
  };

  it("is reached with Tab and opened with Enter or Space, as with a click", () => {
    const open = vi.fn();
    const row = pressable(open);
    expect(row.tabIndex).toBe(0);
    expect("role" in row).toBe(false); // a row stays a row
    row.onKeyDown(key("Enter"));
    row.onKeyDown(key(" "));
    row.onKeyDown(key("a"));
    row.onClick();
    expect(open).toHaveBeenCalledTimes(3);
    expect(pressable(open, "link")).toMatchObject({ role: "link", tabIndex: 0 });
  });

  it("leaves a button inside the row its own keys", () => {
    const open = vi.fn();
    pressable(open).onKeyDown(key("Enter", true));
    expect(open).not.toHaveBeenCalled();
  });
});

describe("a moment as the history writes it", () => {
  it("is dd/mm/yyyy hh:mm in the person's time zone, a day alone dd/mm/yyyy", async () => {
    const { stamp } = await import("../moment");
    const at = new Date(Date.UTC(2026, 10, 29, 9, 5));
    const two = (n: number) => String(n).padStart(2, "0");
    expect(stamp("2026-11-29T09:05:00+00:00")).toBe(`${two(at.getDate())}/${two(at.getMonth() + 1)}/${at.getFullYear()} ${two(at.getHours())}:${two(at.getMinutes())}`);
    expect(stamp("2026-11-29T09:05:00")).toBe("29/11/2026 09:05");
    expect(stamp("2026-11-29")).toBe("29/11/2026");
    expect(stamp(null)).toBe("");
  });
});
