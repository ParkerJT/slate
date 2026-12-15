export interface DocTab {
  id: string;
  title: string;
  path: string | null;
  content: string;
  savedContent: string;
  dirty: boolean;
}

let tabSeq = 0;

export function createTab(
  partial?: Partial<Pick<DocTab, "title" | "path" | "content">>,
): DocTab {
  tabSeq += 1;
  const content = partial?.content ?? "";
  return {
    id: `tab-${tabSeq}-${Math.random().toString(36).slice(2, 6)}`,
    title: partial?.title ?? "Untitled",
    path: partial?.path ?? null,
    content,
    savedContent: content,
    dirty: false,
  };
}

export function markDirty(tab: DocTab, content: string): DocTab {
  return {
    ...tab,
    content,
    dirty: content !== tab.savedContent,
  };
}

export function markSaved(tab: DocTab, path: string, content: string): DocTab {
  let name = path.split(/[/\\]/).pop() ?? tab.title;
  if (name.startsWith("browser:")) name = name.slice("browser:".length);
  return {
    ...tab,
    path,
    title: name || tab.title,
    content,
    savedContent: content,
    dirty: false,
  };
}