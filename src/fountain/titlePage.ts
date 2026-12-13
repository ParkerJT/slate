import type { TitlePageMeta } from "./types";

const TITLE_KEYS = new Set([
  "title",
  "credit",
  "author",
  "authors",
  "source",
  "draft date",
  "draft_date",
  "date",
  "contact",
  "copyright",
  "notes",
]);

/**
 * Extract Fountain title-page metadata from the header block
 * (key: value lines before the first blank-line-separated scene).
 */
export function extractTitlePage(source: string): TitlePageMeta {
  const fields: Record<string, string> = {};
  const lines = source.replace(/^\uFEFF/, "").split(/\r?\n/);
  let i = 0;
  let currentKey: string | null = null;

  while (i < lines.length) {
    const line = lines[i];

    // Title page ends at the first completely blank line after we've seen a key,
    // or when we hit a forced page break / scene-like content without keys.
    if (line.trim() === "") {
      if (Object.keys(fields).length > 0) {
        break;
      }
      i += 1;
      continue;
    }

    const keyMatch = line.match(/^([A-Za-z][A-Za-z ]*?)\s*:\s*(.*)$/);
    if (keyMatch) {
      const key = keyMatch[1].trim().toLowerCase();
      const value = keyMatch[2] ?? "";
      if (TITLE_KEYS.has(key) || key.includes(" ")) {
        currentKey = key;
        fields[currentKey] = value;
        i += 1;
        continue;
      }
    }

    // Continuation lines for multiline values (e.g. Contact)
    if (currentKey && (line.startsWith("  ") || line.startsWith("\t") || !line.includes(":"))) {
      const prev = fields[currentKey] ?? "";
      fields[currentKey] = prev ? `${prev}\n${line.trim()}` : line.trim();
      i += 1;
      continue;
    }

    // Not title-page content
    break;
  }

  return {
    title: fields.title,
    credit: fields.credit,
    author: fields.author ?? fields.authors,
    authors: fields.authors,
    source: fields.source,
    draftDate: fields["draft date"] ?? fields.draft_date ?? fields.date,
    date: fields.date,
    contact: fields.contact,
    copyright: fields.copyright,
    notes: fields.notes,
    fields,
  };
}

/** Serialize title metadata back to a Fountain header block. */
export function serializeTitlePage(meta: TitlePageMeta): string {
  const order = [
    "Title",
    "Credit",
    "Author",
    "Authors",
    "Source",
    "Draft date",
    "Date",
    "Contact",
    "Copyright",
    "Notes",
  ];

  const lines: string[] = [];
  const used = new Set<string>();

  for (const label of order) {
    const key = label.toLowerCase();
    const value =
      meta.fields[key] ??
      (key === "title"
        ? meta.title
        : key === "credit"
          ? meta.credit
          : key === "author"
            ? meta.author
            : key === "authors"
              ? meta.authors
              : key === "source"
                ? meta.source
                : key === "draft date"
                  ? meta.draftDate
                  : key === "date"
                    ? meta.date
                    : key === "contact"
                      ? meta.contact
                      : key === "copyright"
                        ? meta.copyright
                        : key === "notes"
                          ? meta.notes
                          : undefined);

    if (value == null || value === "") continue;
    used.add(key);
    const [first, ...rest] = String(value).split("\n");
    lines.push(`${label}: ${first}`);
    for (const cont of rest) {
      lines.push(`    ${cont}`);
    }
  }

  for (const [key, value] of Object.entries(meta.fields)) {
    if (used.has(key) || !value) continue;
    const label = key.replace(/\b\w/g, (c) => c.toUpperCase());
    const [first, ...rest] = String(value).split("\n");
    lines.push(`${label}: ${first}`);
    for (const cont of rest) {
      lines.push(`    ${cont}`);
    }
  }

  return lines.join("\n");
}
