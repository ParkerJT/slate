import { useEffect, useRef, useState } from "react";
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

function patchMeta(
  base: TitlePageMeta,
  key: keyof TitlePageMeta,
  text: string,
): TitlePageMeta {
  return {
    ...base,
    [key]: text,
    fields: {
      ...base.fields,
      [key === "draftDate" ? "draft date" : String(key)]: text,
    },
  };
}

/**
 * Local draft state + debounced commit so typing does not re-parse the
 * entire screenplay on every keystroke.
 */
export function TitlePageEditor({ value, onChange }: TitlePageEditorProps) {
  const [draft, setDraft] = useState<TitlePageMeta>(value);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const timer = useRef<number | null>(null);
  const valueKey = JSON.stringify(value);

  useEffect(() => {
    setDraft(value);
  }, [valueKey]);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const scheduleCommit = (next: TitlePageMeta) => {
    setDraft(next);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      onChange(draftRef.current);
    }, 280);
  };

  const flush = () => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    onChange(draftRef.current);
  };

  return (
    <div className="slate-title-editor grid gap-3 sm:grid-cols-2">
      {FIELDS.map((field) => {
        const raw = draft[field.key];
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
                  scheduleCommit(patchMeta(draft, field.key, e.target.value))
                }
                onBlur={flush}
                className="w-full rounded-md border border-charcoal-600 bg-charcoal-900 px-3 py-2 font-mono text-sm text-paper-50 outline-none focus:ring-1 focus:ring-tungsten-500"
              />
            ) : (
              <input
                value={text}
                onChange={(e) =>
                  scheduleCommit(patchMeta(draft, field.key, e.target.value))
                }
                onBlur={flush}
                className="w-full rounded-md border border-charcoal-600 bg-charcoal-900 px-3 py-2 font-mono text-sm text-paper-50 outline-none focus:ring-1 focus:ring-tungsten-500"
              />
            )}
          </label>
        );
      })}
    </div>
  );
}
