import { describe, expect, it } from "vitest";

import { getNotificationLink } from "@/lib/notifications/helpers";
import { parseTimeTab, timeRoomLink, timeTab } from "../link";

describe("a week of the Temps room by address", () => {
  it("reads the view, the week's Monday and the person", () => {
    expect(parseTimeTab("team:2026-11-25")).toEqual({ view: "team", week: "2026-11-23", person: null });
    expect(parseTimeTab("team:2026-11-23:abcDEF123_-")).toEqual({ view: "team", week: "2026-11-23", person: "abcDEF123_-" });
    expect(parseTimeTab("mine:2026-11-29")).toEqual({ view: "mine", week: "2026-11-23", person: null });
    expect(parseTimeTab("calendar")).toEqual({ view: "calendar", week: null, person: null });
    expect(parseTimeTab("team")).toEqual({ view: "team", week: null, person: null });
  });

  it("refuses anything else", () => {
    for (const tab of [null, "", "log:%7B%7D", "ticket:123", "team:2026-13-01", "team:yesterday", "mine:2026-11-23:someone", "calendar:2026-11-23", "team:2026-11-23:a/b", "team:2026-11-23:a:b", "uidOfAPerson"]) {
      expect(parseTimeTab(tab)).toBeNull();
    }
  });

  it("writes a week's tab and its address", () => {
    expect(timeTab("team", "2026-11-26", "uid1")).toBe("team:2026-11-23:uid1");
    expect(timeTab("mine", "2026-11-23", "uid1")).toBe("mine:2026-11-23");
    expect(timeTab("team", "2026-11-23", "not/a/person")).toBe("team:2026-11-23");
    expect(timeRoomLink("team:2026-11-23:uid1")).toBe("/vanguard?room=time&tab=team%3A2026-11-23%3Auid1");
    expect(timeRoomLink(null)).toBe("/vanguard?room=time");
  });

  it("is where a timesheet notification leads: the review for a reviewer, the person's sheet for them", () => {
    expect(getNotificationLink("timesheet", "team:2026-11-23:uid1")).toBe("/vanguard?room=time&tab=team%3A2026-11-23%3Auid1");
    expect(getNotificationLink("timesheet", "mine:2026-11-23")).toBe("/vanguard?room=time&tab=mine%3A2026-11-23");
    // the older ones held the person's id: the room
    expect(getNotificationLink("timesheet", "uidOfAPerson")).toBe("/vanguard?room=time");
  });
});
