import { Suspense, lazy } from "react";
import type { RichTextEditorProps } from "./RichTextEditor";

// The editor pulls in ProseMirror, so it is split out of the main bundle and
// only fetched when a description is actually opened.
const RichTextEditor = lazy(() =>
  import("./RichTextEditor").then((m) => ({ default: m.RichTextEditor })),
);

export function LazyRichTextEditor(props: RichTextEditorProps) {
  return (
    <Suspense
      fallback={
        <div
          className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/30"
          style={{ minHeight: props.minHeight ?? "120px" }}
        />
      }
    >
      <RichTextEditor {...props} />
    </Suspense>
  );
}
