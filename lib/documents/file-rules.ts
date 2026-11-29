// What a document upload may be (asked on 2026-11-28, security): the files a firm shares — PDF, office documents,
// images, text and tables, e-mails, zip archives — up to 10 MB. Refused whatever their name: web pages, SVG and
// scripts (they could run when opened), programs. The type a browser declares is the client's word: the name's
// extension decides, and a declared type of a web page, an SVG or a script refuses the file too.
export const MAX_DOCUMENT_FILE_SIZE = 10 * 1024 * 1024;

export const ALLOWED_DOCUMENT_EXTENSIONS = [
  "pdf",
  "doc", "docx", "xls", "xlsx", "xlsm", "ppt", "pptx", "odt", "ods", "odp", "rtf",
  "txt", "csv",
  "png", "jpg", "jpeg", "gif", "webp", "heic", "tif", "tiff", "bmp",
  "msg", "eml",
  "zip",
] as const;

const REFUSED_TYPES = /^(text\/html|application\/xhtml\+xml|image\/svg\+xml|text\/javascript|application\/javascript|application\/x-msdownload|application\/x-sh)\b/i;

/** Why a file may not be uploaded, in the person's language (English when none is given), or null. */
export function documentFileProblem(file: { name: string; type?: string; size: number }, locale: "en" | "fr" = "en"): string | null {
  const fr = locale === "fr";
  if (!file || file.size === 0) return fr ? "Choisissez un fichier à envoyer." : "Please choose a file to upload.";
  if (file.size > MAX_DOCUMENT_FILE_SIZE) return fr ? "Un fichier ne doit pas dépasser 10 Mo." : "Files must be 10 MB or smaller.";
  const extension = file.name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? "";
  if (!(ALLOWED_DOCUMENT_EXTENSIONS as readonly string[]).includes(extension) || (file.type && REFUSED_TYPES.test(file.type))) {
    return fr
      ? "Ce type de fichier ne peut pas être envoyé. Acceptés : PDF, Word, Excel, PowerPoint, images, texte, CSV, e-mails et ZIP."
      : "This type of file cannot be uploaded. Allowed: PDF, Word, Excel, PowerPoint, images, text, CSV, e-mails and ZIP.";
  }
  return null;
}
