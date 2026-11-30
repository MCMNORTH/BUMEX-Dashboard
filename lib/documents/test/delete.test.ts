import { beforeEach, describe, expect, it, vi } from "vitest";

// Deleting a document the rules do not let the person delete (audit 2026-11-29, defect 51): row-level security deletes
// no row and raises nothing, so the service said nothing and the screen said « Document supprimé ». Now nothing deleted
// is a refusal, said in the person's language. The database, the storage, the history and the session are stand-ins.
const db = vi.hoisted(() => ({ deleted: [] as { file_url: string }[], locale: "fr" as "fr" | "en" }));
const removed = vi.hoisted(() => vi.fn(async () => ({ error: null })));
const logged = vi.hoisted(() => vi.fn(async () => undefined));

vi.mock("@/lib/work/db", () => ({
  asPerson: async (work: (tx: unknown) => unknown) => work({}),
  select: async () => db.deleted,
  selectOne: async () => ({ id: "doc-1", document_type: "report", related_type: "archive", related_id: null }),
}));
vi.mock("@/lib/firebase/storage", () => ({ storage: { from: () => ({ remove: removed }) } }));
vi.mock("@/lib/activity/service", () => ({ logActivity: logged, getSubjectsActivity: async () => new Map() }));
vi.mock("@/lib/i18n/server", () => ({ getCurrentLocale: async () => db.locale }));
vi.mock("@/lib/auth/server", () => ({ requireRouteAccess: async () => ({ role: "admin", profile: { id: "person-1" } }) }));

const { deleteDocument, DOCUMENT_NOT_DELETED } = await import("@/lib/documents/service");

beforeEach(() => {
  removed.mockClear();
  logged.mockClear();
});

describe("deleting a document", () => {
  it("removes its file and writes the history when the row is deleted", async () => {
    db.deleted = [{ file_url: "person-1/2026/11/x-rapport.pdf" }];
    await expect(deleteDocument("doc-1", "person-1")).resolves.toBeUndefined();
    expect(removed).toHaveBeenCalledWith(["person-1/2026/11/x-rapport.pdf"]);
    expect(logged).toHaveBeenCalledTimes(1);
  });

  it("is refused, the file kept and nothing written, when the rules deleted nothing", async () => {
    db.deleted = [];
    await expect(deleteDocument("doc-1", "person-1")).rejects.toThrow(DOCUMENT_NOT_DELETED);
    expect(removed).not.toHaveBeenCalled();
    expect(logged).not.toHaveBeenCalled();
  });

  it("is said as a refusal by the Documents tab's action, in French or in English, never as a success", async () => {
    // (the document is found: selectOne's stand-in answers its row)
    const { changeDocumentAction } = await import("@/app/(app)/documents/actions");
    db.deleted = [];
    db.locale = "fr";
    expect(await changeDocumentAction("doc-1", "delete")).toEqual({ error: "Vous ne pouvez pas supprimer ce document." });
    db.locale = "en";
    expect(await changeDocumentAction("doc-1", "delete")).toEqual({ error: "You cannot delete this document." });
    db.deleted = [{ file_url: "f" }];
    expect(await changeDocumentAction("doc-1", "delete")).toEqual({ success: true });
  });
});
