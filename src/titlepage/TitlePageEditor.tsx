import type { TitlePageMeta } from "../fountain/types";

interface TitlePageEditorProps {
  value: TitlePageMeta;
  onChange: (next: TitlePageMeta) => void;
}

const FIELDS: { key: keyof TitlePageMeta; label: string; multiline?: boolean }[] =
  [
    { key: "title", label: "Title" },
    { key: "credit", label: "Credit" },
    { key: "author", label: "Author" },
    { key: "source", label: "Source" },
    { key: "draftDate", label: "Draft date" },
    { key: "contact", label: "Contact", multiline: true },
  ];

export function TitlePageEditor({ value, onChange }: TitlePageEditorProps) {
  return (
    <div className="slate-title-editor grid gap-3 sm:grid-cols-2">
      {FIELDS.map((field) => {
        const raw = value[field.key];
        const text = typeof raw === "string" ? raw : "";
        return (
          <label
            key={field.key}
            className={
              field.multiline ? "block sm:col-span-2 text-left" : "block text-left"
            }
          >
            <span className="mb-1 block text-[10px] tracking-[0.18em] text-ink-muted uppercase">
              {field.label}
            </span>
            {field.multiline ? (
              <textarea
                rows={3}
                value={text}
                onChange={(e) =>
                  onChange({
                    ...value,
                    [field.key]: e.target.value,
                    fields: {
                      ...value.fields,
                      [field.key === "draftDate" ? "draft date" : field.key]:
                        e.target.value,
                    },
                  })
                }
                className="w-full rounded-md border border-charcoal-600 bg-charcoal-900 px-3 py-2 font-mono text-sm text-paper-50 outline-none focus:ring-1 focus:ring-tungsten-500"
              />
            ) : (
              <input
                value={text}
                onChange={(e) =>
                  onChange({
                    ...value,
                    [field.key]: e.target.value,
                    fields: {
                      ...value.fields,
                      [field.key === "draftDate" ? "draft date" : field.key]:
                        e.target.value,
                    },
                  })
                }
                className="w-full rounded-md border border-charcoal-600 bg-charcoal-900 px-3 py-2 font-mono text-sm text-paper-50 outline-none focus:ring-1 focus:ring-tungsten-500"
              />
            )}
          </label>
        );
      })}
    </div>
  );
}
