import { useMemo } from "react";
import { parseFountain, renderPreviewHtml } from "../fountain";

interface PreviewPaneProps {
  source: string;
  showNotes?: boolean;
}

export function PreviewPane({ source, showNotes = true }: PreviewPaneProps) {
  const { titlePageHtml, scriptHtml, title } = useMemo(() => {
    const parsed = parseFountain(source);
    const html = renderPreviewHtml(parsed, { includeNotes: showNotes });
    return {
      title: parsed.title,
      titlePageHtml: html.titlePageHtml,
      scriptHtml: html.scriptHtml,
    };
  }, [source, showNotes]);

  return (
    <div className="slate-preview-root h-full overflow-auto px-6 py-8">
      <div className="animate-slate-in mx-auto max-w-[8.5in]">
        <p className="mb-4 text-center text-xs tracking-[0.2em] text-ink-muted uppercase">
          Preview · {title}
        </p>
        <section className="slate-page slate-page--title">
          <div dangerouslySetInnerHTML={{ __html: titlePageHtml }} />
        </section>
        <section className="slate-page">
          <div className="slate-page-number" aria-hidden>
            2
          </div>
          <div dangerouslySetInnerHTML={{ __html: scriptHtml }} />
        </section>
      </div>
    </div>
  );
}
