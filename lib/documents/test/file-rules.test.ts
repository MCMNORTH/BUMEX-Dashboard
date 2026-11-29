import { describe, expect, it } from "vitest";

import { documentFileProblem, MAX_DOCUMENT_FILE_SIZE } from "../file-rules";

// What a document upload (and an e-mail's attachment) may be (2026-11-28).
describe("a document's file", () => {
  it("takes the files a firm shares, up to 10 MB", () => {
    for (const name of ["PV AGO 2024.pdf", "Balance.XLSX", "lettre.docx", "scan.jpeg", "export.csv", "message.msg", "pieces.zip"]) {
      expect(documentFileProblem({ name, type: "application/octet-stream", size: 1000 })).toBeNull();
    }
    expect(documentFileProblem({ name: "gros.pdf", type: "application/pdf", size: MAX_DOCUMENT_FILE_SIZE + 1 })).toMatch(/10 MB/);
    expect(documentFileProblem({ name: "vide.pdf", type: "application/pdf", size: 0 })).toMatch(/choose a file/);
  });

  it("refuses web pages, SVG, scripts and programs, whatever the name or the declared type says", () => {
    for (const name of ["page.html", "logo.svg", "script.js", "setup.exe", "run.sh", "macro.bat", "sans-extension"]) {
      expect(documentFileProblem({ name, type: "", size: 1000 })).toMatch(/cannot be uploaded/);
    }
    // a page renamed as a PDF, declared as what it is
    expect(documentFileProblem({ name: "facture.pdf", type: "text/html", size: 1000 })).toMatch(/cannot be uploaded/);
    expect(documentFileProblem({ name: "image.png", type: "image/svg+xml", size: 1000 })).toMatch(/cannot be uploaded/);
  });
});

describe("a refused file, said in the person's language", () => {
  it("in French when asked, in English otherwise", () => {
    expect(documentFileProblem({ name: "vide.pdf", size: 0 }, "fr")).toBe("Choisissez un fichier à envoyer.");
    expect(documentFileProblem({ name: "gros.pdf", size: MAX_DOCUMENT_FILE_SIZE + 1 }, "fr")).toMatch(/10 Mo/);
    expect(documentFileProblem({ name: "page.html", size: 10 }, "fr")).toMatch(/^Ce type de fichier ne peut pas être envoyé/);
    expect(documentFileProblem({ name: "page.html", size: 10 })).toMatch(/^This type of file cannot be uploaded/);
    expect(documentFileProblem({ name: "ok.pdf", size: 10 }, "fr")).toBeNull();
  });
});
