import { describe, expect, it } from "vitest";

import { localizeNotification } from "@/lib/notifications/localize";
import { timesheetNotice } from "../notices";

// Every timesheet notification is said in French to whoever reads French (lib/notifications/localize.ts), the ones
// written before the week was named in them too.
describe("the timesheet's notifications, in French", () => {
  const fr = (n: { title: string; body: string }) => localizeNotification(n, "fr");

  it("say each title and text", () => {
    expect(fr(timesheetNotice.submitted("Aïcha Ba", "2026-11-23"))).toEqual({
      title: "Feuille de temps envoyée",
      body: "Aïcha Ba a envoyé la feuille de temps de la semaine du 23/11/2026 pour validation.",
    });
    expect(fr(timesheetNotice.approved("2026-11-23"))).toEqual({ title: "Feuille de temps validée", body: "Votre feuille de temps de la semaine du 23/11/2026 a été validée." });
    expect(fr(timesheetNotice.returned("2026-11-23", "Le lundi est en double.", false))).toEqual({
      title: "Feuille de temps à corriger",
      body: "Votre feuille de temps de la semaine du 23/11/2026 vous a été retournée : Le lundi est en double.",
    });
    expect(fr(timesheetNotice.returned("2026-11-23", "Ticket moved to review.", true)).body).toBe(
      "Votre feuille de temps validée de la semaine du 23/11/2026 a été rouverte pour correction : Ticket moved to review.",
    );
    expect(fr(timesheetNotice.reminder("2026-11-23", false))).toEqual({ title: "Rappel : feuille de temps", body: "Merci de compléter et d’envoyer votre feuille de temps de la semaine du 23/11/2026." });
    expect(fr(timesheetNotice.reminder("2026-11-23", true))).toEqual({ title: "Rappel : feuille de temps à corriger", body: "Merci de corriger et de renvoyer votre feuille de temps de la semaine du 23/11/2026." });
  });

  it("say the older ones too", () => {
    expect(fr({ title: "Timesheet submitted", body: "Aïcha Ba submitted a weekly timesheet for review." }).body).toBe("Aïcha Ba a envoyé une feuille de temps pour validation.");
    expect(fr({ title: "Timesheet approved", body: "Your weekly timesheet was approved." }).body).toBe("Votre feuille de temps a été validée.");
    expect(fr({ title: "Timesheet needs changes", body: "Your weekly timesheet was returned: Manque vendredi" })).toEqual({ title: "Feuille de temps à corriger", body: "Votre feuille de temps vous a été retournée : Manque vendredi" });
  });

  it("stay as written in English, the database's French Monday reminder said in English", () => {
    const notice = timesheetNotice.approved("2026-11-23");
    expect(localizeNotification(notice, "en")).toEqual(notice);
    expect(localizeNotification({
      title: "Rappel : timesheet à envoyer",
      body: "Votre timesheet de la semaine du 23/11/2026 n’est pas soumise. Merci de la compléter et de l’envoyer dans BUMEX.",
    }, "en")).toEqual({ title: "Reminder: timesheet to send", body: "Your timesheet for the week of 23/11/2026 is not submitted. Please complete it and send it in BUMEX." });
  });
});
